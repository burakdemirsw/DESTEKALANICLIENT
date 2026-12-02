// Claude Code'u akış modunda (stream-json) çalıştıran çekirdek. Olayları sayfanın anladığı biçime çevirir;
// nereye gideceğini (yerel sayfa: local.js, Destek Alanı API'si: remote.js) çağıran belirler.
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const SYSTEM_PROMPT = fs.readFileSync(path.join(__dirname, 'system-prompt.txt'), 'utf8').trim();

const EFFORTS = ['', 'low', 'medium', 'high', 'xhigh', 'max'];
// plan: yalnız okur; manual: her değişiklik / komut onay ister; auto: Claude Code'un otomatik modu, onay sormaz
// (riskli işlemi kendisi engeller). API'deki ClaudeSessionModes ve client'taki CLAUDE_MODE_OPTIONS ile aynı.
const MODES = ['plan', 'manual', 'auto'];
const MODE_TEXT = { plan: 'Mod: Plan (yalnız okur)', manual: 'Mod: Onaylı düzenleme', auto: 'Mod: Otomatik (onay sormaz)' };
const MAX_RESULT_CHARS = 6000;
// Oturum kapatılınca durdurulan iş bu sürede bitmezse Claude süreci zorla kapatılır
const CLOSE_KILL_MS = 10000;

const expandHome = (value) => value.replace(/^~(?=$|[\\/])/, os.homedir());
const resolveDir = (dir) => path.resolve(__dirname, expandHome(dir));
const CLAUDE_PATH = resolveDir(CONFIG.claudePath);

const modelIds = () => CONFIG.models.map((model) => model.id);
const modelName = (id) => CONFIG.models.find((model) => model.id === id)?.name ?? id;

function requireOption(value, allowed, label) {
  if (!allowed.includes(value)) throw new Error(`Geçersiz ${label}.`);
  return value;
}

const truncate = (text) =>
  text.length > MAX_RESULT_CHARS ? `${text.slice(0, MAX_RESULT_CHARS)}\n… (${text.length - MAX_RESULT_CHARS} karakter daha)` : text;

function resultText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.map((part) => (part.type === 'text' ? part.text : `[${part.type}]`)).join('\n');
}

/** Oturum nesnesinin çekirdeğin kullandığı çalışma alanlarını ekler. */
function attachRuntime(session) {
  session.status ??= 'idle';
  session.proc = null;
  session.pending = new Map();
  session.idleTimer = null;
  return session;
}

/**
 * @param {object} hooks
 * @param {(session: object, event: object, persist: boolean) => void} hooks.emit Olay (persist=false: yalnız canlı)
 * @param {(session: object) => void} [hooks.onStatus] Durum değişti
 * @param {(session: object, result?: {tokens: number, durationMs: number}) => void} [hooks.onChange]
 *        Oturumun kalıcı bilgisi değişti (başladı / tur bitti)
 */
