// Zero-dependency HTTP server: tiny router + JSON body parsing + static files.
// Run with `npm start` (node src/server.js).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from './store.js';
import { registerRoutes } from './api.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, '..', 'public');
const PORT = process.env.PORT || 3000;

load();

// --- Minimal router -------------------------------------------------------
const routes = [];
function route(method, pattern, handler) {
  // Pattern like '/api/match/:id/answer' → regex with named groups.
  const keys = [];
  const rx = new RegExp(
    '^' + pattern.replace(/:[^/]+/g, m => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$'
  );
  routes.push({ method, rx, keys, handler });
}
const router = {
  get: (p, h) => route('GET', p, h),
  post: (p, h) => route('POST', p, h),
  delete: (p, h) => route('DELETE', p, h)
};
registerRoutes(router);

// --- Helpers exposed to handlers -----------------------------------------
function send(res, status, body, headers = {}) {
  const payload = typeof body === 'string' ? body : JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': typeof body === 'string' ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => {
      raw += c;
      if (raw.length > 1e6) { reject(new Error('payload too large')); req.destroy(); }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch { reject(new Error('invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png'
};

async function serveStatic(req, res, pathname) {
  let rel = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  if (rel === '/' || rel === '') rel = '/index.html';
  const filePath = join(PUBLIC_DIR, rel);
  if (!filePath.startsWith(PUBLIC_DIR)) return send(res, 403, 'Forbidden');
  try {
    const info = await stat(filePath);
    if (info.isDirectory()) throw new Error('dir');
    const content = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(content);
  } catch {
    // SPA fallback: serve index.html for unknown non-API GET routes.
    try {
      const content = await readFile(join(PUBLIC_DIR, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(content);
    } catch {
      send(res, 404, 'Not found');
    }
  }
}

// --- Request lifecycle ----------------------------------------------------
const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const { pathname } = url;

  if (!pathname.startsWith('/api/')) {
    if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
    return serveStatic(req, res, pathname);
  }

  // Match a route.
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const m = r.rx.exec(pathname);
    if (!m) continue;
    const params = {};
    r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    const ctx = {
      req, res, params, url,
      query: Object.fromEntries(url.searchParams),
      token: (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('token'),
      send: (status, body, headers) => send(res, status, body, headers),
      body: async () => readBody(req)
    };
    try {
      await r.handler(ctx);
    } catch (err) {
      const status = err.status || 500;
      if (status === 500) console.error('[api]', err);
      send(res, status, { error: err.message || 'Internal error' });
    }
    return;
  }
  send(res, 404, { error: 'Not found' });
});

server.listen(PORT, () => {
  console.log(`\n  ⚔️  Arena çalışıyor →  http://localhost:${PORT}\n`);
});
