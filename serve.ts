// A tiny static server for play-testing the game locally:
// `node serve.ts [port]` then open http://localhost:8080/.
// It serves only files under game/ and nothing else.

import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameDir = resolve(join(fileURLToPath(import.meta.url), '..', 'game'));
const port = Number(process.argv[2] ?? '8080');

const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const rel = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  const file = resolve(join(gameDir, normalize(rel)));
  if (!file.startsWith(gameDir + '/') && file !== gameDir) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  const stream = createReadStream(file);
  stream.on('open', () => {
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    stream.pipe(res);
  });
  stream.on('error', () => {
    res.writeHead(404);
    res.end('not found');
  });
});

server.listen(port, () => {
  console.log(`Bloomguard at http://localhost:${port}/`);
});
