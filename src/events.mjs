// The performance calendar (공연·행사 일정) and the rental calendar (대관 캘린더), from the same official schedule.
// The office types rooms into titles on its own website and details into each post; scripts/venue-calendar.mjs reads them. The office's own posts
// (with a calendar category) and Songyudang ticketed shows join in the browser (src/events.js).
import { createHash } from 'node:crypto';
import { roomNames } from '../scripts/venue-calendar.mjs';
import { escape } from './layout.mjs';

// Colours checked with the dataviz palette validator (light surface): each also carries its name in the legend and card.
export const eventKinds = {
  stage: [['송유당 공연', 'Songyudang shows'], '#c0261d'],
  office: [['협회 일정', 'Association'], '#2f5fbf'],
  heritage: [['보존회 기획공연', 'Heritage productions'], '#0f8a6e'],
  outside: [['외부 행사', 'Outside events'], '#b26b00'],
};
export const roomColours = { songyudang: '#c0261d', large: '#2f5fbf', small1: '#0f8a6e', small2: '#8a4fc0', yard: '#b26b00' };
export const officeContact = '051-555-0092';

const performanceWords = /대관|공연|연주회|발표회|추모|무용단|예술단|춤|소리|풍물|국악|콘서트|음악회|연희|한마당/;
const heritageWords = /기획공연|공개행사|공개공연|한마당|Play\s*동래|들놀음|동래야류|동래학춤|동래지신밟기|동래고무|동래한량춤/i;
const officeWords = /총회|이수심사|전수교육|문화대학|이사회|민속예술축제|경연대회/;

// Which calendar group an official schedule item belongs to; null keeps it off the performance calendar.
export function classify(item) {
  const t = item.title, stageRooms = item.rooms.filter(r => r === 'songyudang' || r === 'yard');
  if (/재정비|휴관|점검/.test(t)) return null;
  // Practice-room bookings are rehearsals, not performances.
  if (item.rooms.length && !stageRooms.length) return null;
  if (officeWords.test(t)) return 'office';
  if (heritageWords.test(t)) return 'heritage';
  if (stageRooms.length || performanceWords.test(t)) return 'stage';
  return null;
}
const placeOf = (rooms, v) => rooms.filter(r => r === 'songyudang' || r === 'yard').map(r => v(roomNames[r])).join(' · ') || v(['부산민속예술관', 'Busan Folk Arts Center']);
const idOf = item => 'o' + createHash('sha256').update(item.start + item.title).digest('hex').slice(0, 10);

// The office's room tags ([송], [송/소1], (송유당)) become the place line; the title keeps the event's own name.
const cleanTitle = title => String(title).replace(/^\s*[[(](?:송|대|소|놀이)[^\])]{0,10}[\])]\s*/, '').replace(/\s*\((송유당|대연습실|소연습실\d?|놀이마당)\)\s*$/, '').trim() || String(title);
export function officialEvents(c, venueDates) {
  return (venueDates.events || []).map(item => ({ item, kind: classify(item) })).filter(x => x.kind).map(({ item, kind }) => ({
    id: idOf(item), kinds: [kind], title: cleanTitle(item.title), start: item.start, last: item.last, time: item.time || '',
    place: item.place || placeOf(item.rooms, c.v), contact: item.contact || officeContact, source: 'official',
    ...(item.age ? { age: item.age } : {}), ...(item.fee ? { fee: item.fee } : {}), ...(item.link ? { link: item.link } : {}), ...(item.image ? { image: item.image } : {}),
  }));
}
export function roomBookings(c, venueDates) {
  return (venueDates.events || []).map(item => {
    const closed = /재정비|휴관|점검/.test(item.title);
    return { id: idOf(item), kinds: closed ? Object.keys(roomNames) : item.rooms.length ? item.rooms : ['unknown'], title: cleanTitle(item.title), start: item.start, last: item.last, time: item.time || '', closed };
  });
}

