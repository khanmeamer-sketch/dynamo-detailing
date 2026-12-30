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
  '.apk': 'application/vnd.android.package-archive',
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

const https = require('https');

const OWNER_WHATSAPP = '919581779830';
const CALLMEBOT_API_KEY = process.env.CALLMEBOT_API_KEY || '';
const NTFY_TOPIC = process.env.NTFY_TOPIC || 'dynamo-detailing-orders-9581779830-k8x2';
const META_WA_TOKEN = process.env.META_WA_TOKEN || '';
const META_WA_PHONE_ID = process.env.META_WA_PHONE_ID || '';

function sendMetaWhatsApp(text) {
  return new Promise((resolve) => {
    if (!META_WA_TOKEN || !META_WA_PHONE_ID) {
      resolve({ sent: false, configured: false });
      return;
    }
    const payload = JSON.stringify({
      messaging_product: 'whatsapp',
      to: OWNER_WHATSAPP,
      type: 'text',
      text: { body: text.slice(0, 4000) },
    });
    const bodyBuf = Buffer.from(payload, 'utf8');
    const req = https.request(
      {
        hostname: 'graph.facebook.com',
        path: `/v21.0/${encodeURIComponent(META_WA_PHONE_ID)}/messages`,
        method: 'POST',
        timeout: 10000,
        headers: {
          Authorization: `Bearer ${META_WA_TOKEN}`,
          'Content-Type': 'application/json',
          'Content-Length': bodyBuf.length,
        },
      },
      (resp) => {
        resp.resume();
        resolve({ sent: resp.statusCode >= 200 && resp.statusCode < 300, configured: true });
      }
    );
    req.on('error', () => resolve({ sent: false, configured: true }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ sent: false, configured: true });
    });
    req.write(bodyBuf);
    req.end();
  });
}

function sendNtfyAlert(text) {
  return new Promise((resolve) => {
    if (!NTFY_TOPIC) {
      resolve({ sent: false, configured: false });
      return;
    }

    const idMatch = text.match(/Booking ID:\s*\*?([A-Z0-9-]+)\*?/i);
    const title = idMatch
      ? `New Booking: ${idMatch[1]}`
      : 'New Booking - DYNAMO DETAILING';

    const mobileMatch = text.match(/Mobile:\*?\s*\+?91\s*(\d{10})/i);
    const mapMatch = text.match(/https:\/\/maps\.google\.com\/\?q=[^\s]+/i);

    const actions = [
      {
        action: 'view',
        label: 'Open Admin',
        url: 'https://dynamo-detailing.cloud.run/?portal=admin',
      },
    ];
    if (mobileMatch) {
      actions.push({
        action: 'view',
        label: 'WhatsApp Customer',
        url: `https://wa.me/91${mobileMatch[1]}`,
      });
    }
    if (mapMatch) {
      actions.push({
        action: 'view',
        label: 'Open Map',
        url: mapMatch[0],
      });
    }

    const payload = JSON.stringify({
      topic: NTFY_TOPIC,
      title,
      message: text.replace(/\*/g, ''),
      priority: 4,
      tags: ['car', 'bell'],
      click: 'https://dynamo-detailing.cloud.run/?portal=admin',
      actions,
    });
    const bodyBuf = Buffer.from(payload, 'utf8');

    const req = https.request(
      {
        hostname: 'ntfy.sh',
        path: '/',
        method: 'POST',
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': bodyBuf.length,
        },
      },
      (resp) => {
        resp.resume();
        resolve({ sent: resp.statusCode >= 200 && resp.statusCode < 300, configured: true });
      }
    );
    req.on('error', () => resolve({ sent: false, configured: true }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ sent: false, configured: true });
    });
    req.write(bodyBuf);
    req.end();
  });
}