function createEngine({ emit, onStatus = () => {}, onChange = () => {} }) {
  const running = new Set();

  function setStatus(session, status) {
    if (session.status === status) return;
    session.status = status;
    onStatus(session);
  }

  // Claude Code'un çıktısındaki bir satırı sayfanın anladığı olaya çevirir
  function handleClaudeMessage(session, message) {
    switch (message.type) {
      case 'system':
        if (message.subtype === 'init' && !session.started) {
          session.started = true;
          onChange(session);
        }
        return;

      case 'stream_event': {
        if (message.parent_tool_use_id) return;
        const delta = message.event?.delta;
        if (message.event?.type === 'content_block_delta' && delta?.type === 'text_delta') {
          emit(session, { kind: 'delta', text: delta.text }, false);
        }
        return;
      }

      case 'assistant': {
        const blocks = (message.message?.content ?? [])
          .filter((block) => block.type === 'text' || block.type === 'tool_use')
          .map((block) =>
            block.type === 'text'
              ? { type: 'text', text: block.text }
              : { type: 'tool_use', id: block.id, name: block.name, input: block.input },
          );
        if (blocks.length) {
          emit(session, { kind: 'assistant', blocks, model: message.message?.model, sub: !!message.parent_tool_use_id }, true);
        }
        return;
      }

      case 'user': {
        if (message.isReplay) return;
        const content = message.message?.content;
        if (!Array.isArray(content)) return;
        for (const part of content) {
          if (part.type !== 'tool_result') continue;
          emit(
            session,
            { kind: 'tool_result', toolUseId: part.tool_use_id, text: truncate(resultText(part.content)), isError: !!part.is_error },
            true,
          );
        }
        return;
      }

      case 'control_request':
        if (message.request?.subtype === 'can_use_tool') {
          session.pending.set(message.request_id, message.request);
          emit(
            session,
            {
              kind: 'permission',
              requestId: message.request_id,
              toolName: message.request.tool_name,
              input: message.request.input,
              description: message.request.description ?? '',
            },
            true,
          );
          setStatus(session, 'waiting');
        }
        return;

      case 'rate_limit_event':
        emit(session, { kind: 'rate', info: message.rate_limit_info }, false);
        return;

      case 'result': {
        const usage = message.usage ?? {};
        const tokens =
          (usage.input_tokens ?? 0) +
          (usage.output_tokens ?? 0) +
          (usage.cache_creation_input_tokens ?? 0) +
          (usage.cache_read_input_tokens ?? 0);
        const durationMs = message.duration_ms ?? 0;
        onChange(session, { tokens, durationMs });
        emit(
          session,
          {
            kind: 'result',
            isError: !!message.is_error,
            text: message.is_error ? String(message.result ?? message.subtype ?? '') : '',
            durationMs,
            tokens,
          },
          true,
        );
        setStatus(session, 'idle');
        return;
      }
    }
  }

  function ensureProcess(session) {
    if (session.proc?.stdin.writableEnded) {
      throw new Error('Oturumun önceki süreci kapanıyor. Birkaç saniye sonra tekrar deneyin.');
    }
    if (session.proc) return;
    if (running.size >= CONFIG.maxProcesses && !closeIdleProcess()) {
      throw new Error(
        `Aynı anda en çok ${CONFIG.maxProcesses} oturum çalışabilir ve hepsi şu an çalışıyor ya da onay bekliyor. ` +
          'Birinde "Durdur"a basın ya da işinin bitmesini bekleyin.',
      );
    }
    const project = CONFIG.projects.find((item) => item.id === session.projectId);
    if (!project) throw new Error('Oturumun projesi köprünün ayarlarında yok.');
    const cwd = resolveDir(project.dir);
    if (!fs.existsSync(cwd)) throw new Error(`Proje klasörü yok: ${cwd}`);

    const args = [
      '-p',
      '--input-format', 'stream-json',
      '--output-format', 'stream-json',
      '--verbose',
      '--include-partial-messages',
      '--model', requireOption(session.model, modelIds(), 'model'),
      '--permission-mode', requireOption(session.mode, MODES, 'mod'),
      '--permission-prompt-tool', 'stdio',
      '--append-system-prompt', SYSTEM_PROMPT,
      '--disallowedTools', 'AskUserQuestion',
    ];
    if (session.effort) args.push('--effort', requireOption(session.effort, EFFORTS, 'çaba'));
    // Oturum daha önce açıldıysa kaldığı yerden sürer
    args.push(...(session.started ? ['--resume', session.claudeSessionId] : ['--session-id', session.claudeSessionId]));
    const addDirs = (project.addDirs ?? []).map(resolveDir).filter((dir) => fs.existsSync(dir));
    if (addDirs.length) args.push('--add-dir', ...addDirs);

    // İç içe oturum sanılmasın diye bu oturumdan gelen işaretler temizlenir
    const env = { ...process.env };
    delete env.CLAUDECODE;
    delete env.CLAUDE_CODE_ENTRYPOINT;

    const proc = spawn(CLAUDE_PATH, args, { cwd, env, windowsHide: true });
    session.proc = proc;
    running.add(session);
    touch(session);

    let buffer = '';
    proc.stdout.setEncoding('utf8');
    proc.stdout.on('data', (chunk) => {
      buffer += chunk;
      let index;
      while ((index = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, index).trim();
        buffer = buffer.slice(index + 1);
        if (!line) continue;
        let message;
        try {
          message = JSON.parse(line);
        } catch {
          continue;
        }
        handleClaudeMessage(session, message);
      }
    });

    let stderr = '';
    proc.stderr.setEncoding('utf8');
    proc.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-2000);
    });

    proc.on('error', (error) => {
      emit(session, { kind: 'error', text: `Claude başlatılamadı: ${error.message}` }, true);
    });
    proc.on('exit', (code) => {
      session.proc = null;
      running.delete(session);
      // Süreç kapanınca yanıtlanmamış izin istekleri geçersizdir: sayfadaki kartlar kapansın
      for (const requestId of session.pending.keys()) {
        emit(session, { kind: 'permission_answer', requestId, behavior: 'expired' }, true);
      }
      session.pending.clear();
      clearTimeout(session.idleTimer);
      if (code && session.status !== 'idle') {
        emit(session, { kind: 'error', text: `Claude beklenmedik şekilde kapandı (kod ${code}). ${stderr.trim()}` }, true);
      }
      setStatus(session, 'idle');
    });
  }

  // Sınır doluysa en uzun süredir boşta duran (işi bitmiş, onay beklemeyen) süreç kapatılıp yer açılır. Oturum diskte
  // durur, sonraki mesajla kaldığı yerden sürer. Çalışan ya da onay bekleyen süreç kapatılmaz.
  function closeIdleProcess() {
    let oldest = null;
    for (const candidate of running) {
      if (candidate.status !== 'idle' || candidate.pending.size || !candidate.proc) continue;
      if (!oldest || candidate.lastActiveAt < oldest.lastActiveAt) oldest = candidate;
    }
    if (!oldest) return false;
    running.delete(oldest);
    clearTimeout(oldest.idleTimer);
    oldest.proc.stdin.end();
    return true;
  }

  // Boşta kalan süreç kapatılır; oturum diskte durur, sonraki mesajla sürer
  function touch(session) {
    session.lastActiveAt = Date.now();
    clearTimeout(session.idleTimer);
    session.idleTimer = setTimeout(() => {
      if (session.proc && session.status === 'idle') session.proc.stdin.end();
      else if (session.proc) touch(session);
    }, CONFIG.idleMinutes * 60 * 1000);
  }

  function writeToClaude(session, payload) {
    ensureProcess(session);
    session.proc.stdin.write(JSON.stringify(payload) + '\n');
    touch(session);
  }

  function sendControl(session, request) {
    if (!session.proc) return;
    writeToClaude(session, { type: 'control_request', request_id: crypto.randomUUID(), request });
  }

  /** echo=false: mesajı gösteren olay başka yerde (API) yazıldı. */
  function sendUserMessage(session, text, echo = true) {
    const trimmed = String(text ?? '').trim();
    if (!trimmed) throw new Error('Mesaj boş olamaz.');
    writeToClaude(session, { type: 'user', message: { role: 'user', content: trimmed } });
    if (echo) emit(session, { kind: 'user', text: trimmed }, true);
    setStatus(session, 'running');
  }

  function answerPermission(session, body) {
    const request = session.pending.get(body.requestId);
    if (!request) throw new Error('Bu izin isteği artık geçerli değil.');
    const allow = body.behavior === 'allow';
    const response = allow
      ? { behavior: 'allow', updatedInput: request.input }
      : { behavior: 'deny', message: String(body.message ?? '').trim() || 'Yönetici bu işleme izin vermedi.' };
    writeToClaude(session, { type: 'control_response', response: { subtype: 'success', request_id: body.requestId, response } });
    session.pending.delete(body.requestId);
    emit(session, { kind: 'permission_answer', requestId: body.requestId, behavior: allow ? 'allow' : 'deny' }, true);
    if (!session.pending.size) setStatus(session, 'running');
  }

  /** Yalnız verilen ve değişen alanlar uygulanır. */
  function changeSettings(session, body) {
    if (body.model !== undefined && body.model !== session.model) {
      session.model = requireOption(body.model, modelIds(), 'model');
      sendControl(session, { subtype: 'set_model', model: session.model });
      emit(session, { kind: 'info', text: `Model: ${modelName(session.model)}` }, true);
    }
    if (body.mode !== undefined && body.mode !== session.mode) {
      session.mode = requireOption(body.mode, MODES, 'mod');
      sendControl(session, { subtype: 'set_permission_mode', mode: session.mode });
      emit(session, { kind: 'info', text: MODE_TEXT[session.mode] }, true);
    }
    if (body.effort !== undefined && body.effort !== (session.effort ?? '')) {
      if (session.status !== 'idle') throw new Error('Çaba, Claude çalışırken değiştirilemez.');
      session.effort = requireOption(body.effort, EFFORTS, 'çaba');
      // Çaba yalnız başlangıçta verilir: süreç kapanır, sonraki mesajda yeni ayarla sürer
      if (session.proc) session.proc.stdin.end();
      emit(session, { kind: 'info', text: `Çaba: ${session.effort || 'varsayılan'}` }, true);
    }
  }

  function interrupt(session) {
    if (!session.proc) return;
    for (const requestId of [...session.pending.keys()]) {
      answerPermission(session, { requestId, behavior: 'deny', message: 'Yönetici işlemi durdurdu.' });
    }
    sendControl(session, { subtype: 'interrupt' });
    emit(session, { kind: 'info', text: 'Durduruldu.' }, true);
  }

  // Oturum kapatıldı (Claude Oturumları > Kapat): onay bekleyen istekler reddedilir, çalışan iş durdurulur, süreç
  // kapanır ve yer açılır. Oturum diskte durur; yeniden açılınca sonraki mesajla kaldığı yerden sürer.
  function close(session) {
    const proc = session.proc;
    if (!proc) return;
    if (!proc.stdin.writableEnded) {
      if (session.status !== 'idle') {
        for (const requestId of [...session.pending.keys()]) {
          answerPermission(session, { requestId, behavior: 'deny', message: 'Yönetici oturumu kapattı.' });
        }
        sendControl(session, { subtype: 'interrupt' });
        // Durdurulan iş kısa sürede bitmezse süreç zorla kapatılır
        setTimeout(() => {
          if (session.proc === proc) proc.kill();
        }, CLOSE_KILL_MS);
      }
      proc.stdin.end();
    }
    running.delete(session);
    clearTimeout(session.idleTimer);
    // Boşta sayılır: süreç kapanırken "beklenmedik şekilde kapandı" hatası yazılmaz
    setStatus(session, 'idle');
  }

  function shutdown() {
    for (const session of running) session.proc?.kill();
  }

  return { sendUserMessage, answerPermission, changeSettings, interrupt, close, shutdown };
}

function ensureClaudeInstalled() {
  if (fs.existsSync(CLAUDE_PATH)) return;
  console.error(`Claude Code bulunamadı: ${CLAUDE_PATH} (config.json > claudePath)`);
  process.exit(1);
}

module.exports = { CONFIG, EFFORTS, MODES, attachRuntime, createEngine, ensureClaudeInstalled, modelIds, requireOption };
