// Köprünün yönetim sayfası: yalnız bu bilgisayardan açılır (http://localhost:<port>). Durumu, çalışan oturumları
// ve kaydı gösterir; ayarları (config.json) düzenler; köprüyü yeniden başlatır / durdurur.
// Ayarlar köprü açılırken okunduğu için kaydedince köprü yeniden başlar (start-worker.cmd 75 koduyla yeniden açar).
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { CONFIG } = require('./engine');

const CONFIG_FILE = path.join(__dirname, 'config.json');
const LOG_FILE = path.join(__dirname, 'data', 'worker.log');
const PAGE_FILE = path.join(__dirname, 'public', 'admin.html');
const MAX_BODY_BYTES = 256 * 1024;
const LOG_TAIL_BYTES = 40 * 1024;
// start-worker.cmd bu kodla kapanan köprüyü hemen yeniden başlatır
const RESTART_EXIT_CODE = 75;

const LIMITS = { projects: 20, models: 20, maxProcesses: 5, idleMinutes: 240, allowedUsers: 20 };
const ID_PATTERN = /^[a-z0-9][a-z0-9.-]{0,59}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const resolveDir = (dir) => path.resolve(__dirname, dir.replace(/^~(?=$|[\\/])/, os.homedir()));

function fail(message) {
  throw new Error(message);
}

function cleanText(value, label, maxLength) {
  const text = String(value ?? '').trim();
  if (!text) fail(`${label} boş olamaz.`);
  if (text.length > maxLength) fail(`${label} en çok ${maxLength} karakter olabilir.`);
  return text;
}

function cleanInteger(value, label, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > max) fail(`${label} 1 ile ${max} arasında bir sayı olmalıdır.`);
  return number;
}

function cleanDir(value, label) {
  const dir = cleanText(value, label, 300);
  if (!fs.existsSync(resolveDir(dir))) fail(`${label} bulunamadı: ${dir}`);
  return dir;
}

function uniqueIds(items, label) {
  const ids = items.map((item) => item.id);
  if (new Set(ids).size !== ids.length) fail(`${label} listesinde aynı anahtar iki kez var.`);
}

// Sayfadan gelen ayarları denetler; denetlenmeyen alan (port, claudePath) sayfadan değiştirilemez
function validateConfig(body) {
  const projects = (Array.isArray(body.projects) ? body.projects : []).map((project) => {
    const name = cleanText(project.name, 'Proje adı', 80);
    const id = String(project.id ?? '').trim();
    if (!ID_PATTERN.test(id)) fail(`"${name}" projesinin anahtarı küçük harf, rakam ve tire içermelidir.`);
    const addDirs = (Array.isArray(project.addDirs) ? project.addDirs : [])
      .filter((dir) => String(dir ?? '').trim())
      .map((dir) => cleanDir(dir, `"${name}" projesinin ek klasörü`));
    return { id, name, dir: cleanDir(project.dir, `"${name}" projesinin klasörü`), addDirs };
  });
  if (!projects.length) fail('En az bir proje olmalıdır.');
  if (projects.length > LIMITS.projects) fail(`En çok ${LIMITS.projects} proje olabilir.`);
  uniqueIds(projects, 'Proje');

  const models = (Array.isArray(body.models) ? body.models : []).map((model) => {
    const id = String(model.id ?? '').trim();
    if (!ID_PATTERN.test(id)) fail(`Model anahtarı geçersiz: ${id || '(boş)'}`);
    return { id, name: cleanText(model.name, 'Model adı', 60) };
  });
  if (!models.length) fail('En az bir model olmalıdır.');
  if (models.length > LIMITS.models) fail(`En çok ${LIMITS.models} model olabilir.`);
  uniqueIds(models, 'Model');
  if (!models.some((model) => model.id === body.defaultModel)) fail('Varsayılan model listede yok.');

  const allowedUsers = (Array.isArray(body.allowedUsers) ? body.allowedUsers : [])
    .map((email) => String(email ?? '').trim())
    .filter(Boolean);
  if (allowedUsers.length > LIMITS.allowedUsers) fail(`En çok ${LIMITS.allowedUsers} izinli kullanıcı olabilir.`);
  const invalid = allowedUsers.find((email) => !EMAIL_PATTERN.test(email));
  if (invalid) fail(`Geçersiz e-posta: ${invalid}`);

  return {
    maxProcesses: cleanInteger(body.maxProcesses, 'Aynı anda çalışan oturum', LIMITS.maxProcesses),
    idleMinutes: cleanInteger(body.idleMinutes, 'Boşta bekleme süresi', LIMITS.idleMinutes),
    defaultModel: body.defaultModel,
    allowedUsers,
    models,
    projects,
  };
}

function readConfigFile() {
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

function editableConfig() {
  const { maxProcesses, idleMinutes, defaultModel, allowedUsers = [], models, projects } = readConfigFile();
  return { maxProcesses, idleMinutes, defaultModel, allowedUsers, models, projects };
}

function saveConfig(body) {
  const current = readConfigFile();
  const next = { ...current, ...validateConfig(body) };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 4) + '\n');
}

function readLogTail() {
  if (!fs.existsSync(LOG_FILE)) return '';
  const { size } = fs.statSync(LOG_FILE);
  const length = Math.min(size, LOG_TAIL_BYTES);
  const buffer = Buffer.alloc(length);
  const file = fs.openSync(LOG_FILE, 'r');
  try {
    fs.readSync(file, buffer, 0, length, size - length);
  } finally {
    fs.closeSync(file);
  }
  const text = buffer.toString('utf8');
  // Baştaki yarım satır atılır
  return size > length ? text.slice(text.indexOf('\n') + 1) : text;
}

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
  if (request.method !== 'GET' && !origin) return false;
  return !origin || hosts.some((host) => origin === `http://${host}`);
}

/**
 * @param {object} bridge
 * @param {() => object} bridge.getStatus Köprünün durumu (API bağlantısı, oturumlar)
 * @param {(exitCode: number) => void} bridge.exit Çalışan Claude süreçlerini kapatıp köprüden çıkar
 */
function startAdmin({ getStatus, exit }) {
  const leaveSoon = (exitCode) => setTimeout(() => exit(exitCode), 300);

  async function route(request, response) {
    const url = new URL(request.url, `http://${request.headers.host}`);

    if (request.method === 'GET' && url.pathname === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      response.end(fs.readFileSync(PAGE_FILE));
      return;
    }
    if (request.method === 'GET' && url.pathname === '/api/status') return sendJson(response, 200, getStatus());
    if (request.method === 'GET' && url.pathname === '/api/config') return sendJson(response, 200, editableConfig());
    if (request.method === 'GET' && url.pathname === '/api/log') return sendJson(response, 200, { text: readLogTail() });

    if (request.method === 'POST' && url.pathname === '/api/config') {
      saveConfig(await readBody(request));
      sendJson(response, 200, { restarting: true });
      return leaveSoon(RESTART_EXIT_CODE);
    }
    if (request.method === 'POST' && url.pathname === '/api/restart') {
      sendJson(response, 200, { restarting: true });
      return leaveSoon(RESTART_EXIT_CODE);
    }
    if (request.method === 'POST' && url.pathname === '/api/stop') {
      sendJson(response, 200, { stopping: true });
      return leaveSoon(0);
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
  server.on('error', (error) => {
    console.error(`Yönetim sayfası açılamadı (port ${CONFIG.port}): ${error.code ?? error.message}`);
  });
  server.listen(CONFIG.port, '127.0.0.1', () => {
    console.log(`Yönetim sayfası: http://localhost:${CONFIG.port}`);
  });
}

module.exports = { startAdmin };
