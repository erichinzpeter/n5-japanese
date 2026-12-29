// Gemeinsamer Unterbau der Browser-Werkzeuge: Playwright finden, das Repo lokal ausliefern.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const loadPlaywright = () => {
  try { return require('playwright-core'); } catch { return require('playwright'); }
};
export const { chromium } = loadPlaywright();

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };
export async function startServer() {
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    const path = normalize(decodeURIComponent(pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    try {
      const body = await readFile(join(ROOT, path));
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'text/html' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}
