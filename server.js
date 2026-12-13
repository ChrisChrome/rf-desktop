// Tiny static file server for the bundled site. Binds to 127.0.0.1 only.
// Needed because the editor uses ES modules and Web Serial, which don't work over file://.
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm', '.csv': 'text/csv; charset=utf-8',
};

const SHELL_DIR = path.join(__dirname, 'shell');
const SHELL_FILES = { '/__shell/app.css': 'app-shell.css', '/__shell/app.js': 'app-shell.js' };
const SHELL_HEAD = '<link rel="stylesheet" href="/__shell/app.css">';
const SHELL_TAIL = '<script src="/__shell/app.js"></script>';

// Add the app's stylesheet and button bar to every HTML page as it is served; the site files stay untouched.
function wrapHtml(buf) {
  let h = buf.toString('utf8');
  h = h.includes('</head>') ? h.replace('</head>', SHELL_HEAD + '</head>') : SHELL_HEAD + h;
  h = h.includes('</body>') ? h.replace('</body>', SHELL_TAIL + '</body>') : h + SHELL_TAIL;
  return Buffer.from(h, 'utf8');
}

function startServer(root) {
  const base = path.resolve(root);
  const server = http.createServer(async (req, res) => {
    try {
      let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      if (SHELL_FILES[rel]) {
        const f = SHELL_FILES[rel];
        const body = await fs.promises.readFile(path.join(SHELL_DIR, f)); // read first: a failure becomes a clean 400
        res.writeHead(200, { 'Content-Type': MIME[path.extname(f)], 'Cache-Control': 'no-cache' });
        res.end(body);
        return;
      }
      const file = path.resolve(base, '.' + rel);
      if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
      let data;
      try { data = await fs.promises.readFile(file); }
      catch { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
      if (path.extname(file).toLowerCase() === '.html') data = wrapHtml(data);
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      });
      res.end(data);
    } catch {
      if (!res.headersSent) res.writeHead(400).end('Bad request'); else res.end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}
module.exports = { startServer };
