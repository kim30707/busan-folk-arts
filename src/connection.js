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
  function money(value,applicable=true) {
    if (value == null || value === '') return applicable?t('사무국 확인','Contact office'):t('해당 없음','Not applicable');
    if (!/^\d+$/.test(String(value))) return t('사무국 확인','Contact office');
    return Number(value)===0?t('무료','Free'):t(Number(value).toLocaleString('ko-KR')+'원','₩'+Number(value).toLocaleString('en-US'));
  }
  function showSelectedFee() {
    if (!form) return;
    const chosen=fields.offer.selectedOptions[0], box=document.getElementById('offer-price');
    box.hidden=!chosen?.value;
    if (box.hidden) return;
    const live=prices.get(chosen.value), parts=[];
    for (const [key,label] of [['admission',t('1인','Per participant')],['invitation',t('단체·초청 1회','Per engagement')]]) {
      const value=live?live[key]:chosen.dataset[key];
      if(value!==''||chosen.dataset[key]!=='') parts.push(label+' '+money(value));
    }
    box.textContent=parts.join(' · ');
  }
  function renderPost(container,x) {
    const el=document.createElement('article'), title=document.createElement('summary'), detail=document.createElement('details');
    const meta=document.createElement('small'), body=document.createElement('p');
    title.textContent=(ko?x.ko:x.en||x.ko);
    if(!ko&&!x.en) title.lang='ko';
    const kinds={'공지':'Notice','교육':'Education','공연':'Performance'};
    meta.textContent=[ko?x.kind:kinds[x.kind]||x.kind,x.date,x.place].filter(Boolean).join(' · ');
    body.textContent=(ko?x.bodyKo:x.bodyEn||x.bodyKo);
    if(!ko&&!x.bodyEn) body.lang='ko';
    detail.append(title,body);el.append(meta,detail);container.append(el);
  }
  async function refresh() {
    try {
      const response=await fetch(api,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)});
      if(!response.ok) throw Error();
      const data=await response.json();
      if(data.service!=='busan-folk-arts'||!data.ok||!Array.isArray(data.prices)) throw Error();
      for(const row of data.prices) prices.set(row.key,row);
      document.dispatchEvent(new CustomEvent('association-prices',{detail:data.prices}));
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
    let requestId;
    try {requestId=sessionStorage.getItem('busan-folk-inquiry-id')} catch {}
    if(!requestId)requestId=crypto.randomUUID();
    try{sessionStorage.setItem('busan-folk-inquiry-id',requestId)}catch{}
    const result=document.getElementById('submit-result'), send=form.querySelector('[type=submit]');
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(send.disabled||!form.reportValidity())return;
      const payload=Object.fromEntries(new FormData(form));
      const extra=['offer','route'].filter(k=>fields[k].value).map(k=>fields[k].selectedOptions[0].textContent);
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
  if(elements.length||feeds.length||form||document.getElementById('estimate-data')) {
    refresh();
    window.addEventListener('pageshow',event=>{if(event.persisted)refresh()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  }
})();
