'use strict';
(() => {
  const api = document.querySelector('meta[name="association-api"]').content;
  const ko = document.documentElement.lang === 'ko';
  const t = (a,b) => ko ? a : b;
  const form = document.getElementById('inquiry-form');
  const fields = form?.elements;
  const elements = [...document.querySelectorAll('[data-price-key]')];
  const feeds = [...document.querySelectorAll('[data-live-posts]')];
  const statuses = [...document.querySelectorAll('[data-feed-status]')];
  const prices = new Map();
  // Posters are kept by the office server as base64 JPEG; each is fetched once per page, when it is first shown.
  const posterCache = new Map();
  window.associationPoster = id => {
    if(!/^P[A-F0-9]{12}$/.test(id||'')) return Promise.resolve('');
    if(!posterCache.has(id)) posterCache.set(id,(async()=>{
      const url=new URL(api);url.searchParams.set('view','poster');url.searchParams.set('id',id);
      const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
      const data=await response.json();
      if(!data.ok||data.poster?.type!=='image/jpeg'||!/^[A-Za-z0-9+/]+={0,2}$/.test(data.poster.data)) throw Error();
      return 'data:image/jpeg;base64,'+data.poster.data;
    })().catch(()=>{posterCache.delete(id);return '';}));
    return posterCache.get(id);
  };
  function money(value,applicable=true) {
    if (value == null || value === '') return applicable?t('사무국 확인','Contact office'):t('해당 없음','Not applicable');
    if (!/^\d+$/.test(String(value))) return t('사무국 확인','Contact office');
    return Number(value)===0?t('무료','Free'):t(Number(value).toLocaleString('ko-KR')+'원','₩'+Number(value).toLocaleString('en-US'));
  }
  const won=n=>t(n.toLocaleString('ko-KR')+'원','₩'+n.toLocaleString('en-US'));
  // A published fee for the estimate: a number, null when it does not apply, or 'ask' when the office must confirm.
  function figure(option,field) {
    const source=option.dataset[field];
    const live=prices.get(option.value), value=live && live[field]!=null ? live[field] : source;
    if (source==='' && (value==='' || value==null)) return null;
    return /^\d+$/.test(String(value)) ? Number(value) : 'ask';
  }
  function capacityOf(option) {
    const live=prices.get(option.value)?.note || '';
    const m=live.match(/정원 (\d+)명/) || live.match(/(\d+)명까지/);
    return Number(m ? m[1] : option.dataset.cap) || 0;
  }
  let lastQuote='';
  function showSelectedFee() {
    const box=document.getElementById('quote');
    if (!form || !box) return;
    const list=box.querySelector('[data-quote-lines]'), totalEl=box.querySelector('[data-quote-total]'), label=box.querySelector('[data-quote-label]');
    const people=Number(((fields.attendees.value||'').match(/\d+/)||[])[0])||0;
    const offers=[...fields.offer.options];
    const keys=[...new Set([fields.offer.value,...(form.quoteItems||[])].filter(Boolean))];
    const lines=[]; let total=0, open=false, extra=false;
    const line=(title,detail,value,kind='')=>lines.push({title,detail,value,kind});
    const day=fields.date?.value ? document.getElementById('cal-selected')?.textContent.trim() : '';
    line(t('희망일','Preferred date'),'',day||t('날짜 미정','Not decided'));
    for (const key of keys) {
      const option=offers.find(o=>o.value===key); if(!option) continue;
      const name=option.textContent.trim(), group=figure(option,'invitation'), each=figure(option,'admission'), cap=capacityOf(option);
      if (typeof group==='number') {
        const times=people && cap && people>cap ? Math.ceil(people/cap) : 1;
        let detail=times>1 ? t('정원 '+cap+'명 기준 '+times+'회 · 1회 ','Up to '+cap+' a session · '+times+' sessions of ')+won(group) : t('단체·초청 1회','One engagement');
        if (typeof each==='number' && each>0) detail+=' · '+t('개별 관람·체험 1인 ','per person when open ')+won(each);
        total+=group*times; line(name,detail,won(group*times));
      } else if (typeof each==='number') {
        if (people) {total+=each*people; line(name,t('1인 ','Per person ')+won(each)+' × '+people+t('명',''),won(each*people));}
        else {open=true; line(name,t('1인 ','Per person ')+won(each),t('인원 입력 시 계산','Add group size'));}
      } else {open=true; line(name,'',t('사무국 확인','Office confirms'));}
    }
    if (!keys.length) line(t('공연·체험','Programme'),'',fields.program.value==='general'||fields.program.value==='visit'?t('상담 후 안내','After a conversation'):t('목록에서 선택','Choose from the list'));
    const region=fields.region?.value;
    if (region==='busan') line(t('부산 시내','Within Busan'),t('한 장소·한 회 기준','One venue, one session'),t('기본 금액 적용','Base fee applies'));
    if (region==='korea') {extra=true;line(t('부산 밖 국내','Elsewhere in Korea'),t('거리에 따라 교통·숙박 등','Travel and lodging by distance'),t('+ 추가 금액 별도 안내','+ quoted separately'),'is-extra');}
    if (region==='abroad') {extra=true;line(t('해외','Overseas'),t('항공·체재·운송 등','Flights, stay and freight'),t('+ 별도 협의','+ agreed separately'),'is-extra');}
    if (fields.gear?.checked) {extra=true;line(t('장비 필요','Equipment needed'),t('무대·음향·조명 등 추가 품목','Stage, sound, lighting and other extras'),t('+ 별도 금액','+ charged separately'),'is-extra');}
    const frag=document.createDocumentFragment();
    for (const item of lines) {
      const li=document.createElement('li'), b=document.createElement('b'), em=document.createElement('em');
      if(item.kind)li.className=item.kind;
      b.textContent=item.title; em.textContent=item.value; li.append(b);
      if(item.detail){const small=document.createElement('small');small.textContent=item.detail;li.append(small);}
      li.append(em); frag.append(li);
    }
    list.replaceChildren(frag);
    const text=total ? won(total)+(open||extra?' +':'') : '—';
    label.textContent=t('기본 금액 합계','Base total')+(extra?t(' · 추가 금액 별도',' · extras on top'):'');
    if (text!==totalEl.textContent) {totalEl.textContent=text;box.classList.remove('is-updated');void box.offsetWidth;box.classList.add('is-updated');}
    lastQuote=total ? won(total)+(extra?t(' + 추가 금액 별도',' + extras'):'') : '';
  }
  // The home banner links to news.html#post-<id>; that post opens once it has loaded.
  let jumped=false;
  function renderPost(container,x) {
    const el=document.createElement('article'), title=document.createElement('summary'), detail=document.createElement('details');
    if(container.dataset.livePosts==='all'&&/^[\w-]{1,64}$/.test(String(x.id)))el.id='post-'+x.id;
    const meta=document.createElement('small'), body=document.createElement('p');
    title.textContent=(ko?x.ko:x.en||x.ko);
    if(!ko&&!x.en) title.lang='ko';
    const kinds={'공지':'Notice','교육':'Education','공연':'Performance'};
    meta.textContent=[ko?x.kind:kinds[x.kind]||x.kind,x.date,x.place].filter(Boolean).join(' · ');
    body.textContent=(ko?x.bodyKo:x.bodyEn||x.bodyKo);
    if(!ko&&!x.bodyEn) body.lang='ko';
    detail.append(title,body);el.append(meta,detail);container.append(el);
    if(/^P[A-F0-9]{12}$/.test(x.poster||'')){
      const figure=document.createElement('figure');figure.className='live-poster';figure.hidden=true;detail.insertBefore(figure,body);
      detail.addEventListener('toggle',async()=>{
        if(!detail.open||figure.dataset.done)return;figure.dataset.done='1';
        const src=await window.associationPoster?.(x.poster);if(!src)return;
        const img=document.createElement('img');img.src=src;img.alt=(ko?x.ko:x.en||x.ko)+t(' 포스터',' poster');img.decoding='async';figure.append(img);figure.hidden=false;
      });
    }
  }
  async function refresh() {
    try {
      const url=new URL(api),page=document.getElementById('office-page');
      if(page)url.searchParams.set('page',JSON.parse(page.textContent).page);
      const response=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
      if(!response.ok) throw Error();
      const data=await response.json();
      if(data.service!=='busan-folk-arts'||!data.ok||!Array.isArray(data.prices)) throw Error();
      for(const row of data.prices) prices.set(row.key,row);
      for(const el of document.querySelectorAll('[data-optional-fee]')){
        const value=prices.get(el.dataset.optionalFee)?.[el.dataset.field];
        el.hidden=el.dataset.applicable!=='true'&&(value==null||value==='');
      }
      for(const el of document.querySelectorAll('[data-fee-min]')){
        const shows=el.dataset.feeMin==='traditions';
        const amounts=data.prices.filter(r=>shows?['yaryu','hakchum','jisinbalgi','gomu','hallyangchum'].includes(r.key):r.key.startsWith('experiences.'))
          .map(r=>r[shows?'invitation':'admission']).filter(v=>/^\d+$/.test(String(v))).map(Number);
        el.textContent=amounts.length?money(String(Math.min(...amounts)))+t('부터',' and up'):t('사무국 확인','Contact office');
      }
      document.dispatchEvent(new CustomEvent('association-prices',{detail:data.prices}));
      document.dispatchEvent(new CustomEvent('association-content',{detail:data.content}));
      for(const el of elements) {
        const row=prices.get(el.dataset.priceKey);if(!row) continue;
        const key=el.dataset.priceField;
        el.textContent= key==='note' ? (ko?row.note:row.noteEn||row.note) : money(row[key],el.dataset.applicable==='true');
      }
      for(const holder of feeds) {
        holder.replaceChildren();holder.className='live-posts';
        const list=Array.isArray(data.posts)?data.posts:[];
        for(const row of holder.dataset.livePosts==='compact'?list.slice(0,2):list)renderPost(holder,row);
      }
      document.dispatchEvent(new CustomEvent('association-posts',{detail:Array.isArray(data.posts)?data.posts:[]}));
      document.dispatchEvent(new CustomEvent('association-stage',{detail:Array.isArray(data.stage)?data.stage:[]}));
      const wanted=!jumped&&location.hash.startsWith('#post-')&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if(wanted){jumped=true;wanted.querySelector('details').open=true;wanted.scrollIntoView({block:'start'});}
      showSelectedFee();
    } catch {
      for(const el of statuses) el.textContent=t('게시된 기준 요금을 표시합니다. 최신 변경 여부는 사무국에 확인해 주세요.','Published reference fees are shown. Contact the office to confirm recent changes.');
    }
  }
  if(form) {
    const query=new URLSearchParams(location.search), options=[...fields.offer.options];
    function choose(select,value) {if([...select.options].some(o=>o.value===value)) select.value=value;}
    choose(fields.program,query.get('program'));choose(fields.route,query.get('route'));
    function filterOffers() {
      for(const option of options) option.hidden=!!option.value&&option.dataset.group!==fields.program.value;
      if(fields.offer.selectedOptions[0]?.hidden) fields.offer.value='';
      const choices=options.filter(o=>o.value&&!o.hidden);
      if(choices.length===1) fields.offer.value=choices[0].value;
      showSelectedFee();
    }
    filterOffers();
    const prefill=options.find(o=>o.value===query.get('offer')&&!o.hidden);if(prefill)fields.offer.value=prefill.value;
    const requested = new Set((query.get('items') || '').split(','));
    const estimate = options.filter(option => option.value && requested.has(option.value));
    form.quoteItems = estimate.map(option => option.value);
    if (estimate.length && !fields.details.value.trim()) {
      fields.details.value = t('견적함 선택 항목','Selected programmes') + '\n' +
        estimate.map(option => '• ' + option.textContent.trim()).join('\n');
    }
    const audience=query.get('audience'), initialProgram=fields.program.value;
    const scenarios=JSON.parse(document.getElementById('inquiry-scenarios')?.textContent || '{}');
    const scene=Object.hasOwn(scenarios,initialProgram) && Object.hasOwn(scenarios[initialProgram],audience) ? scenarios[initialProgram][audience] : '';
    if (scene && !fields.details.value.trim()) fields.details.value=t('초청 구성 문의','Enquiry about this format')+' · '+scene;
    showSelectedFee();
    const language=document.querySelector('[data-language]'), other=language.getAttribute('href');
    function syncLanguage() {
      const q=new URLSearchParams();
      for(const k of ['program','offer','route','date']) if(fields[k].value)q.set(k,fields[k].value);
      if(estimate.length)q.set('items',estimate.map(option=>option.value).join(','));
      if(scene && initialProgram===fields.program.value)q.set('audience',audience);
      language.href=other+'?'+q.toString();
    }
    syncLanguage();fields.program.addEventListener('change',filterOffers);
    form.addEventListener('change',()=>{showSelectedFee();syncLanguage()});
    fields.attendees.addEventListener('input',showSelectedFee);
    let requestId;
    try {requestId=sessionStorage.getItem('busan-folk-inquiry-id')} catch {}
    if(!requestId)requestId=crypto.randomUUID();
    try{sessionStorage.setItem('busan-folk-inquiry-id',requestId)}catch{}
    const result=document.getElementById('submit-result'), send=form.querySelector('[type=submit]');
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(send.disabled||!form.reportValidity())return;
      const payload=Object.fromEntries(new FormData(form));
      const extra=['offer','route'].filter(k=>fields[k].value).map(k=>fields[k].selectedOptions[0].textContent);
      // Region and equipment also travel as lines of the message, like the budget.
      if(fields.region.value)extra.push(t('공연 지역: ','Region: ')+fields.region.selectedOptions[0].textContent);
      delete payload.region;delete payload.gear;
      if(fields.gear.checked)extra.push(t('장비 필요: 무대·음향·조명 등','Equipment needed: stage, sound or lighting'));
      if(lastQuote)extra.push(t('홈페이지 예상 금액: ','Website estimate: ')+lastQuote);
      // The budget travels as a line of the message, so the enquiry sheet needs no new column.
      const budget=(payload.budget||'').trim();delete payload.budget;
      if(budget)extra.push(t('예상 예산','Budget')+': '+budget);
      payload.details=[...extra,payload.details.trim()].filter(Boolean).join('\n');
      if(!fields.details.value.trim()) {fields.details.focus();return;}
      payload.consent='2026-12-06';payload.action='inquiry';payload.requestId=requestId;
      send.disabled=true;result.textContent=t('접수 중입니다…','Sending…');
      try{
        const response=await fetch(api,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(35000)});
        if(!response.ok)throw Error();
        const data=await response.json();
        if(!data.ok||!/^DA-[A-F0-9-]+$/.test(data.receipt||'')) throw Error(data.code||'');
        result.textContent=t('접수되었습니다. 접수번호 ','Enquiry received. Reference ')+data.receipt;
        form.reset();filterOffers();syncLanguage();requestId=crypto.randomUUID();
        try {sessionStorage.setItem('busan-folk-inquiry-id',requestId)}catch{}
      }catch(e){
        if(['DATE_CLOSED','DATE_PAST','CALENDAR_UNAVAILABLE'].includes(e.message)) {
          form.dispatchEvent(new CustomEvent('calendar-recheck',{detail:e.message}));
          result.textContent=e.message==='CALENDAR_UNAVAILABLE'
            ?t('일정을 확인할 수 없어 접수를 보류했습니다. 달력을 새로고침하거나 날짜 미정으로 변경해 주세요.','The schedule could not be verified. Refresh it or leave the date open and retry.')
            :t('선택한 희망일에는 접수할 수 없습니다. 달력에서 다른 날짜를 선택해 주세요.','This date is no longer available. Choose another date in the calendar.');
        } else result.textContent=e.message==='RATE_LIMIT'?t('접수 횟수 한도에 도달했습니다. 잠시 후 다시 시도하거나 사무국으로 연락해 주세요.','The submission limit has been reached. Try later or contact the office.'):t('접수번호를 확인하지 못했습니다. 같은 내용으로 다시 보내거나 사무국에 전화해 주세요.','No receipt was confirmed. Retry the same message or contact the office.');
      }finally{send.disabled=false;result.focus();}
    });
    form.hidden=false;
  }
  if(elements.length||feeds.length||form||document.getElementById('estimate-data')||document.getElementById('office-page')) {
    refresh();
    window.addEventListener('pageshow',event=>{if(event.persisted)refresh()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  }
})();
