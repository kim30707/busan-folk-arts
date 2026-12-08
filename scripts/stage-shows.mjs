// The public Songyudang shows and their pictures, read from the office server's public feed at build time, so every
// listed show gets a static page that search engines and answer engines can read. Only public data is read: the feed
// leaves out accounts, manager addresses and bookings.
const SHOW_ID = /^S[A-F0-9]{12}$/;
const PICTURE_ID = /^P[A-F0-9]{12}$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

export async function stageShows(api, { limit = 60 } = {}) {
  const get = async params => {
    const url = new URL(api);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw Error('HTTP ' + response.status);
    return response.json();
  };
  const list = await get({ view: 'stage' });
  if (list.service !== 'busan-folk-arts' || !list.ok || !Array.isArray(list.shows) || !/^\d{4}-\d{2}-\d{2}$/.test(list.today)) throw Error('Unexpected stage feed');
  const shows = [];
  for (const brief of list.shows.slice(0, limit)) {
    if (!SHOW_ID.test(brief?.id || '')) continue;
    const one = await get({ view: 'stage', id: brief.id });
    if (one.ok && one.show?.id === brief.id) shows.push(one.show);
    // A server not yet updated answers with the list; its entry then stands in for the page.
    else if (one.ok && Array.isArray(one.shows)) shows.push(brief);
  }
  const pictures = {};
  const wanted = new Set(shows.flatMap(show => [show.poster, ...(Array.isArray(show.images) ? show.images : [])]).filter(id => PICTURE_ID.test(id || '')));
  for (const id of wanted) {
    try {
      const found = await get({ view: 'poster', id });
      const p = found.ok && found.poster;
      if (p && p.type === 'image/jpeg' && BASE64.test(p.data) && p.data.startsWith('/9j/')) pictures[id] = { data: p.data, width: Number(p.width) || 0, height: Number(p.height) || 0 };
    } catch (error) { console.warn('Picture ' + id + ' could not be read:', error.message); }
  }
  return { today: list.today, shows, pictures };
}
