// The association's FullCalendar feed uses an exclusive end for multi-day events.
// Rooms appear as tags the office types into titles: [송], (송유당), [송/대], [송/소1], (대연습실), (놀이마당) and so on,
// or on a 장소 line inside the post.
export const roomNames = { songyudang:['송유당','Songyudang'], large:['대연습실','Large studio'], small1:['소연습실1','Small studio 1'], small2:['소연습실2','Small studio 2'], yard:['야외 놀이마당','Outdoor yard'] };
export function roomsOf(title) {
  const text = String(title || ''), rooms = new Set();
  const tags = [...text.matchAll(/[\[(（]([^\])）]{1,20})[\])）]/g)].map(m => m[1].replace(/\s+/g,''));
  for (const tag of tags) for (const part of tag.split(/[\/,·]/)) {
    if (/^송(유당)?$/.test(part)) rooms.add('songyudang');
    else if (/^대(연습실)?$/.test(part)) rooms.add('large');
    else if (/^소(연습실)?1$/.test(part)) rooms.add('small1');
    else if (/^소(연습실)?2$/.test(part)) rooms.add('small2');
    else if (/^소(연습실)?$/.test(part)) { rooms.add('small1'); rooms.add('small2'); }
  }
  if (/송유당/.test(text)) rooms.add('songyudang');
  if (/대연습실/.test(text)) rooms.add('large');
  if (/소연습실\s*1/.test(text)) rooms.add('small1');
  if (/소연습실\s*2/.test(text)) rooms.add('small2');
  if (/소연습실(?!\s*[12])/.test(text)) { rooms.add('small1'); rooms.add('small2'); }
  if (/놀이마당|야외마당/.test(text)) rooms.add('yard');
  return Object.keys(roomNames).filter(key => rooms.has(key));
}

// What the office writes inside a schedule post, one labelled line each: 일시(시각), 장소, 관람연령, 관람료, 예매, 문의.
// The first picture in the post becomes the poster. Anything else in the post is left alone.
const postLabels = [
  ['time', /^(?:공연\s*)?(?:일시|시각|시간)$/],
  ['place', /^(?:공연\s*|대관\s*)?장소$/],
  ['age', /^관람\s*(?:연령|등급|대상)$/],
  ['fee', /^(?:관람료|입장료|티켓)$/],
  ['link', /^(?:예매|예약|신청)\s*(?:처|방법|링크|주소)?$/],
  ['contact', /^(?:공연\s*)?문의\s*처?$/],
];
const entityNames = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·' };
const decode = text => text.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (all, name) => name[0] === '#'
  ? String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)))
  : entityNames[name.toLowerCase()] ?? all);
