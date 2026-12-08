'use strict';
(() => {
  const guide = document.querySelector('.editorial');
  if (!guide) return;
  const all = selector => [...guide.querySelectorAll(selector)];
  const one = selector => guide.querySelector(selector);
  const ko = document.documentElement.lang === 'ko';
  const t = (a,b) => ko ? a : b;
  const won = value => t(value.toLocaleString('ko-KR') + '원', '₩' + value.toLocaleString('en-US'));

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

  // Public pages no longer show prices, so the estimate drawer is gone.
})();
