'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const core = require('./public/core.js');
const { summarizeWithLlm } = require('./lib/llm.js');

const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_PORT = 3000;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_KEY_LENGTH = 400;

// Load server-side secrets from .env (gitignored) when present; real environment variables win.
function loadEnvFile() {
  let raw;
  try { raw = fs.readFileSync(path.join(__dirname, '.env'), 'utf8'); } catch (err) { return; }
  raw.split(/\r?\n/).forEach(function (line) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m || process.env[m[1]] !== undefined) return;
    let value = m[2];
    if ((value[0] === '"' && value[value.length - 1] === '"') || (value[0] === "'" && value[value.length - 1] === "'")) value = value.slice(1, -1);
    process.env[m[1]] = value;
  });
}
loadEnvFile();

function serverGoogleConfig() {
  if (process.env.PRETRIAGE_NO_ENV_KEY === '1') return { apiKey: '', model: '' };
  const apiKey = typeof process.env.GOOGLE_API_KEY === 'string' ? process.env.GOOGLE_API_KEY.trim().slice(0, MAX_KEY_LENGTH) : '';
  const model = typeof process.env.GOOGLE_MODEL === 'string' ? process.env.GOOGLE_MODEL.trim().slice(0, 120) : '';
  return { apiKey: apiKey, model: model };
}

const MIME = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
});

const SECURITY_HEADERS = Object.freeze({
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "img-src 'self' data: blob:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'"
  ].join('; ')
});

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME['.json'],
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise(function (resolve, reject) {
    let settled = false;
    let size = 0;
    const chunks = [];
    req.on('data', function (chunk) {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        settled = true;
        reject(httpError(413, 'Request body is too large.'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', function () {
      if (settled) return;
      settled = true;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) return reject(httpError(400, 'Request body is empty.'));
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return reject(httpError(400, 'Request body must be a JSON object.'));
        }
        resolve(parsed);
      } catch (err) {
        reject(httpError(400, 'Request body is not valid JSON.'));
      }
    });
    req.on('error', function (err) {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

async function handleSummarize(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    return sendJson(res, err.status || 400, { ok: false, error: err.status ? err.message : 'Could not read request body.' });
  }

  const specialtyId = core.normalizeSpecialtyId(body.specialty);
  const spec = core.getSpecialty(specialtyId);
  const validation = core.validateAnswers(body.answers, specialtyId);
  if (!validation.ok) {
    return sendJson(res, 400, { ok: false, error: validation.errors.join(' '), errors: validation.errors });
  }

  const answers = validation.answers;
  // Doctor-facing content follows the patient form language. LLM validation is Turkish-only, so
  // EN/AR always use the deterministic rule engine to guarantee the note is written in that language.
  const lang = core.normalizeLang(typeof body.lang === 'string' ? body.lang : 'tr');
  const locSpec = core.localizedSpecialty(specialtyId, lang);
  const explicitKey = typeof body.apiKey === 'string' ? body.apiKey.trim().slice(0, MAX_KEY_LENGTH) : '';
  const google = serverGoogleConfig();
  let providerKey;
  let apiKey;
  let model = '';
  if (explicitKey) {
    providerKey = typeof body.provider === 'string' && core.PROVIDERS[body.provider] ? body.provider : 'openai';
    apiKey = explicitKey;
  } else if (google.apiKey) {
    providerKey = 'google';
    apiKey = google.apiKey;
    model = google.model;
  } else {
    providerKey = typeof body.provider === 'string' && core.PROVIDERS[body.provider] ? body.provider : 'google';
    apiKey = '';
  }
  const warnings = core.getWarningSymptoms(answers, specialtyId);
  const startedAt = Date.now();

  let fields = null;
  let mode = 'rule';
  let meta = null;
  let fallbackReason = null;

  if (apiKey && lang === 'tr') {
    try {
      const result = await summarizeWithLlm({ provider: providerKey, apiKey: apiKey, model: model || undefined, answers: answers, specialty: specialtyId });
      fields = result.fields;
      mode = 'llm';
      meta = { provider: result.provider, providerLabel: result.providerLabel, model: result.model };
    } catch (err) {
      fallbackReason = err && err.userMessage ? err.userMessage : 'LLM isteği başarısız oldu.';
      console.warn('[summarize] LLM unavailable, using Smart Rule Engine fallback: ' + (err && err.message ? err.message : 'unknown error'));
    }
  }

  if (!fields) fields = core.ruleBasedFields(answers, specialtyId, lang);

  const flags = core.analyzeClinicalFlags(answers, specialtyId, lang);
  const triage = core.computeTriage(answers, specialtyId, lang);
  const headers = core.localizedHeaders(specialtyId, lang);

  return sendJson(res, 200, {
    ok: true,
    mode: mode,
    lang: lang,
    specialty: specialtyId,
    specialtyLabel: lang === 'tr' ? spec.label : locSpec.label,
    headers: headers,
    summary: core.renderSummary(fields, specialtyId, lang),
    ruleSummary: core.ruleBasedSummary(answers, specialtyId, lang),
    fields: fields,
    hasWarning: warnings.length > 0,
    warningSymptoms: warnings,
    triage: triage,
    clinicalFlags: flags.flags,
    followUpQuestions: core.generateFollowUpQuestions(answers, specialtyId, lang),
    provider: meta ? meta.provider : (apiKey ? providerKey : null),
    providerLabel: meta ? meta.providerLabel : (apiKey ? core.PROVIDERS[providerKey].label : null),
    model: meta ? meta.model : null,
    elapsedMs: Math.max(0, Date.now() - startedAt),
    fallbackReason: fallbackReason
  });
}

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    return res.end('Method Not Allowed');
  }

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (err) {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }
  if (decoded.indexOf('\0') >= 0) {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Bad Request');
  }

  const relativePath = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const filePath = path.resolve(PUBLIC_DIR, relativePath);
  const rel = path.relative(PUBLIC_DIR, filePath);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Not Found');
  }

  fs.stat(filePath, function (err, stat) {
    if (err || !stat.isFile()) {
      res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    const headers = {
      ...SECURITY_HEADERS,
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': ext === '.woff2' ? 'public, max-age=86400' : 'no-store'
    };
    res.writeHead(200, headers);
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(filePath);
    stream.on('error', function () {
      res.destroy();
    });
    stream.pipe(res);
  });
}

