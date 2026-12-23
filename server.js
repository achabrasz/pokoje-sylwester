const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT || '3000', 10);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const ENTRIES_FILE = path.join(DATA_DIR, 'imiona.json');
const MAX_ENTRIES = 500;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

// Load persisted names list
fs.mkdirSync(DATA_DIR, { recursive: true });
let entries = [];
try {
  if (fs.existsSync(ENTRIES_FILE)) {
    const raw = JSON.parse(fs.readFileSync(ENTRIES_FILE, 'utf8'));
    if (Array.isArray(raw)) entries = raw;
  }
} catch (e) {
  console.error('Nie udalo sie wczytac imiona.json:', e.message);
}

function saveEntries() {
  try {
    fs.writeFileSync(ENTRIES_FILE, JSON.stringify(entries, null, 2), 'utf8');
  } catch (e) {
    console.error('Blad zapisu imiona.json:', e.message);
  }
}

function sanitizeText(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 4096) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const payload = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(payload);
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  // Healthcheck endpoint for Render / UptimeRobot / cron-job.org / GitHub Actions keep-alive
  if (pathname === '/health' || pathname === '/healthz' || pathname === '/ping') {
    sendJson(res, 200, {
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      entriesCount: entries.length,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // API: Get all saved names
  if (pathname === '/api/imiona' && req.method === 'GET') {
    sendJson(res, 200, { entries: entries.slice().reverse() });
    return;
  }

  // API: Save a new name before redirecting to payment gateway
  if (pathname === '/api/imiona' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const name = sanitizeText(body.name, 50);
      if (!name) {
        sendJson(res, 400, { error: 'Brak imienia' });
        return;
      }

      const entry = {
        id: crypto.randomBytes(6).toString('hex'),
        name,
        method: null,
        createdAt: new Date().toISOString(),
      };
      entries.push(entry);
      if (entries.length > MAX_ENTRIES) {
        entries = entries.slice(entries.length - MAX_ENTRIES);
      }
      saveEntries();
      sendJson(res, 201, { ok: true, entry });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }

  // API: Update clicked payment method for a saved entry
  if (pathname === '/api/imiona/method' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const id = sanitizeText(body.id, 32);
      const method = sanitizeText(body.method, 60);
      if (id && method) {
        const found = entries.find((item) => item.id === id);
        if (found) {
          found.method = method;
          saveEntries();
        }
      }
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return;
  }

  let relPath = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(path.join(PUBLIC_DIR, relPath));

  // Prevent directory traversal
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(safePath, (err, stats) => {
    const targetFile = !err && stats.isFile() ? safePath : path.join(PUBLIC_DIR, 'index.html');
    const ext = path.extname(targetFile).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(targetFile, (readErr, data) => {
      if (readErr) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Internal Server Error');
        return;
      }

      const headers = {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
        'Cache-Control': 'public, max-age=0, must-revalidate',
      };

      const acceptEncoding = req.headers['accept-encoding'] || '';
      const compressible = ['.html', '.css', '.js', '.svg', '.json'].includes(ext);

      if (compressible && acceptEncoding.includes('gzip')) {
        zlib.gzip(data, (zipErr, zipped) => {
          if (zipErr) {
            res.writeHead(200, headers);
            res.end(data);
            return;
          }
          headers['Content-Encoding'] = 'gzip';
          res.writeHead(200, headers);
          res.end(zipped);
        });
      } else {
        res.writeHead(200, headers);
        res.end(data);
      }
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Serwer Pokoje-Sylwester działa na http://localhost:${PORT}`);

  // Built-in self-ping if deployed as a Render Free Web Service (RENDER_EXTERNAL_URL is auto-injected by Render)
  const externalUrl = process.env.RENDER_EXTERNAL_URL || process.env.KEEPALIVE_URL;
  if (externalUrl) {
    const pingTarget = externalUrl.replace(/\/+$/, '') + '/health';
    console.log(`Aktywowano cykliczny keep-alive co 10 min -> ${pingTarget}`);
    setInterval(() => {
      const client = pingTarget.startsWith('https') ? https : http;
      const req = client.get(pingTarget, (resp) => {
        resp.resume();
      });
      req.on('error', () => {});
      req.setTimeout(10000, () => req.destroy());
    }, 10 * 60 * 1000).unref();
  }
});
