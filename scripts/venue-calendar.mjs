// The association's FullCalendar feed uses an exclusive end for multi-day events.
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
  const ranges = new Map();
  for (const event of events) {
    const start = event.start?.slice(0,10), end = event.end?.slice(0,10) || start;
    if (!validDay(start) || !validDay(end) || end < start) throw Error('Unexpected official event dates');
    // A timed event ending during the day also occupies that last day.
    const timedEnd = event.end?.match(/[T ](\d\d:\d\d)/)?.[1];
    const last = end > start && (!timedEnd || timedEnd === '00:00') ? new Date(Date.parse(end)-86400000).toISOString().slice(0,10) : end;
    if (last < from || start >= until) continue;
    ranges.set(start+'/'+last,[start,last]);
  }
  return {checked:today,from,until,ranges:[...ranges.values()].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]))};
}
