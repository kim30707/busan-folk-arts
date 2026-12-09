import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { access, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const build = fileURLToPath(new URL('../build.mjs', import.meta.url));

test('XML and text sitemaps list the same public pages and shows and are removed in preview', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'folk-sitemaps-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const output = join(dir, 'site');
  const snapshot = join(dir, 'shows.json');
  const show = { id: 'SABCDEF012345', title: '검수 공연', group: '검수 단체', date: '2026-12-20',
    time: '15:00', place: '송유당', sessions: [], about: '' };
  await writeFile(snapshot, JSON.stringify({ today: '2026-12-10', shows: [show], pictures: {} }));
  const base = 'https://example.org/association/';
  const env = { ...process.env, SITE_URL: base, STAGE_SNAPSHOT: snapshot, SYNC_FEES: '0', SYNC_VENUE: '0', SYNC_BOARD: '0' };
  await run(process.execPath, [build, '--out', output], { env });
  const xml = await readFile(join(output, 'sitemap.xml'), 'utf8');
  const text = await readFile(join(output, 'sitemap.txt'), 'utf8');
  const urls = text.trimEnd().split('\n');
  assert.deepEqual(urls, [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]));
  assert.equal(new Set(urls).size, urls.length);
  for (const path of ['', 'en/', 'yaryu.html', 'en/gomu.html', 'show-' + show.id + '.html']) {
    assert.ok(urls.includes(base + path), path);
  }
  assert.ok(urls.every(url => url.startsWith(base) && !/\s/.test(url)));
  assert.ok(!urls.includes(base + 'admin.html'));
  await run(process.execPath, [build, '--out', output], { env: { ...env, SITE_URL: '' } });
  for (const file of ['sitemap.xml', 'sitemap.txt']) {
    await assert.rejects(access(join(output, file)), { code: 'ENOENT' });
  }
});
