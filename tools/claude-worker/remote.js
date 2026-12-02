// Köprünün Destek Alanı'na bağlı hâli: API'den komutları (mesaj, izin cevabı, ayar, durdurma, kapatma) alır, Claude'un
// olaylarını API'ye yazar; sohbet Destek Alanı'ndaki Claude Oturumları ekranında görünür.
// Çalıştırma: node tools/claude-worker            (API: environment.prod.ts'teki adres)
//             node tools/claude-worker --api=http://localhost:8990/api   (yerel API)
// API'deki uç: ClaudeWorker/sync (X-Deploy-Key; anahtar yayın araçlarıyla aynı dosyada).
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { CONFIG, attachRuntime, createEngine } = require('./engine');
const { startAdmin } = require('./admin');
const { CONFIG: PUBLISH_CONFIG, getApiBaseUrl } = require('../publish/common');

const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'remote-state.json');

// Çalışan oturum varken olaylar sık gönderilir; boştayken yalnız komut beklenir
const ACTIVE_INTERVAL_MS = 400;
const IDLE_INTERVAL_MS = 2000;
const ERROR_INTERVAL_MS = 5000;
// API'ye ulaşılamazken biriken canlı parçalar atılır (kayıtlı olaylar atılmaz)
const MAX_LIVE_BUFFER = 500;

/** @type {Map<string, object>} */
const sessions = new Map();
let outEvents = [];
let outLive = [];
/** @type {Map<string, {addTokens: number, addDurationMs: number}>} */
const dirtyStates = new Map();
let ackSeq = 0;
let apiBaseUrl = '';
let deployKey = '';
let lastError = '';
let connected = false;
const startedAt = Date.now();

function readDeployKey() {
  const file = PUBLISH_CONFIG.deployKeyFile.replace(/^~(?=$|[\\/])/, os.homedir());
  if (!fs.existsSync(file)) throw new Error(`Anahtar dosyası yok: ${file}`);
  const key = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')).key;
  if (!key) throw new Error(`Anahtar dosyasında "key" boş: ${file}`);
  return key;
}

function loadState() {
  try {
    ackSeq = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')).ackSeq ?? 0;
  } catch {
    ackSeq = 0;
  }
}

function saveState() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify({ ackSeq }));
}

function markDirty(session, result) {
  const state = dirtyStates.get(session.id) ?? { addTokens: 0, addDurationMs: 0 };
  if (result) {
    state.addTokens += result.tokens;
    state.addDurationMs += result.durationMs;
  }
  dirtyStates.set(session.id, state);
}

const engine = createEngine({
  emit(session, event, persist) {
    const { kind, ...payload } = event;
    if (persist) {
      outEvents.push({ sessionId: session.id, kind, payload });
      return;
    }
    // Art arda gelen yazı parçaları tek olayda birleşir
    const last = outLive.at(-1);
    if (kind === 'delta' && last?.kind === 'delta' && last.sessionId === session.id) {
      last.payload.text += payload.text;
      return;
    }
    outLive.push({ sessionId: session.id, kind, payload });
    if (outLive.length > MAX_LIVE_BUFFER) outLive = outLive.slice(-MAX_LIVE_BUFFER);
  },
  onStatus: (session) => markDirty(session),
  onChange: (session, result) => markDirty(session, result),
});

// Komutla gelen oturum bilgisi API'deki güncel ayardır; bellekteki oturumun ayarı "settings" komutuyla değişir
function getSession(command) {
  let session = sessions.get(command.sessionId);
  if (!session) {
    session = attachRuntime({
      id: command.sessionId,
      projectId: command.projectKey,
      model: command.model,
      effort: command.effort ?? '',
      mode: command.mode,
      // Claude Code oturum numarası olarak Destek Alanı'ndaki oturumun kimliği kullanılır
      claudeSessionId: command.sessionId,
      started: command.isStarted,
    });
    sessions.set(session.id, session);
  }
  return session;
}

const HANDLERS = {
  message: (session, payload) => engine.sendUserMessage(session, payload.text, false),
  permission: (session, payload) => engine.answerPermission(session, payload),
  settings: (session, payload) => engine.changeSettings(session, payload),
  interrupt: (session) => engine.interrupt(session),
  close: (session) => engine.close(session),
};

