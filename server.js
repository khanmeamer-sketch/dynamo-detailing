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

const FONTS_DIR = path.join(
  DIST_DIR,
  'assets',
  'node_modules',
  '@expo',
  'vector-icons',
  'build',
  'vendor',
  'react-native-vector-icons',
  'Fonts'
);

function getPreloadFontLinks() {
  try {
    const files = fs.readdirSync(FONTS_DIR);
    return files
      .filter((f) => f.startsWith('Ionicons.') || f.startsWith('MaterialCommunityIcons.'))
      .map(
        (f) =>
          `<link rel="preload" href="/assets/node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/${f}" as="font" type="font/ttf" crossorigin />`
      )
      .join('');
  } catch {
    return '';
  }
}

const FONT_PRELOAD_HTML = getPreloadFontLinks();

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
          FONT_PRELOAD_HTML +
          '<meta name="description" content="DYNAMO DETAILING — Premium doorstep car wash & detailing booking for Hatchback, Sedan & SUV. Book online and get instant WhatsApp confirmation." />' +
          '<meta property="og:type" content="website" />' +
          '<meta property="og:title" content="DYNAMO DETAILING — Premium Doorstep Car Wash" />' +
          '<meta property="og:description" content="Book doorstep exterior wash, interior cleaning, dashboard detailing, AC vent cleaning, door jambs, hand wax & tyre dressing. Instant booking!" />' +
          '<meta property="og:image" content="/icon.png" />' +
          '<meta name="twitter:card" content="summary_large_image" />' +
          '<meta name="twitter:title" content="DYNAMO DETAILING — Doorstep Car Detailing" />' +
          '<meta name="twitter:description" content="Premium black & gold doorstep car wash booking for Hatchback, Sedan & SUV." />' +
          '<meta name="theme-color" content="#0A0A0A" />' +
          '<meta name="apple-mobile-web-app-capable" content="yes" />' +
          '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />' +
          '<meta name="apple-mobile-web-app-title" content="DYNAMO" />' +
          '<link rel="manifest" href="/manifest.json" />' +
          '<link rel="apple-touch-icon" href="/icon.png" />' +
          '<style>html,body,#root{background-color:#050505;margin:0;padding:0;height:100%;}*::-webkit-scrollbar{width:6px;height:6px;}*::-webkit-scrollbar-track{background:#0a0a0a;}*::-webkit-scrollbar-thumb{background:rgba(212,175,55,0.35);border-radius:99px;}</style>';
        body = Buffer.from(
          html.includes('rel="manifest"') ? html : html.replace('</head>', `${pwaTags}</head>`),
          'utf8'
        );
      }
      const headers = {
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
      };
      if (ext === '.ttf' || ext === '.woff' || ext === '.woff2' || ext === '.otf') {
        headers['Access-Control-Allow-Origin'] = '*';
      }
      res.writeHead(200, headers);
      res.end(body);
    });
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`DYNAMO DETAILING web server running on port ${PORT}`);
});