const tidy = (text, max) => String(text).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// "오후 7시 30분~8시 30분", "15:00", "오전 11시~1시" → "19:30~20:30", "15:00", "11:00~13:00".
export function clockOf(text) {
  const found = [];
  let half = '';
  for (const m of String(text).matchAll(/(오전|오후|낮|저녁|밤|am|pm)?\s*(\d{1,2})\s*(?:시\s*(?:(\d{1,2})\s*분|(반))?|:\s*(\d{2}))/gi)) {
    if (m[1]) half = /오전|am/i.test(m[1]) ? 'am' : 'pm';
    let hour = Number(m[2]);
    const minute = m[4] ? 30 : Number(m[3] ?? m[5] ?? 0);
    if (hour > 24 || minute > 59) continue;
    if (half === 'pm' && hour < 12) hour += 12;
    if (half === 'am' && hour === 12) hour = 0;
    const previous = found.at(-1);
    if (previous != null && hour < 12 && hour * 60 + minute <= previous) hour += 12;
    if (hour > 23) continue;
    found.push(hour * 60 + minute);
    if (found.length === 2) break;
  }
  return found.map(n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')).join('~');
}
export function postDetails(html) {
  const page = String(html || '');
  const from = page.indexOf('id="bo_v_atc"');
  if (from < 0) return {};
  const cut = [page.indexOf('본문 내용 끝', from), page.indexOf('</section>', from)].filter(n => n > 0);
  const body = page.slice(from, cut.length ? Math.min(...cut) : from + 60000);
  const out = {}, rooms = new Set();
  const picture = body.match(/<img\b[^>]*\bsrc="https?:(\/\/www\.busanminsok\.or\.kr\/data\/(?:file|editor)\/[\w\-./%]+\.(?:jpe?g|png|webp|gif))"/i);
  if (picture) out.image = 'https:' + picture[1];
  const lines = decode(body.replace(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (all, href, text) => text + ' ' + href + ' ')
    .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h\d)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')).split('\n').map(line => tidy(line, 400)).filter(Boolean);
  lines.forEach((line, at) => {
    const m = line.match(/^[\s■□▶▷○●◆◇•·※*\-]*\[?\s*([가-힣]+(?:\s[가-힣]+)?)\s*\]?\s*(?:[:：]\s*|(?=[\[(（]))(.*)$/);
    const key = m && postLabels.find(([, pattern]) => pattern.test(m[1]))?.[0];
    if (!key) return;
    const value = m[2];
    if (key === 'time') {
      // The office often puts the hours on the line under the date.
      const next = lines[at + 1] || '';
      const time = clockOf(value) || (/[:：]/.test(next.slice(0, 12)) && !/^\d/.test(next) ? '' : clockOf(next));
      if (time && !out.time) out.time = time;
    } else if (key === 'place') {
      const named = roomsOf(value);
      if (named.length) named.forEach(room => rooms.add(room));
      else if (!out.place && tidy(value, 60)) out.place = tidy(value, 60);
    } else if (key === 'link') {
      const link = value.match(/https:\/\/[^\s"'<>()]{4,300}/)?.[0];
      if (link && !out.link) out.link = link;
    } else if (key === 'contact') {
      const phone = value.match(/0\d{1,2}[-.\s)]{0,2}\d{3,4}[-.\s]?\d{4}/)?.[0];
      if (phone && !out.contact) out.contact = phone.replace(/[.\s)]+/g, '-').replace(/-+/g, '-');
    } else if (!out[key] && tidy(value, 60)) out[key] = tidy(value, 60);
  });
  if (rooms.size) { out.rooms = Object.keys(roomNames).filter(room => rooms.has(room)); delete out.place; }
  return out;
}
const postUrl = /^https:\/\/www\.busanminsok\.or\.kr\/bbs\/board\.php\?bo_table=schedule&wr_id=\d{1,9}$/;
const headers = { 'User-Agent': 'busan-folk-arts-site-sync' };
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;
function validDay(value) {
  return typeof value === 'string' && dayPattern.test(value) && !isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}
export async function venueCalendar() {
  const now = new Date(), today = new Date(now.valueOf()+9*3600000).toISOString().slice(0,10);
  const from = today.slice(0,7)+'-01', year = Number(from.slice(0,4));
  const until = (year+2)+from.slice(4);
  const url = new URL('https://www.busanminsok.or.kr/plugin/wz.schedule.board/get-events.php');
  url.search = new URLSearchParams({bo_table:'schedule',sca:'',start:(year-1)+from.slice(4),end:until});
  const response = await fetch(url,{headers,signal:AbortSignal.timeout(20000)});
  if (!response.ok) throw Error('Official venue schedule HTTP '+response.status);
  const events = await response.json();
  if (!Array.isArray(events)) throw Error('Unexpected venue schedule');
  const ranges = new Map(), items = [];
  for (const event of events) {
    const start = event.start?.slice(0,10), end = event.end?.slice(0,10) || start;
    if (!validDay(start) || !validDay(end) || end < start) throw Error('Unexpected official event dates');
    // A timed event ending during the day also occupies that last day.
    const timedEnd = event.end?.match(/[T ](\d\d:\d\d)/)?.[1];
    const last = end > start && (!timedEnd || timedEnd === '00:00') ? new Date(Date.parse(end)-86400000).toISOString().slice(0,10) : end;
    const time = event.start?.match(/[T ](\d\d:\d\d)/)?.[1];
    const title = String(event.title || '').replace(/\s+/g,' ').trim().slice(0,120);
    // The rental and performance calendars show the last year and the months ahead, with each booking's title and rooms.
    if (title && last >= (year-1)+from.slice(4) && start < until) items.push({start, last, title, rooms:roomsOf(title), ...(time && time !== '00:00' ? {time} : {}), post:String(event.url || '').replace(/&amp;/g,'&')});
    if (last < from || start >= until) continue;
    ranges.set(start+'/'+last,[start,last]);
  }
  items.sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title,'ko'));
  // Coming items also read their own post for the hours, rooms, age, fee, booking link, contact and picture.
  // A post that cannot be read keeps what the title and the feed gave.
  let read = 0;
  for (const item of items) {
    const post = item.post;
    delete item.post;
    if (item.last < today || !postUrl.test(post) || read >= 60) continue;
    read++;
    try {
      const page = await fetch(post,{headers,signal:AbortSignal.timeout(20000)});
      if (!page.ok) throw Error('HTTP '+page.status);
      const found = postDetails(await page.text());
      if (found.rooms) item.rooms = Object.keys(roomNames).filter(room => item.rooms.includes(room) || found.rooms.includes(room));
      if (found.time && !item.time) item.time = found.time;
      for (const key of ['place','age','fee','link','contact','image']) if (found[key]) item[key] = found[key];
    } catch (error) { console.warn('Schedule post could not be read:',post.slice(-12),error.message); }
  }
  return {checked:today,from,until,ranges:[...ranges.values()].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1])),events:items};
}
