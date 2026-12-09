// The association's FullCalendar feed uses an exclusive end for multi-day events.
// Rooms appear only as tags the office types into titles: [송], (송유당), [송/대], [송/소1], (대연습실), (놀이마당) and so on.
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
  const response = await fetch(url,{signal:AbortSignal.timeout(20000)});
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
    if (title && last >= (year-1)+from.slice(4) && start < until) items.push({start, last, title, rooms:roomsOf(title), ...(time && time !== '00:00' ? {time} : {})});
    if (last < from || start >= until) continue;
    ranges.set(start+'/'+last,[start,last]);
  }
  items.sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title,'ko'));
  return {checked:today,from,until,ranges:[...ranges.values()].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1])),events:items};
}
