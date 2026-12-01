// Yerel deneme sayfası: Destek Alanı'na bağlanmadan, yalnız bu bilgisayardan açılan sohbet sayfası
// (http://localhost:<port>). Çalıştırma: node tools/claude-worker --local
// Oturum geçmişi data/ klasöründe durur (repoya girmez).
'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { CONFIG, EFFORTS, MODES, attachRuntime, createEngine, modelIds, requireOption } = require('./engine');

const DATA_DIR = path.join(__dirname, 'data');
const INDEX_FILE = path.join(DATA_DIR, 'sessions.json');
const PAGE_FILE = path.join(__dirname, 'public', 'index.html');
const MAX_BODY_BYTES = 1024 * 1024;

fs.mkdirSync(DATA_DIR, { recursive: true });

/** @type {Map<string, object>} */
const sessions = new Map();

// ---------- Kalıcılık ----------

function loadSessions() {
  if (!fs.existsSync(INDEX_FILE)) return;
  for (const meta of JSON.parse(fs.readFileSync(INDEX_FILE, 'utf8'))) {
    const session = attachRuntime({ ...meta, events: [], seq: 0, clients: new Set() });
    const file = eventFile(session.id);
    if (fs.existsSync(file)) {
      for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
        if (!line.trim()) continue;
        try {
          session.events.push(JSON.parse(line));
        } catch {
          // yarım yazılmış satır atlanır
        }
      }
      session.seq = session.events.at(-1)?.seq ?? 0;
    }
    sessions.set(session.id, session);
  }
}

const eventFile = (id) => path.join(DATA_DIR, `${id}.jsonl`);

function toMeta(session) {
  const { id, title, projectId, model, effort, mode, claudeSessionId, started, createdAt, updatedAt, totals } = session;
  return { id, title, projectId, model, effort, mode, claudeSessionId, started, createdAt, updatedAt, totals };
}

function saveIndex() {
  fs.writeFileSync(INDEX_FILE, JSON.stringify([...sessions.values()].map(toMeta), null, 2));
}

function toSummary(session) {
  return { ...toMeta(session), status: session.status, running: !!session.proc };
}

// ---------- Olaylar ----------

// persist=false: kelime kelime akan parçalar; yalnız açık sayfalara gider, kaydedilmez
function emit(session, event, persist = true) {
  if (event.kind === 'result') event.totals = session.totals;
  if (persist) {
    event.seq = ++session.seq;
    event.at = new Date().toISOString();
    session.events.push(event);
    session.updatedAt = event.at;
    fs.appendFile(eventFile(session.id), JSON.stringify(event) + '\n', () => {});
  }
  const data = `data: ${JSON.stringify(event)}\n\n`;
  for (const client of session.clients) client.write(data);
}

const engine = createEngine({
  emit,
  onStatus: (session) => emit(session, { kind: 'status', status: session.status }, false),
  onChange: (session, result) => {
    if (result) {
      session.totals = {
        tokens: (session.totals?.tokens ?? 0) + result.tokens,
        durationMs: (session.totals?.durationMs ?? 0) + result.durationMs,
        turns: (session.totals?.turns ?? 0) + 1,
      };
    }
    saveIndex();
  },
});

// ---------- İşlemler ----------

function createSession(body) {
  const text = String(body.text ?? '').trim();
  if (!text) throw new Error('Talep metni boş olamaz.');
  const project = CONFIG.projects.find((item) => item.id === body.projectId);
  if (!project) throw new Error('Proje seçilmedi.');
  const now = new Date().toISOString();
  const session = {
    id: crypto.randomUUID(),
    title: String(body.title ?? '').trim().slice(0, 120) || text.slice(0, 60),
    projectId: project.id,
    model: requireOption(body.model ?? CONFIG.defaultModel, modelIds(), 'model'),
    effort: requireOption(body.effort ?? '', EFFORTS, 'çaba'),
    mode: requireOption(body.mode ?? 'plan', MODES, 'mod'),
    claudeSessionId: crypto.randomUUID(),
    started: false,
    createdAt: now,
    updatedAt: now,
    totals: { tokens: 0, durationMs: 0, turns: 0 },
    events: [],
    seq: 0,
    clients: new Set(),
  };
  attachRuntime(session);
  sessions.set(session.id, session);
  saveIndex();
  try {
    engine.sendUserMessage(session, text);
  } catch (error) {
    emit(session, { kind: 'error', text: error.message });
  }
  return session;
}

