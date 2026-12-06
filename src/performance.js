'use strict';

const programme = document.querySelector('.performance-page');
const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');

function setUpSwitcher() {
  const menu = programme.querySelector('.show-switcher');
  const summary = menu.querySelector('summary');
  document.addEventListener('click', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      event.preventDefault();
      menu.open = false;
      summary.focus();
    }
  });
}

function markSection() {
  const links = [...programme.querySelectorAll('.programme-navigation a')];
  if (!links.length) return;
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  let queued = false;
  function update() {
    queued = false;
    const line = Math.min(window.innerHeight * .32, 220);
    let selected = -1;
    sections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= line) selected = index;
    });
    links.forEach((link, index) => {
      if (index === selected) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function onScroll() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(update);
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll);
  update();
}

function setUpAudienceExamples() {
  const guide=programme.querySelector('[data-audience-guide]');
  if (!guide) return;
  const choices=[...guide.querySelectorAll('[data-audience-choice]')];
  const examples=[...guide.querySelectorAll('[data-audience-example]')];
  const list=guide.querySelector('.audience-choices');
  list.setAttribute('role','tablist');
  guide.querySelector('.scenario-panels').classList.add('enhanced');
  for (const choice of choices) {
    choice.setAttribute('role','tab');
    choice.setAttribute('aria-controls','example-'+choice.dataset.audienceChoice);
  }
  for (const example of examples) {
    example.setAttribute('role','tabpanel');
    example.setAttribute('aria-labelledby','choice-'+example.dataset.audienceExample);
  }
  function select(key) {
    for (const choice of choices) {
      const selected=choice.dataset.audienceChoice===key;
      choice.setAttribute('aria-selected',String(selected));
      choice.tabIndex=selected?0:-1;
    }
    for (const example of examples) {
      const selected=example.dataset.audienceExample===key;
      example.hidden=!selected;
      example.classList.toggle('is-selected',selected);
    }
  }
  function followHash() {
    const target=document.getElementById(location.hash.slice(1));
    if (target?.matches('[data-audience-example]')) {
      select(target.dataset.audienceExample);
      target.scrollIntoView({block:'nearest'});
    }
    if (target?.matches('details.learn-disclosure')) target.open=true;
  }
  select(guide.dataset.first);
  followHash();
  window.addEventListener('hashchange',followHash);
  for (const [index,choice] of choices.entries()) {
    choice.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
      event.preventDefault();select(choice.dataset.audienceChoice);
      history.replaceState(history.state,'',choice.hash);
    });
    choice.addEventListener('keydown',event=>{
      const offset={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:choices.length-1}[event.key];
      if(offset===undefined) return;
      event.preventDefault();
      const next=choices[(offset+choices.length)%choices.length];
      next.click();next.focus({preventScroll:true});
    });
  }
}

function animateGuide() {
  const figure = programme.querySelector('.stage-diagram');
  const replay = figure.querySelector('[data-guide-replay]');
  function trace() {
    if (!motion.matches) return;
    figure.classList.remove('is-tracing');
    // A new frame starts the same illustration again when Replay is pressed.
    requestAnimationFrame(() => requestAnimationFrame(() => figure.classList.add('is-tracing')));
  }
  function preference() {
    replay.hidden = !motion.matches;
    if (!motion.matches) figure.classList.remove('is-tracing');
  }
  preference();
  motion.addEventListener('change', preference);
  replay.addEventListener('click', trace);
  if (!('IntersectionObserver' in window)) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (entry.target === figure) trace();
      else if (motion.matches) entry.target.classList.add('programme-appearing');
      observer.unobserve(entry.target);
    }
  }, {threshold:.16});
  observer.observe(figure);
  programme.querySelectorAll('.programme-description,.programme-plates figure,.screen-copy').forEach(el => observer.observe(el));
}

function setUpPhotographs() {
  const gallery = programme.querySelector('[data-photo-gallery]');
  const dialog = programme.querySelector('.photo-viewer');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const links = [...gallery.querySelectorAll('[data-gallery-photo]')];
  const image = dialog.querySelector('[data-viewer-image]');
  const caption = dialog.querySelector('[data-viewer-caption]');
  const count = dialog.querySelector('[data-viewer-count]');
  let selected = 0, opener;
  function show(index) {
    selected = (index + links.length) % links.length;
    const link = links[selected];
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    caption.textContent = link.closest('figure').querySelector('figcaption').textContent;
    count.textContent = (selected + 1) + ' / ' + links.length;
    if (motion.matches && image.animate) image.animate([{opacity:.65},{opacity:1}], {duration:240});
  }
  links.forEach((link,index) => link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    opener = link;
    show(index);
    dialog.showModal();
    dialog.querySelector('[data-viewer-close]').focus();
  }));
  dialog.querySelector('[data-viewer-prev]').addEventListener('click', () => show(selected-1));
  dialog.querySelector('[data-viewer-next]').addEventListener('click', () => show(selected+1));
  dialog.querySelector('[data-viewer-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(selected + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({preventScroll:true}));
}
if (programme) {
  setUpSwitcher();
  setUpAudienceExamples();
  markSection();
  animateGuide();
  setUpPhotographs();
}
