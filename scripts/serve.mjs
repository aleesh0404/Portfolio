import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8'
};
const root = new URL('../dist/', import.meta.url);
const files = new Set((await readdir(root, {recursive: true})).map(f => f.replaceAll('\\', '/')));
const port = Number(process.env.PORT || 4173);

// Match the case-sensitive project path on Pages, including on Windows.
createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path === '/' || path === '/Portfolio') {
    res.writeHead(302, {Location: '/Portfolio/'}).end();
    return;
  }
  const file = path.slice('/Portfolio/'.length) || 'index.html';
  const type = types[extname(file)];
  if (path.startsWith('/Portfolio/') && files.has(file) && type) {
    try {
      const body = await readFile(new URL(file, root));
      res.writeHead(200, {'Content-Type': type}).end(body);
      return;
    } catch { /* A file may have changed during a build. */ }
  }
  res.writeHead(404).end('Not found');
}).listen(port, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:' + port + '/Portfolio/'));