function runCommand(command) {
  const session = getSession(command);
  try {
    const handler = HANDLERS[command.kind];
    if (!handler) throw new Error(`Bilinmeyen komut: ${command.kind}`);
    handler(session, command.payload ?? {});
  } catch (error) {
    if (command.kind === 'permission' && command.payload?.requestId) {
      outEvents.push({
        sessionId: session.id,
        kind: 'permission_answer',
        payload: { requestId: command.payload.requestId, behavior: 'expired' },
      });
      return;
    }
    outEvents.push({ sessionId: session.id, kind: 'error', payload: { text: error.message } });
    // Mesaj işlenemediyse oturum "çalışıyor" görünmesin
    if (!session.proc || session.status === 'idle') markDirty(session);
  }
}

async function sync() {
  const events = outEvents;
  const live = outLive;
  const states = [...dirtyStates.entries()];
  outEvents = [];
  outLive = [];
  dirtyStates.clear();

  const body = {
    defaultModel: CONFIG.defaultModel,
    models: CONFIG.models,
    projects: CONFIG.projects.map(({ id, name }) => ({ id, name })),
    allowedUsers: CONFIG.allowedUsers ?? [],
    ackCommandSeq: ackSeq,
    events,
    live,
    sessions: states.map(([id, state]) => {
      const session = sessions.get(id);
      return { id, status: session.status, isStarted: !!session.started, ...state };
    }),
  };

  let data;
  try {
    const response = await fetch(`${apiBaseUrl}/ClaudeWorker/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Deploy-Key': deployKey },
      body: JSON.stringify(body),
    });
    const text = await response.text();
    if (!response.ok) {
      let message = text.slice(0, 200);
      try {
        message = JSON.parse(text).message ?? message;
      } catch {
        // JSON olmayan hata sayfası
      }
      throw new Error(`HTTP ${response.status}: ${message}`);
    }
    data = JSON.parse(text).data;
  } catch (error) {
    // Gönderilemeyenler bir sonraki denemede yeniden gider (canlı parçalar hariç)
    outEvents = events.concat(outEvents);
    for (const [id, state] of states) {
      const pending = dirtyStates.get(id);
      dirtyStates.set(id, {
        addTokens: state.addTokens + (pending?.addTokens ?? 0),
        addDurationMs: state.addDurationMs + (pending?.addDurationMs ?? 0),
      });
    }
    throw error;
  }

  for (const command of data?.commands ?? []) {
    if (command.seq <= ackSeq) continue;
    runCommand(command);
    ackSeq = command.seq;
    saveState();
  }
}

function isActive() {
  if (outEvents.length || outLive.length || dirtyStates.size) return true;
  for (const session of sessions.values()) {
    if (session.proc && session.status !== 'idle') return true;
  }
  return false;
}

async function loop() {
  let delay;
  try {
    await sync();
    if (lastError) console.log('API bağlantısı yeniden kuruldu.');
    lastError = '';
    connected = true;
    delay = isActive() ? ACTIVE_INTERVAL_MS : IDLE_INTERVAL_MS;
  } catch (error) {
    const message = error.cause?.code ?? error.message;
    if (message !== lastError) console.error(`API'ye ulaşılamıyor (${apiBaseUrl}): ${message}`);
    lastError = message;
    connected = false;
    delay = ERROR_INTERVAL_MS;
  }
  setTimeout(loop, delay);
}

// Yönetim sayfasının gösterdiği durum
function getStatus() {
  return {
    apiBaseUrl,
    connected,
    lastError,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    maxProcesses: CONFIG.maxProcesses,
    sessions: [...sessions.values()].map((session) => ({
      projectName: CONFIG.projects.find((project) => project.id === session.projectId)?.name ?? session.projectId,
      model: session.model,
      mode: session.mode,
      status: session.status,
      running: !!session.proc,
    })),
  };
}

function start(apiOverride) {
  apiBaseUrl = (apiOverride || getApiBaseUrl()).replace(/\/+$/, '');
  // Yerel API geliştirme sertifikasıyla (kendinden imzalı) çalışır; yalnız localhost için sertifika denetlenmez
  if (/^https:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(apiBaseUrl)) process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  deployKey = readDeployKey();
  loadState();

  const exit = (exitCode) => {
    engine.shutdown();
    process.exit(exitCode);
  };
  process.on('SIGINT', () => exit(0));
  process.on('SIGTERM', () => exit(0));
  startAdmin({ getStatus, exit });

  console.log(`Claude köprüsü çalışıyor, API: ${apiBaseUrl}  (kapatmak için Ctrl+C)`);
  loop();
}

module.exports = { start };
