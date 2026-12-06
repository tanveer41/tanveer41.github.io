import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/portrait.webp': 'portrait.webp',
  '/portfolio.css': 'portfolio.css',
  '/portfolio.js': 'portfolio.js',
  '/sound.js': 'sound.js',
  '/fluid.js': 'fluid.js',
  '/sound.mp3': 'sound.mp3'
};

const types = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  webp: 'image/webp',
  mp3: 'audio/mpeg'
};

createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const name = files[pathname];
  if (typeof name !== 'string') return res.writeHead(404).end();

  try {
    const body = await readFile(new URL(name, import.meta.url));
    const ext = name.split('.').pop();
    const contentType = types[ext] || 'application/octet-stream';

    if (ext === 'mp3' && req.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
      if (match) {
        const start = match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(Number.parseInt(match[2], 10), body.length - 1) : body.length - 1;
        if (start <= end && start < body.length) {
          const chunk = body.subarray(start, end + 1);
          res.writeHead(206, {
            'Content-Type': contentType,
            'Content-Range': `bytes ${start}-${end}/${body.length}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunk.length,
            'Cache-Control': 'no-cache'
          });
          return res.end(chunk);
        }
      }
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': body.length,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache'
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4180, '127.0.0.1', () => console.log('Portfolio: http://127.0.0.1:4180/'));
