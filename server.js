const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = parseInt(process.env.PORT || '3000', 10);
const PUBLIC_DIR = path.join(__dirname, 'public');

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

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(parsedUrl.pathname);

  // Healthcheck endpoint for Render / UptimeRobot / cron-job.org / GitHub Actions keep-alive
  if (pathname === '/health' || pathname === '/healthz' || pathname === '/ping') {
    const payload = JSON.stringify({
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(payload);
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

  // Optional built-in self-ping if deployed as a Render Free Web Service (RENDER_EXTERNAL_URL is auto-injected by Render)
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