// shortcut: localhost demo server with no auth, sessions, or rate limiting; add them before any shared deployment.
function createServer() {
  return http.createServer(function (req, res) {
    let pathname;
    try {
      pathname = new URL(req.url, 'http://localhost').pathname;
    } catch (err) {
      res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Bad Request');
    }

    if (pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, service: 'pretriage-demo' });
    }
    if (pathname === '/api/summarize') {
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
      }
      handleSummarize(req, res).catch(function (err) {
        console.error('[server] Unexpected summarize error:', err && err.message ? err.message : err);
        if (!res.headersSent) sendJson(res, 500, { ok: false, error: 'Unexpected server error.' });
        else res.end();
      });
      return;
    }
    return serveStatic(req, res, pathname);
  });
}

function findChrome() {
  const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA];
  for (let i = 0; i < roots.length; i += 1) {
    if (!roots[i]) continue;
    const exe = path.join(roots[i], 'Google', 'Chrome', 'Application', 'chrome.exe');
    if (fs.existsSync(exe)) return exe;
  }
  return null;
}

function openBrowser(url) {
  try {
    let child;
    if (process.platform === 'win32') {
      // Voice-to-text needs Chrome/Edge; Brave's SpeechRecognition fails with a network error.
      const chrome = findChrome();
      child = chrome
        ? spawn(chrome, [url], { detached: true, stdio: 'ignore' })
        : spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true });
    } else if (process.platform === 'darwin') {
      child = spawn('open', [url], { detached: true, stdio: 'ignore' });
    } else {
      child = spawn('xdg-open', [url], { detached: true, stdio: 'ignore' });
    }
    child.on('error', function () { /* browser launch is best-effort */ });
    child.unref();
  } catch (err) { /* browser launch is best-effort */ }
}

if (require.main === module) {
  const port = Number(process.env.PORT) || DEFAULT_PORT;
  const host = process.env.HOST || '127.0.0.1';
  const server = createServer();
  server.on('error', function (err) {
    if (err && err.code === 'EADDRINUSE') {
      console.error('\n  Port ' + port + ' is already in use. Start with another port, e.g. PORT=3001 node server.js\n');
    } else {
      console.error('[server] Failed to start:', err && err.message ? err.message : err);
    }
    process.exit(1);
  });
  server.listen(port, host, function () {
    const url = 'http://localhost:' + port;
    console.log('\n  PreTriage demo is running');
    console.log('  Open: ' + url);
    console.log('  Press Ctrl+C to stop\n');
    if (process.env.NO_OPEN !== '1') openBrowser(url);
  });
}

module.exports = { createServer: createServer };
