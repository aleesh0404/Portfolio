import { copyFile, cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const site = join(root, 'dist');
const files = ['index.html', 'styles.css', 'script.js', 'terminal.js', 'Alish-Basnet-CV.pdf'];

await rm(site, {recursive: true, force: true});
await mkdir(site);
for (const file of files) await copyFile(join(root, file), join(site, file));
await cp(join(root, 'assets'), join(site, 'assets'), {recursive: true});
console.log('Prepared static site in dist/');