function sendCallMeBotWhatsApp(text) {
  return new Promise((resolve) => {
    if (!CALLMEBOT_API_KEY) {
      resolve({ sent: false, configured: false });
      return;
    }
    const url =
      'https://api.callmebot.com/whatsapp.php' +
      `?phone=${encodeURIComponent(OWNER_WHATSAPP)}` +
      `&text=${encodeURIComponent(text)}` +
      `&apikey=${encodeURIComponent(CALLMEBOT_API_KEY)}`;
    const req = https.get(url, { timeout: 10000 }, (resp) => {
      let body = '';
      resp.on('data', (chunk) => {
        body += chunk;
      });
      resp.on('end', () => {
        resolve({ sent: resp.statusCode >= 200 && resp.statusCode < 300, configured: true });
      });
    });
    req.on('error', () => resolve({ sent: false, configured: true }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ sent: false, configured: true });
    });
  });
}

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || '/').split('?')[0];

  if (reqUrl === '/api/notify-owner' && req.method === 'POST') {
    let raw = '';
    req.on('data', (chunk) => {
      if (raw.length < 16000) raw += chunk;
    });
    req.on('end', async () => {
      try {
        const parsed = JSON.parse(raw || '{}');
        const msg = typeof parsed.message === 'string' ? parsed.message.trim().slice(0, 2000) : '';
        if (!msg) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ sent: false, error: 'Missing message' }));
          return;
        }
        const [ntfyRes, waRes, metaWaRes] = await Promise.all([
          sendNtfyAlert(msg),
          sendCallMeBotWhatsApp(msg),
          sendMetaWhatsApp(msg),
        ]);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            sent: Boolean(ntfyRes.sent || waRes.sent || metaWaRes.sent),
            ntfy: ntfyRes,
            whatsapp: waRes,
            metaWhatsapp: metaWaRes,
          })
        );
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ sent: false, error: 'Invalid JSON' }));
      }
    });
    return;
  }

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
        ext === '.html' || ext === '.apk'
          ? 'no-cache'
          : 'public, max-age=31536000, immutable';
      let body = data;
      if (ext === '.html' && path.basename(filePath) === 'index.html') {
        const html = data.toString('utf8');
        const pwaTags =
          FONT_PRELOAD_HTML +
          '<link rel="preconnect" href="https://fonts.googleapis.com" />' +
          '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />' +
          '<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet" />' +
          '<meta name="description" content="DYNAMO DETAILING — Bespoke doorstep car wash & detailing studio for Hatchback, Sedan & SUV. Book online and get instant WhatsApp confirmation." />' +
          '<meta property="og:type" content="website" />' +
          '<meta property="og:title" content="DYNAMO DETAILING — Bespoke Doorstep Car Studio" />' +
          '<meta property="og:description" content="Signature snow-foam exterior wash, interior detailing, dashboard care, AC vent sanitization, door jambs, carnauba hand wax & satin tyre dressing." />' +
          '<meta property="og:image" content="/icon.png" />' +
          '<meta name="twitter:card" content="summary_large_image" />' +
          '<meta name="twitter:title" content="DYNAMO DETAILING — Doorstep Car Detailing" />' +
          '<meta name="twitter:description" content="Luxury black & gold doorstep car wash booking for Hatchback, Sedan & SUV." />' +
          '<meta name="theme-color" content="#070707" />' +
          '<meta name="apple-mobile-web-app-capable" content="yes" />' +
          '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />' +
          '<meta name="apple-mobile-web-app-title" content="DYNAMO" />' +
          '<link rel="manifest" href="/manifest.json" />' +
          '<link rel="apple-touch-icon" href="/icon.png" />' +
          '<style>html,body,#root{background:radial-gradient(circle at 50% 0%, #1d170b 0%, #070707 52%, #030303 100%);margin:0;padding:0;height:100%;font-family:"Montserrat",system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;}*::-webkit-scrollbar{width:5px;height:5px;}*::-webkit-scrollbar-track{background:#070707;}*::-webkit-scrollbar-thumb{background:rgba(212,175,55,0.32);border-radius:99px;}</style>';
        body = Buffer.from(
          html.includes('rel="manifest"') ? html : html.replace('</head>', `${pwaTags}</head>`),
          'utf8'
        );
      }
      const headers = {
        'Content-Type': contentType,
        'Cache-Control': cacheControl,
      };
      if (ext === '.apk') {
        const downloadName =
          path.basename(filePath) === 'dynamo-admin.apk'
            ? 'DYNAMO-ADMIN.apk'
            : 'DYNAMO-DETAILING.apk';
        headers['Content-Disposition'] = `attachment; filename="${downloadName}"`;
      }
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
