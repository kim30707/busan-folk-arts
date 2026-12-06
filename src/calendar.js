'use strict';
(() => {
  const form = document.getElementById('inquiry-form');
  if (!form) return;
  const get = id => document.getElementById('cal-'+id);
  const ko = document.documentElement.lang === 'ko';
  const t = (a,b) => ko ? a : b;
  const locale = ko ? 'ko-KR' : 'en-GB';
  const dateFormat = new Intl.DateTimeFormat(locale,{timeZone:'UTC',year:'numeric',month:'long',day:'numeric',weekday:'long'});
  const monthFormat = new Intl.DateTimeFormat(locale,{timeZone:'UTC',year:'numeric',month:'long'});
  const field = form.elements.date, grid = get('days'), note = get('info');
  const endpoint = new URL(document.querySelector('meta[name="association-api"]').content);
  endpoint.searchParams.set('view','availability');
  const dayMs = 86400000;
  const iso = d => d.toISOString().slice(0,10);
  const asDate = day => new Date(day+'T00:00:00Z');
  const validDay = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(asDate(d).valueOf()) && iso(asDate(d)) === d;
  const koreanToday = () => iso(new Date(Date.now()+9*3600000));
  let venue;
  try {
    const data = JSON.parse(document.getElementById('venue-dates').textContent);
    if (validDay(data.checked) && validDay(data.from) && validDay(data.until) && data.from < data.until &&
      Array.isArray(data.ranges) && data.ranges.every(r => Array.isArray(r) && r.length === 2 && validDay(r[0]) && validDay(r[1]) && r[0] <= r[1])) venue=data;
  } catch {}
  let today=koreanToday(), month=today.slice(0,7), days={}, ready=false, loading=false, conflict='', soon='';
  const requested = new URLSearchParams(location.search).get('date');
  if (validDay(requested)) { field.value=requested; if(requested >= today) month=requested.slice(0,7); }
  const label = {
    open:t('문의 가능','Available'), partial:t('시간 협의','Check time'), closed:t('마감','Closed'),
    past:t('지난 날짜','Past'), check:t('예술관 확인 필요','Check venue'), unknown:t('일정 확인 전','Unverified')
  };
  const short = {
    open:t('가능','Open'), partial:t('협의','Check'), closed:t('마감','Closed'),
    past:'', check:t('확인','Verify'), unknown:'…'
  };
  function venueFresh() {
    return venue && venue.checked <= today && asDate(today)-asDate(venue.checked) <= 2*dayMs;
  }
  function status(day) {
    if (day < today) return 'past';
    if (!ready) return 'unknown';
    if (days[day] === 'closed' || day === conflict) return 'closed';
    if (days[day] === 'partial' || venue?.ranges.some(([first,last]) => first <= day && day <= last)) return 'partial';
    return venueFresh() && day >= venue.from && day < venue.until ? 'open' : 'check';
  }
  function available(day) { return ['open','partial','check'].includes(status(day)); }
  function closestOpen() {
    if (!ready || !venueFresh()) return '';
    for (let day=today; day < venue.until; day=iso(new Date(+asDate(day)+dayMs))) if (status(day)==='open') return day;
    return '';
  }
  function selection() {
    const day=field.value, s=day && status(day);
    get('selected').textContent=day ? dateFormat.format(asDate(day))+' · '+label[s] : t('날짜 미정','Undecided');
    get('clear').disabled=!day;
  }
  function draw(focusDay='') {
    const active=document.activeElement?.dataset.day;
    const start=asDate(month+'-01'), offset=start.getUTCDay();
    const end=new Date(+start); end.setUTCMonth(end.getUTCMonth()+1,0);
    get('month').textContent=monthFormat.format(start);
    get('prev').disabled=month <= today.slice(0,7);
    get('next').disabled=month === '9999-12';
    const fragment=document.createDocumentFragment();
    for (let i=0;i<offset;i++) fragment.append(document.createElement('span'));
    for (let n=1;n<=end.getUTCDate();n++) {
      const day=month+'-'+String(n).padStart(2,'0'), s=status(day);
      const b=document.createElement('button'), number=document.createElement('span'), caption=document.createElement('small');
      b.type='button'; b.dataset.day=day; b.dataset.state=s;
      b.disabled=!available(day); b.setAttribute('aria-pressed',String(field.value===day));
      if (day===today) b.setAttribute('aria-current','date');
      b.setAttribute('aria-label',dateFormat.format(asDate(day))+', '+label[s]+(day===today?t(', 오늘',', today'):''));
      number.textContent=n;
      caption.textContent=short[s]; b.append(number,caption); fragment.append(b);
    }
    grid.replaceChildren(fragment); selection();
    const target=focusDay || active;
    if(target) grid.querySelector('[data-day="'+target+'"]:not(:disabled)')?.focus({preventScroll:true});
    get('soon').disabled=!soon;
  }
  function select(day,focus=false) {
    if(day && !available(day)) return;
    field.value=day; if(day) month=day.slice(0,7);
    draw(focus?day:''); field.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function moveMonth(by) {
    const d=asDate(month+'-01'); d.setUTCMonth(d.getUTCMonth()+by);
    month=iso(d).slice(0,7); draw();
  }
  function explain() {
    if (!ready) return t('일정을 불러오지 못했습니다. 다시 확인하거나 날짜 미정으로 문의해 주세요.','The schedule could not be loaded. Refresh it or send an enquiry without a date.');
    if (field.value && !available(field.value)) return t('선택한 날짜에 문의할 수 없습니다. 다른 날짜를 선택하거나 날짜를 미정으로 변경해 주세요.','Your selected date is unavailable. Choose another date or leave it open.');
    if (field.value && status(field.value)==='partial') {
      if (venue?.ranges.some(([first,last])=>first<=field.value && field.value<=last)) return t('선택일에 예술관 행사 또는 대관 일정이 있습니다. 사용할 장소와 시간은 사무국과 협의해 주세요.','The venue has an event or hire on your chosen day. Please agree on a time and location with the office.');
      return t('사무국이 시간 협의일로 등록한 날짜입니다. 희망 시간을 문의 내용에 적어주세요.','The office has marked this date for coordination. Include your preferred time in your enquiry.');
    }
    if (!venueFresh() || month+'-01' >= venue.until) return t('사무국 일정을 반영했습니다. ‘확인’으로 표시된 날은 예술관 일정의 추가 확인이 필요합니다.','Office availability is current. Dates marked Verify still need a venue check.');
    return t('사무국 등록 일정과 예술관 행사표를 함께 표시합니다. 예술관 행사표 확인일 ','Office availability is combined with the venue calendar, checked ')+venue.checked+'.';
  }
  async function refresh() {
    if (loading) return;
    loading=true; get('refresh').disabled=true;
    note.textContent=t('협회 일정을 확인하고 있습니다…','Checking the association schedule…');
    try {
      const response=await fetch(endpoint,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
      if(!response.ok) throw Error();
      const data=await response.json(), cal=data.calendar;
      if(!data.ok || data.service!=='busan-folk-arts' || !cal || !validDay(cal.today) ||
        !cal.days || typeof cal.days!=='object' || Array.isArray(cal.days) ||
        !Object.entries(cal.days).every(([day,s])=>validDay(day) && ['partial','closed'].includes(s))) throw Error();
      today=cal.today; days=cal.days; ready=true; conflict='';
    } catch { ready=false; today=koreanToday(); }
    loading=false; get('refresh').disabled=false;
    if(month < today.slice(0,7)) month=today.slice(0,7);
    soon=closestOpen(); draw(); note.textContent=explain();
  }
  grid.addEventListener('click',e=>{const day=e.target.closest('button')?.dataset.day; if(day){select(day,true);note.textContent=explain();}});
  get('prev').onclick=()=>{moveMonth(-1); if(!loading)note.textContent=explain();};
  get('next').onclick=()=>{moveMonth(1); if(!loading)note.textContent=explain();};
  get('clear').onclick=()=>{select(''); if(!loading)note.textContent=explain();};
  get('soon').onclick=()=>{if(soon){select(soon,true);note.textContent=explain();}};
  get('refresh').onclick=refresh;
  form.addEventListener('reset',()=>{field.value=''; conflict=''; month=today.slice(0,7); draw(); if(!loading)note.textContent=explain();});
  form.addEventListener('submit',e=>{
    if(!field.value || available(field.value)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    note.textContent=explain(); get('clear').focus();
  });
  form.addEventListener('calendar-recheck',e=>{
    if(e.detail==='DATE_CLOSED') conflict=field.value;
    if(e.detail==='DATE_PAST') today=koreanToday();
    if(e.detail==='CALENDAR_UNAVAILABLE') ready=false;
    soon=closestOpen(); draw(); refresh();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
  window.setInterval(()=>{if(!document.hidden)refresh();},180000);
  draw(); refresh();
})();
