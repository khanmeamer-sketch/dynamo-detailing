const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8080;
const DIST_DIR = path.join(__dirname, 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.otf': 'font/otf',
  '.wasm': 'application/wasm',
};

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || '/').split('?')[0];
  let filePath = path.join(DIST_DIR, reqUrl === '/' ? 'index.html' : reqUrl);

  // Prevent directory traversal
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // SPA fallback to dist/index.html
      filePath = path.join(DIST_DIR, 'index.html');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const cacheControl =
        ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable';
      let body = data;
      if (ext === '.html' && path.basename(filePath) === 'index.html') {
        const html = data.toString('utf8');
        const pwaTags =
          '<meta name="theme-color" content="#0A0A0A" />' +
          '<meta name="apple-mobile-web-app-capable" content="yes" />' +
          '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />' +
          '<meta name="apple-mobile-web-app-title" content="DYNAMO" />' +
          '<link rel="manifest" href="/manifest.json" />' +
          '<link rel="apple-touch-icon" href="/icon.png" />';
        body = Buffer.from(
          html.includes('rel="manifest"') ? html : html.replace('</head>', `${pwaTags}</head>`),
          'utf8'
        );
      }
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
      });
      res.end(body);
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`DYNAMO DETAILING web server running on port ${PORT}`);
});
