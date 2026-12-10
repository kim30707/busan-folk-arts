'use strict';
(() => {
  const api = document.querySelector('meta[name="association-api"]').content;
  const ko = document.documentElement.lang === 'ko';
  const t = (a,b) => ko ? a : b;
  const form = document.getElementById('inquiry-form');
  const fields = form?.elements;
  const feeds = [...document.querySelectorAll('[data-live-posts]')];
  const statuses = [...document.querySelectorAll('[data-feed-status]')];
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
  // The home banner links to news.html#post-<id>; that post opens once it has loaded.
  let jumped=false;
  function renderPost(container,x) {
    const el=document.createElement('article'), title=document.createElement('summary'), detail=document.createElement('details');
    if(container.dataset.livePosts==='all'&&/^[\w-]{1,64}$/.test(String(x.id)))el.id='post-'+x.id;
    const meta=document.createElement('small'), body=document.createElement('p');
    title.textContent=(ko?x.ko:x.en||x.ko);
    if(!ko&&!x.en) title.lang='ko';
    const kinds={'공지':'Notice','교육':'Education','공연':'Performance','언론보도':'Press'};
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
  // Press coverage (홍보관 > 언론보도): the outlet, the date and the headline, linking to the article.
  function renderPress(container,x){
    const item=document.createElement('article'), meta=document.createElement('small');
    meta.textContent=[x.place,x.date].filter(Boolean).join(' · ');
    const head=document.createElement('h3'), title=ko?x.ko:x.en||x.ko;
    if(/^https:\/\/[^\s"'<>`]+$/.test(x.link||'')){const a=document.createElement('a');a.href=x.link;a.target='_blank';a.rel='noopener';a.textContent=title+' ↗';head.append(a);}
    else head.textContent=title;
    if(!ko&&!x.en)head.lang='ko';
    item.append(meta,head);
    const text=ko?x.bodyKo:x.bodyEn||x.bodyKo;
    if(text){const p=document.createElement('p');p.textContent=text;if(!ko&&!x.bodyEn)p.lang='ko';item.append(p);}
    container.append(item);
  }
  async function refresh() {
    try {
      const url=new URL(api),page=document.getElementById('office-page');
      if(page)url.searchParams.set('page',JSON.parse(page.textContent).page);
      const response=await fetch(url,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});
      if(!response.ok) throw Error();
      const data=await response.json();
      if(data.service!=='busan-folk-arts'||!data.ok||!Array.isArray(data.posts)) throw Error();
      document.dispatchEvent(new CustomEvent('association-content',{detail:data.content}));
      for(const holder of feeds) {
        const list=Array.isArray(data.posts)?data.posts:[], mode=holder.dataset.livePosts;
        if(mode==='press'){
          const press=list.filter(x=>x.kind==='언론보도');
          holder.replaceChildren();holder.className='press-list';
          if(!press.length){const p=document.createElement('p');p.className='small';p.textContent=t('등록된 언론보도가 아직 없습니다.','No press coverage has been posted yet.');holder.append(p);}
          for(const row of press)renderPress(holder,row);
          continue;
        }
        holder.replaceChildren();holder.className='live-posts';
        // The home box shows performance notices only, like the performance calendar; press items live in the media room.
        const shown=mode==='compact'?list.filter(x=>x.kind==='공연').slice(0,2):list.filter(x=>x.kind!=='언론보도');
        for(const row of shown)renderPost(holder,row);
      }
      document.dispatchEvent(new CustomEvent('association-posts',{detail:Array.isArray(data.posts)?data.posts:[]}));
      document.dispatchEvent(new CustomEvent('association-stage',{detail:Array.isArray(data.stage)?data.stage:[]}));
      const wanted=!jumped&&location.hash.startsWith('#post-')&&document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if(wanted){jumped=true;wanted.querySelector('details').open=true;wanted.scrollIntoView({block:'start'});}
    } catch {
      for(const el of statuses) el.textContent=t('최신 소식을 불러오지 못했습니다.','The latest notices could not be loaded.');
      for(const el of document.querySelectorAll('[data-press-empty]')) el.textContent=t('언론보도를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.','Press coverage could not be loaded. Try again shortly.');
    }
  }
  if(form) {
    // The basket (공연·교육·체험 문의): links across the site add programmes with ?items=, a target with ?target=.
    const query=new URLSearchParams(location.search);
    const catalogue=JSON.parse(document.getElementById('basket-catalogue')?.textContent||'{"items":{},"targets":{}}');
    const boxes=[...form.querySelectorAll('[data-basket-item]')], list=document.querySelector('[data-basket-list]');
    const store='busan-folk-basket';
    let basket=[], drawn=null;
    try{basket=JSON.parse(sessionStorage.getItem(store)||'[]').filter(k=>catalogue.items[k]);}catch{}
    for(const key of (query.get('items')||'').split(','))if(catalogue.items[key]&&!basket.includes(key))basket.push(key);
    // Older links named a programme: a tradition puts its performance in the basket, an audience picks the target.
    const legacy={school:'schools',company:'groups',family:'experiences',festival:'festivals',international:'international',outreach:'festivals',venues:'festivals'};
    const program=query.get('program'), target=query.get('target')||legacy[query.get('audience')]||'';
    if(program&&catalogue.items['show.'+program]&&!basket.includes('show.'+program))basket.push('show.'+program);
    function choose(name,value){const input=[...form.querySelectorAll(`[name="${name}"]`)].find(x=>x.value===value);if(input)input.checked=true;}
    choose('program',catalogue.targets[target]?target:catalogue.targets[legacy[program]||program]?legacy[program]||program:'');
    if(fields.route&&[...fields.route.options].some(o=>o.value===query.get('route')))fields.route.value=query.get('route');
    const chosenTarget=()=>form.querySelector('[name="program"]:checked')?.value||'';
    function showFormats(){
      const key=chosenTarget();
      for(const set of form.querySelectorAll('[data-format-for]')){
        set.hidden=set.dataset.formatFor!==key;
        if(set.hidden)for(const r of set.querySelectorAll('input'))r.checked=false;
      }
    }
    function draw(){
      for(const b of boxes)b.checked=basket.includes(b.value);
      list.replaceChildren();
      for(const key of basket){
        const li=document.createElement('li'), name=document.createElement('span'), remove=document.createElement('button');
        li.dataset.kind=catalogue.items[key].kind;name.textContent=catalogue.items[key].name;
        remove.type='button';remove.textContent='×';remove.setAttribute('aria-label',t('빼기: ','Remove: ')+catalogue.items[key].name);
        remove.addEventListener('click',()=>{basket=basket.filter(k=>k!==key);save();});
        li.append(name,remove);list.append(li);
      }
      for(const n of document.querySelectorAll('[data-basket-count]'))n.textContent=basket.length;
      // A phone shows the basket as a bar along the bottom once something is in it, like a delivery app's cart button.
      const bar=document.querySelector('[data-basket-bar]');
      if(bar){
        const names=basket.map(k=>catalogue.items[k].name);
        bar.hidden=!basket.length;
        bar.querySelector('b').textContent=t(`담은 프로그램 ${names.length}개`,`${names.length} in your basket`);
        bar.querySelector('[data-basket-names]').textContent=names.slice().reverse().join(', ');
      }
      document.documentElement.toggleAttribute('data-basket-full',basket.length>0);
      // The count badges give a short bump when the number changes, so an added programme is noticed.
      if(drawn!==null&&drawn!==basket.length)for(const n of document.querySelectorAll('[data-basket-count]')){n.classList.remove('is-bump');void n.offsetWidth;n.classList.add('is-bump');}
      drawn=basket.length;
      document.querySelector('[data-basket-empty]').hidden=basket.length>0;
      const key=chosenTarget(), format=form.querySelector('[name="format"]:checked');
      document.querySelector('[data-basket-target]').textContent=key&&catalogue.targets[key]?catalogue.targets[key].name+(format?' · '+catalogue.targets[key].formats[format.value]:''):key==='general'?t('기타·일반 문의','Other'):t('대상을 골라 주세요.','Choose an audience.');
      syncLanguage();
    }
    function save(){try{sessionStorage.setItem(store,JSON.stringify(basket))}catch{}draw();}
    // The bar steps aside while the contact form is on screen, where the send button already is.
    const contact=document.getElementById('enquiry-contact');
    if(contact&&'IntersectionObserver' in window)new IntersectionObserver(seen=>document.documentElement.toggleAttribute('data-at-contact',seen[0].isIntersecting),{rootMargin:'0px 0px -35% 0px'}).observe(contact);
    // The menu tabs mark the group on screen, like the category chips of a delivery app.
    const tabs=[...document.querySelectorAll('[data-menu-tabs] a[href^="#menu-"]')];
    if(tabs.length&&'IntersectionObserver' in window){
      const seen=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)for(const tab of tabs)tab.classList.toggle('is-on',tab.hash==='#'+entry.target.id);},{rootMargin:'-30% 0px -60% 0px'});
      for(const tab of tabs){const group=document.querySelector(tab.hash);if(group)seen.observe(group);}
    }
    for(const b of boxes)b.addEventListener('change',()=>{
      basket=b.checked?[...basket.filter(k=>k!==b.value),b.value]:basket.filter(k=>k!==b.value);
      // A whole Yaryu performance and its single acts are alternatives: choosing one clears the other.
      if(b.checked&&b.value==='show.yaryu')basket=basket.filter(k=>!k.startsWith('show.yaryu.'));
      if(b.checked&&b.value.startsWith('show.yaryu.'))basket=basket.filter(k=>k!=='show.yaryu');
      save();
    });
    const language=document.querySelector('[data-language]'), other=language.getAttribute('href');
    function syncLanguage(){
      const q=new URLSearchParams();
      if(chosenTarget())q.set('target',chosenTarget());
      if(basket.length)q.set('items',basket.join(','));
      if(fields.route.value)q.set('route',fields.route.value);
      if(fields.date.value)q.set('date',fields.date.value);
      language.href=other+(q.toString()?'?'+q.toString():'');
    }
    form.addEventListener('change',e=>{if(e.target.name==='program')showFormats();draw();});
    showFormats();draw();
    let requestId;
    try {requestId=sessionStorage.getItem('busan-folk-inquiry-id')} catch {}
    if(!requestId)requestId=crypto.randomUUID();
    try{sessionStorage.setItem('busan-folk-inquiry-id',requestId)}catch{}
    const result=document.getElementById('submit-result'), send=form.querySelector('[type=submit]');
    const line=(label,value)=>value?label+': '+value:'';
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(send.disabled||!form.reportValidity())return;
      const key=chosenTarget(), format=form.querySelector('[name="format"]:checked'), other=fields.details.value.trim();
      if(!basket.length&&!other){result.textContent=t('담은 프로그램이 없습니다. 공연·체험·교육을 담거나 기타 요청 사항을 적어 주세요.','Your basket is empty. Add a programme or tell us what you have in mind.');document.getElementById('basket').scrollIntoView({block:'start'});return;}
      // The basket and the conditions travel as lines of the message, so the enquiry sheet needs no new column.
      const details=[
        line(t('대상','Audience'),key&&catalogue.targets[key]?catalogue.targets[key].name+(format?' · '+catalogue.targets[key].formats[format.value]:''):''),
        basket.length?t('담은 프로그램','Selected')+'\n'+basket.map(k=>'• '+catalogue.items[k].name).join('\n'):'',
        line(t('진행 시간','Time'),fields.duration.value.trim()),line(t('예산','Budget'),fields.budget.value.trim()),
        fields.region.value?line(t('공연 지역','Region'),fields.region.selectedOptions[0].textContent):'',
        fields.gear.checked?t('장비 필요: 무대·음향·조명 등','Equipment needed: stage, sound or lighting'):'',
        fields.route.value?line(t('연계 코스','Itinerary'),fields.route.selectedOptions[0].textContent):'',
        line(t('기타','Other'),other)
      ].filter(Boolean).join('\n').slice(0,900);
      const payload={action:'inquiry',program:key&&key!=='general'?key:'general',organization:fields.organization.value.trim(),date:fields.date.value,place:fields.place.value.trim(),
        attendees:fields.attendees.value.trim(),reply:fields.reply.value.trim(),details,website:fields.website.value,consent:'2026-12-06',requestId};
      send.disabled=true;result.textContent=t('접수 중입니다…','Sending…');
      try{
        const response=await fetch(api,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(35000)});
        if(!response.ok)throw Error();
        const data=await response.json();
        if(!data.ok||!/^DA-[A-F0-9-]+$/.test(data.receipt||'')) throw Error(data.code||'');
        result.textContent=t('접수되었습니다. 접수번호 ','Enquiry received. Reference ')+data.receipt;
        document.dispatchEvent(new CustomEvent('association-done',{detail:'inquiry'}));
        form.reset();basket=[];save();showFormats();requestId=crypto.randomUUID();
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
  if(feeds.length||form||document.querySelector('[data-calendar]')||document.getElementById('estimate-data')||document.getElementById('office-page')) {
    refresh();
    window.addEventListener('pageshow',event=>{if(event.persisted)refresh()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  }
})();
