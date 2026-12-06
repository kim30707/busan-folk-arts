'use strict';
(() => {
  const guide = document.querySelector('.editorial');
  if (!guide) return;
  const all = selector => [...guide.querySelectorAll(selector)];
  const one = selector => guide.querySelector(selector);
  const ko = document.documentElement.lang === 'ko';
  const t = (a,b) => ko ? a : b;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const won = value => t(value.toLocaleString('ko-KR') + '원', '₩' + value.toLocaleString('en-US'));

  const slideTitle = one('#hero-slide-title');
  if (slideTitle) {
    const slides = [
      ['부산광역시 무형유산 · 부채를 든 홀춤',slideTitle.textContent,one('#hero-slide-lead').textContent,'동래한량춤 · 부채를 든 홀춤','hallyang-hero','hallyangchum'],
      ['부산광역시 무형유산 · 동래 교방의 북춤','큰북을 에워싼\n여덟 무원의 춤','원무 네 명과 협무 네 명이 대형을 바꿉니다. 춤사위가 북소리로 이어지는 순간을 무대 도해와 영상으로 만나 보세요.','동래고무 · 여덟 무원과 중앙의 북','gomu-poster','gomu'],
      ['부산광역시 무형유산 · 흰 도포의 학춤','흰 소매를 펼쳐\n학의 날개를 그리다','검은 갓 아래로 흰 도포의 넓은 소매가 열립니다. 발디딤과 날갯짓을 따라 동래학춤의 움직임을 살펴보세요.','동래학춤 · 소매로 그리는 날갯짓','hakchum-poster','hakchum'],
    ];
    let current = 0;
    const nums = all('.hero-num-btn');
    function selectSlide(index) {
      current = (index + slides.length) % slides.length;
      const [tag,title,lead,caption,img,slug] = slides[current];
      one('#hero-slide-num').textContent = '0' + (current+1) + ' / 03';
      one('#hero-slide-tag').textContent = tag;
      slideTitle.textContent = title;
      one('#hero-slide-lead').textContent = lead;
      one('#hero-slide-caption').textContent = caption + ' / 공연 안내 이미지';
      const picture = one('#hero-slide-img');
      picture.src = 'media/editorial/' + img + '.webp';
      picture.alt = caption + ' · 편집 포스터';
      one('#hero-slide-cta').href = slug + '.html';
      if (!reduceMotion.matches) picture.animate([{opacity:0.58},{opacity:1}],{duration:320});
      nums.forEach((b,i) => {b.classList.toggle('active',i===current); b.setAttribute('aria-pressed',String(i===current));});
    }
    nums.forEach((b,i) => b.setAttribute('aria-label',slides[i][3]));
    selectSlide(0);
    all('[data-slide]').forEach(b => b.addEventListener('click',() => {
      const target = b.dataset.slide;
      selectSlide(target === 'prev' ? current-1 : target === 'next' ? current+1 : Number(target));
    }));
  }

  const filters = all('[data-filter-btn]');
  const cards = all('[data-work-card]');
  filters.forEach(b => {
    b.setAttribute('aria-pressed',String(b.classList.contains('active')));
    b.addEventListener('click',() => {
      const value = b.dataset.filterBtn;
      cards.forEach(card => {card.hidden=value!=='all' && card.dataset.workCard!==value;});
      filters.forEach(btn => {btn.classList.toggle('active',btn===b);btn.setAttribute('aria-pressed',String(btn===b));});
    });
  });

  function selectPlate(selector, key, selected) {
    all(selector).forEach(el => {
      const active = el.dataset[key] === selected;
      el.classList.toggle('active',active);
      if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed',String(active));
    });
  }
  guide.addEventListener('click',event => {
    const step = event.target.closest('[data-choose-act]');
    if (step) {
      const id = step.dataset.chooseAct;
      selectPlate('[data-choose-act]','chooseAct',id);
      all('[data-act-panel]').forEach(el => {
        el.style.removeProperty('display');
        el.hidden = el.dataset.actPanel !== id;
      });
      all('[data-arc-dot]').forEach(el => {
        const active = el.dataset.arcDot === id;
        el.setAttribute('fill',active ? 'var(--accent,#344dad)' : '#fcfdff');
        el.setAttribute('r',active ? '9' : '6');
      });
    }
    const hotspot = event.target.closest('[data-choose-detail]');
    if (hotspot) selectPlate('[data-choose-detail]','chooseDetail',hotspot.dataset.chooseDetail);
  });
  all('[data-faq-toggle]').forEach(btn => {
    const answer = btn.nextElementSibling;
    btn.setAttribute('aria-expanded',String(answer.style.display!=='none'));
    btn.addEventListener('click',() => {
      const open = btn.getAttribute('aria-expanded')!=='true';
      btn.setAttribute('aria-expanded',String(open));
      answer.style.display = open ? 'block' : 'none';
      btn.querySelector('.faq-sign').textContent = open ? '−' : '+';
    });
  });

  const stage = one('[data-stage-toggle]');
  if (stage) stage.addEventListener('click',() => {
    const active = stage.getAttribute('aria-pressed')!=='true';
    stage.setAttribute('aria-pressed',String(active));
    all('.stage-flow-target').forEach(path => path.classList.toggle('motion-path-animated',active));
    stage.textContent = active ? '동선 표시 멈추기 ❚❚' : '동선 흐름 보기 ▶';
  });

  const beat = one('[data-beat-toggle]');
  if (beat) {
    const boxes = all('[data-beat-box]');
    let timer;
    function stop() {
      clearInterval(timer); timer = undefined;
      beat.setAttribute('aria-pressed','false'); beat.textContent = '장단 12칸 보기 ▶';
      boxes.forEach(box => box.classList.remove('active'));
    }
    beat.addEventListener('click',() => {
      if (timer) {stop(); return;}
      let position = 0;
      function tick() {
        boxes.forEach((box,index)=>box.classList.toggle('active',index===position));
        position = (position+1) % boxes.length;
      }
      beat.setAttribute('aria-pressed','true');beat.textContent='장단 흐름 멈추기 ■';
      tick(); timer = setInterval(tick,520);
    });
    window.addEventListener('pagehide',stop);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  }

  const viewer = one('.image-dialog');
  all('[data-enlarge]').forEach(trigger => trigger.addEventListener('click',event => {
    event.preventDefault();
    const img = viewer.querySelector('[data-full-image]');
    img.src = trigger.dataset.enlarge; img.alt = trigger.dataset.caption || '';
    viewer.querySelector('[data-image-caption]').textContent = img.alt;
    viewer.showModal();
  }));
  all('dialog.edition-dialog').forEach(dialog => {
    dialog.querySelector('[data-dismiss]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{
      if (event.target !== dialog) return;
      const rect=dialog.getBoundingClientRect();
      if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) dialog.close();
    });
  });

  const catalog = new Map(JSON.parse(one('#estimate-data').textContent).map(row=>[row.key,row]));
  const storageKey = 'busan-folk-arts:estimate:v1';
  let picked = [];
  function readKeys() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
      picked = Array.isArray(stored) ? [...new Set(stored.filter(k=>catalog.has(k)))] : [];
    } catch { picked=[]; }
  }
  readKeys();
  const drawer = one('.estimate-dialog'), list = one('[data-estimate-list]'), toast = one('.edition-toast');
  let toastTimer;
  function notify(message) {
    clearTimeout(toastTimer);toast.textContent=message;
    toastTimer=setTimeout(()=>{toast.textContent='';},2200);
  }
  function amountLabel(value) {
    return value===null ? t('해당 없음','Not applicable') : value==='' || value===undefined ? t('사무국 확인','Contact office') : won(Number(value));
  }
  function paintEstimate() {
    let total=0, omitted=false;
    const frag = document.createDocumentFragment();
    for (const key of picked) {
      const row=catalog.get(key), li=document.createElement('li'), title=document.createElement('strong');
      title.textContent=row.name;
      const cost=document.createElement('small');
      cost.textContent=t('1인 ','Per person ')+amountLabel(row.admission)+' · '+t('단체 ','Group ')+amountLabel(row.invitation);
      if (row.invitation===null || row.invitation==='' || row.invitation===undefined) omitted=true;
      else total+=Number(row.invitation);
      const remove=document.createElement('button');
      remove.type='button';remove.dataset.remove=key;remove.textContent=t('빼기','Remove');
      remove.setAttribute('aria-label',row.name+' · '+remove.textContent);
      li.append(title,cost,remove);frag.append(li);
    }
    if (!picked.length) {
      const empty=document.createElement('li');
      empty.textContent=t('견적함이 비어 있습니다. 요금표에서 공연이나 체험을 담아 주세요.','Your estimate is empty. Add a performance or workshop from the fee table.');
      frag.append(empty);
    }
    list.replaceChildren(frag);
    one('[data-estimate-total]').textContent = won(total) + (omitted ? t(' · 단체가 미적용·미정 항목 제외',' · excludes unavailable or pending group prices') : '');
    const url=new URL('inquire.html',location.href);
    if (picked.length) {
      url.searchParams.set('program',picked[0].split('.')[0]);
      url.searchParams.set('offer',picked[0]);
      url.searchParams.set('items',picked.join(','));
    }
    url.hash='calendar';one('[data-estimate-inquire]').href=url.href;
    all('[data-quote-btn]').forEach(btn=>{
      const active=picked.includes(btn.dataset.quoteBtn);
      btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));
      btn.textContent=active?t('✓ 견적함에 담김','✓ Added'):t('+ 견적함 담기','+ Add to estimate');
    });
    one('[data-estimate-count]').textContent=String(picked.length);
  }
  function toggle(key) {
    if (!catalog.has(key)) return;
    const added=!picked.includes(key);
    picked=added ? [...picked,key] : picked.filter(id=>id!==key);
    try {localStorage.setItem(storageKey,JSON.stringify(picked));} catch {}
    paintEstimate();notify(added?t('견적함에 담았습니다.','Added to estimate.'):t('견적함에서 뺐습니다.','Removed from estimate.'));
  }
  guide.addEventListener('click',event=>{
    const button=event.target.closest('[data-quote-btn],[data-remove],[data-open-estimate]');
    if (!button) return;
    if (button.hasAttribute('data-open-estimate')) {drawer.showModal();return;}
    const removed=button.dataset.remove;
    toggle(removed || button.dataset.quoteBtn);
    if (removed) (list.querySelector('[data-remove]') || one('[data-estimate-inquire]')).focus();
  });
  document.addEventListener('association-prices',event=>{
    for (const live of event.detail) {
      const row=catalog.get(live.key);
      if (!row) continue;
      for (const k of ['admission','invitation']) {
        if (/^\d+$/.test(String(live[k]))) row[k]=Number(live[k]);
        else if (row[k]!==null) row[k]='';
      }
    }
    paintEstimate();
  });
  window.addEventListener('storage',event=>{if(event.key===storageKey){readKeys();paintEstimate();}});
  window.addEventListener('pageshow',()=>{readKeys();paintEstimate();});
  one('.estimate-dock').hidden=false;
  paintEstimate();
})();