const json = value => JSON.stringify(value).replace(/</g, '\\u003c');
const today = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const dayText = (c, day) => {
  const d = new Date(day + 'T00:00:00Z'), w = c.t('일월화수목금토', 'SunMonTueWedThuFriSat');
  return c.lang === 'ko' ? `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일(${w[d.getUTCDay()]})`
    : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
const legend = (c, kinds) => Object.entries(kinds).map(([key, [label, colour]]) => `<span class="cal-key" style="--k:${colour}"><i aria-hidden="true"></i>${escape(c.v(label))}</span>`).join('');

// The calendar shell: the month grid and the card are drawn by src/events.js; the list below works without it.
function shell(c, mode, kinds, items, filters, list) {
  const { t } = c;
  const data = { mode, today: today(), kinds: Object.fromEntries(Object.entries(kinds).map(([k, [label, colour]]) => [k, { label: c.v(label), colour }])), items };
  return `<div class="cal-board" data-calendar="${mode}">
    <script type="application/json" data-calendar-data>${json(data)}</script>
    <div class="cal-top"><div class="cal-month" hidden><button type="button" data-cal-step="-1" aria-label="${t('이전 달', 'Previous month')}">‹</button><h3 data-cal-title aria-live="polite"></h3><button type="button" data-cal-step="1" aria-label="${t('다음 달', 'Next month')}">›</button><button type="button" class="cal-today" data-cal-today>${t('오늘', 'Today')}</button></div>
      <div class="cal-filters" role="group" aria-label="${t('보기 선택', 'Show')}">${filters}</div></div>
    <div class="cal-layout"><div class="cal-grid" data-cal-grid hidden></div>
      <aside class="cal-card" data-cal-card hidden tabindex="-1" aria-live="polite"></aside></div>
    <div class="cal-list" data-cal-list>${list}</div></div>`;
}
function chips(c, kinds, allLabel) {
  return `<button type="button" class="cal-chip" data-cal-filter="" aria-pressed="true">${escape(allLabel)}</button>` +
    Object.entries(kinds).map(([key, [label, colour]]) => `<button type="button" class="cal-chip" data-cal-filter="${key}" aria-pressed="false" style="--k:${colour}"><i aria-hidden="true"></i>${escape(c.v(label))}</button>`).join('');
}

// The performance calendar page and, compact, the home page's "공연·행사 일정" box (the next few items only).
export function eventsBlock(c, venueDates, compact = false) {
  const { t } = c, items = officialEvents(c, venueDates), now = today();
  const upcoming = items.filter(x => x.last >= now).slice(0, compact ? 4 : 12);
  const row = x => `<li style="--k:${eventKinds[x.kinds[0]][1]}"><span class="cal-list-date">${escape(dayText(c, x.start))}${x.last !== x.start ? ' ~' : ''}</span><span class="cal-list-kind">${escape(c.v(eventKinds[x.kinds[0]][0]))}</span><strong>${escape(x.title)}</strong><small>${escape(x.place)}</small></li>`;
  const list = `<h3 class="cal-list-title">${t('다가오는 공연·행사', 'Coming up')}</h3>${upcoming.length ? `<ol data-cal-static>${upcoming.map(row).join('')}</ol>` : `<p class="small">${t('예정된 일정이 없습니다.', 'Nothing is scheduled yet.')}</p>`}`;
  if (compact) return `<div class="cal-compact" data-calendar="compact"><script type="application/json" data-calendar-data>${json({ mode: 'compact', today: now, kinds: Object.fromEntries(Object.entries(eventKinds).map(([k, [label, colour]]) => [k, { label: c.v(label), colour }])), items })}</script>${list}</div>`;
  return `<section class="wrap section-pad cal-page" id="calendar"><div class="cal-intro"><h2>${t('공연·행사 달력', 'Performance calendar')}</h2>
    <p>${t('송유당 대관 공연과 협회 일정, 보존회 기획공연, 협회가 초청받은 외부 행사를 한 달력에 모았습니다. 일정을 누르면 오른쪽에 공연 정보가 열립니다.', 'Songyudang shows, association dates, the heritage companies’ own productions and outside invitations in one calendar. Select an item to see its details.')}</p>
    <p class="cal-legend">${legend(c, eventKinds)}</p></div>
    ${shell(c, 'events', eventKinds, items, chips(c, eventKinds, t('전체 일정', 'Everything')), list)}
    <p class="small cal-source">${t('부산민속예술보존협회 공식 일정과 송유당 예매 공연, 사무국 공지를 바탕으로 합니다. 일정은 바뀔 수 있으니 방문 전 사무국에 확인해 주세요.', 'Based on the association’s official schedule, Songyudang ticketed shows and office notices. Dates can change; check with the office before you visit.')} · <a href="tel:+82515550092">${officeContact}</a></p></section>`;
}

// The rental calendar: every booking on the official schedule by room, with a filter to show Songyudang only.
export function roomCalendar(c, venueDates) {
  const { t } = c, rooms = Object.fromEntries(Object.entries(roomNames).map(([k, name]) => [k, [name, roomColours[k]]]));
  rooms.unknown = [['장소 미표기', 'Room not given'], '#6b7280'];
  const items = roomBookings(c, venueDates), now = today();
  const upcoming = items.filter(x => x.last >= now).slice(0, 10);
  const label = x => x.kinds.map(k => c.v(rooms[k][0])).join(' · ');
  const list = `<h3 class="cal-list-title">${t('다가오는 대관 일정', 'Coming bookings')}</h3>${upcoming.length ? `<ol data-cal-static>${upcoming.map(x => `<li style="--k:${rooms[x.kinds[0]][1]}"><span class="cal-list-date">${escape(dayText(c, x.start))}${x.last !== x.start ? ' ~' : ''}</span><span class="cal-list-kind">${escape(label(x))}</span><strong>${escape(x.title)}</strong></li>`).join('')}</ol>` : `<p class="small">${t('예정된 대관이 없습니다.', 'No bookings yet.')}</p>`}`;
  return shell(c, 'rooms', rooms, items, chips(c, rooms, t('전체 공간', 'All rooms')), list) +
    `<p class="small cal-source">${t('협회 공식 일정의 공간 표기([송]·[대]·[소1]·[소2]·놀이마당)를 읽어 공간별로 표시합니다. 공간이 적히지 않은 일정은 회색으로 보입니다. 확인한 날', 'Rooms are read from the tags in the association’s official schedule; bookings without a room tag appear in grey. Checked')} ${escape(venueDates.checked)}</p>`;
}
