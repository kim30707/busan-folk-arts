// New posts on the association's own website (busanminsok.or.kr), read at build time.
// The boards publish no feed, so each list page gives the newest post numbers and each post page its title and date.
const site = 'https://www.busanminsok.or.kr/';
// The office asked for performance and class posts only (10 December 2026); general notices stay on its own website.
export const officialBoards = ['performance', 'education'];
const perBoard = 6;
const headers = { 'User-Agent': 'busan-folk-arts-site-sync' };

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·' };
const plain = (html) => html.replace(/<[^>]+>/g, ' ')
  .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (all, name) => name[0] === '#'
    ? String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)))
    : entities[name.toLowerCase()] ?? all)
  .replace(/\s+/g, ' ').trim();

async function read(url) {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw Error('Official board HTTP ' + response.status);
  return response.text();
}

export async function officialBoard() {
  const items = [];
  for (const board of officialBoards) {
    const list = await read(`${site}bbs/board.php?bo_table=${board}`);
    const ids = [...new Set([...list.matchAll(new RegExp(`bo_table=${board}&(?:amp;)?wr_id=(\\d+)`, 'g'))].map(m => m[1]))].slice(0, perBoard);
    if (!ids.length) throw Error('No posts found on the official ' + board + ' board');
    for (const id of ids) {
      const url = `${site}bbs/board.php?bo_table=${board}&wr_id=${id}`;
      const page = await read(url);
      // The page title reads "post title > board name | association name".
      const title = plain(page.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '').replace(/\s+>\s+[^>|]+\|[^|]*$/, '').trim();
      const when = page.match(/\b(\d\d)-(\d\d)-(\d\d) \d\d:\d\d\b/);
      const date = when ? `20${when[1]}-${when[2]}-${when[3]}` : '';
      if (!title || title.length > 200 || !/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(Date.parse(date))) throw Error(`Unexpected official post ${board} ${id}`);
      items.push({ board, id: Number(id), title, date, url });
    }
  }
  items.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  return { checked: new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10), items };
}
