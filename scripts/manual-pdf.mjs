// Prints the office manual (src/manual.mjs) to src/docs/manual.pdf with a local Chrome, in its own throwaway profile.
// Run it after changing the manual: node scripts/manual-pdf.mjs. The build copies the PDF to manual.pdf.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { manualPage } from '../src/manual.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium']
  .find(path => path && existsSync(path));
if (!chrome) throw new Error('Chrome was not found. Set CHROME to its path.');

const work = await mkdtemp(join(tmpdir(), 'folk-manual-'));
try {
  const page = join(work, 'manual.html'), out = join(root, 'src', 'docs', 'manual.pdf');
  await writeFile(page, manualPage());
  await mkdir(dirname(out), { recursive: true });
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${join(work, 'profile')}`,
    '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 120000 });
  console.log(`manual.pdf · ${Math.round((await stat(out)).size / 1024)} KB`);
} finally {
  await rm(work, { recursive: true, force: true });
}
