import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import test from 'node:test';

const exec = promisify(execFile);
const script = fileURLToPath(new URL('./indexnow.mjs', import.meta.url));
const site = 'https://host.example/association';
const sitemap = '<urlset><url><loc>' + site + '/concert.html</loc></url></urlset>';

test('GitHub Pages project URLs keep the sitemap, feed and IndexNow key below the project path', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'indexnow-plan-'));
  t.after(() => rm(dir, { recursive:true, force:true }));
  await writeFile(join(dir, 'sitemap.xml'), sitemap);
  const mock = 'globalThis.fetch=async u=>new Response(' + JSON.stringify(sitemap) +
    ',{status:new URL(u).pathname==="/association/sitemap.xml"?200:404})';
  const plan = join(dir, 'plan.json');
  for (const [base, event] of [[site, 'push'], [site, 'schedule'], [site + '/', 'push']]) {
    await exec(process.execPath, ['--import', 'data:text/javascript,' + encodeURIComponent(mock), script, 'plan', dir, plan], {
      env: { ...process.env, SITE_URL:base, GITHUB_EVENT_NAME:event }
    });
    const result = JSON.parse(await readFile(plan, 'utf8'));
    assert.equal(result.host, 'host.example');
    assert.match(new URL(result.keyLocation).pathname, /^\/association\/[a-f0-9]+\.txt$/);
    assert.deepEqual(result.urls, event==='schedule' ? [] : [site+'/concert.html', site+'/rss.xml']);
  }
});
