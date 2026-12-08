// Tell IndexNow search engines (Bing, Naver, Seznam, Yandex and others share one notice) which pages to recrawl.
//   node scripts/indexnow.mjs plan <dist> <list file>   before deploying: list what to announce
//   node scripts/indexnow.mjs send <list file>          after deploying: send the list
// A push or manual run announces every page in the new sitemap plus the feed; the three-hourly run announces only
// pages that are new since the live sitemap (new Songyudang shows), so unchanged pages are not resent.
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const key = 'a903ee91c43c4a79a7c035fff02e0786';
const [mode, ...rest] = process.argv.slice(2);
const urls = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'));

if (mode === 'plan') {
  const [dist, list] = rest;
  const site = new URL(process.env.SITE_URL);
  if (!site.pathname.endsWith('/')) site.pathname += '/';
  const next = urls(await readFile(join(dist, 'sitemap.xml'), 'utf8'));
  let live = [];
  try {
    const response = await fetch(new URL('sitemap.xml', site), { signal: AbortSignal.timeout(20000) });
    if (response.ok) live = urls(await response.text());
  } catch (error) { console.warn('The live sitemap could not be read; announcing every page.', error.message); }
  const everything = process.env.GITHUB_EVENT_NAME !== 'schedule' || !live.length;
  const chosen = everything ? [...next, new URL('rss.xml', site).href] : next.filter(url => !live.includes(url));
  await writeFile(list, JSON.stringify({ host: site.host, keyLocation: new URL(key + '.txt', site).href, urls: chosen }));
  console.log(`IndexNow: ${chosen.length} page(s) to announce${everything ? ' (all pages)' : ' (new pages)'}`);
} else if (mode === 'send') {
  const plan = JSON.parse(await readFile(rest[0], 'utf8'));
  if (!plan.urls.length) { console.log('IndexNow: nothing new to announce'); process.exit(0); }
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: plan.host, key, keyLocation: plan.keyLocation, urlList: plan.urls.slice(0, 10000) }),
    signal: AbortSignal.timeout(30000),
  });
  if (![200,202].includes(response.status)) {
    throw new Error(`IndexNow rejected the notice (HTTP ${response.status}): ${await response.text()}`);
  }
  const status=response.status===202?'received, key validation pending':'submitted successfully';
  console.log(`IndexNow: ${plan.urls.length} URL(s) ${status} (HTTP ${response.status})`);
} else {
  throw new Error('Usage: node scripts/indexnow.mjs plan <dist> <list> | send <list>');
}