// ---------- HTTP ----------

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(body));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('İstek çok büyük.'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new Error('Geçersiz istek gövdesi.'));
      }
    });
    request.on('error', reject);
  });
}

// Sayfa yalnız bu bilgisayardan kullanılır: başka sitelerin buraya istek atması engellenir
function isLocalRequest(request) {
  const hosts = [`localhost:${CONFIG.port}`, `127.0.0.1:${CONFIG.port}`];
  if (!hosts.includes(request.headers.host)) return false;
  const origin = request.headers.origin;
  return !origin || hosts.some((host) => origin === `http://${host}`);
}

function openEventStream(session, request, response, after) {
  response.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
  });
  for (const event of session.events) {
    if (event.seq > after) response.write(`data: ${JSON.stringify(event)}\n\n`);
  }
  response.write(`data: ${JSON.stringify({ kind: 'ready', session: toSummary(session) })}\n\n`);
  session.clients.add(response);
  const ping = setInterval(() => response.write(': ping\n\n'), 25000);
  request.on('close', () => {
    clearInterval(ping);
    session.clients.delete(response);
  });
}

const ACTIONS = {
  message: (session, body) => engine.sendUserMessage(session, body.text),
  permission: (session, body) => engine.answerPermission(session, body),
  settings: (session, body) => {
    engine.changeSettings(session, body);
    saveIndex();
  },
  interrupt: (session) => engine.interrupt(session),
};

async function route(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);
  const parts = url.pathname.split('/').filter(Boolean);

  if (request.method === 'GET' && url.pathname === '/') {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    response.end(fs.readFileSync(PAGE_FILE));
    return;
  }
  if (parts[0] !== 'api') return sendJson(response, 404, { message: 'Bulunamadı.' });

  if (request.method === 'GET' && parts[1] === 'config') {
    return sendJson(response, 200, {
      models: CONFIG.models,
      defaultModel: CONFIG.defaultModel,
      projects: CONFIG.projects.map(({ id, name }) => ({ id, name })),
    });
  }
  if (parts[1] !== 'sessions') return sendJson(response, 404, { message: 'Bulunamadı.' });

  if (parts.length === 2 && request.method === 'GET') {
    const list = [...sessions.values()].map(toSummary).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return sendJson(response, 200, list);
  }
  if (parts.length === 2 && request.method === 'POST') {
    return sendJson(response, 200, toSummary(createSession(await readBody(request))));
  }

  const session = sessions.get(parts[2]);
  if (!session) return sendJson(response, 404, { message: 'Oturum bulunamadı.' });

  if (request.method === 'GET' && parts[3] === 'events') {
    return openEventStream(session, request, response, Number(url.searchParams.get('after')) || 0);
  }
  const action = ACTIONS[parts[3]];
  if (request.method === 'POST' && action) {
    action(session, await readBody(request));
    return sendJson(response, 200, toSummary(session));
  }
  return sendJson(response, 404, { message: 'Bulunamadı.' });
}

const server = http.createServer((request, response) => {
  if (!isLocalRequest(request)) return sendJson(response, 403, { message: 'Yalnız bu bilgisayardan kullanılabilir.' });
  route(request, response).catch((error) => {
    if (!response.headersSent) sendJson(response, 400, { message: error.message });
    else response.end();
  });
});

function start() {
  const shutdown = () => {
    engine.shutdown();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  loadSessions();
  server.listen(CONFIG.port, '127.0.0.1', () => {
    console.log(`Claude köprüsü (yerel sayfa) çalışıyor: http://localhost:${CONFIG.port}  (kapatmak için Ctrl+C)`);
  });
}

module.exports = { start };
