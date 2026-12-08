'use strict';
// Home page motion: hero slideshow, purpose finder, reveals and click-to-play films.
(() => {
  const root = document.documentElement;
  const ko = root.lang === 'ko';
  const t = (a, b) => (ko ? a : b);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = !reduce.matches;
  if (motion) root.classList.add('motion');
  let paused = !motion;

  /* Pause control: stops the slideshow, the ticker and every looping accent. */
  const pauseButton = document.querySelector('[data-pause]');
  const pauseLabel = pauseButton?.querySelector('[data-pause-label]');
  function setPaused(value) {
    paused = value;
    root.classList.toggle('lp-paused', value);
    if (pauseButton) {
      pauseButton.setAttribute('aria-pressed', String(value));
      pauseLabel.textContent = value ? t('움직임 재생', 'Play motion') : t('움직임 멈춤', 'Pause motion');
    }
  }
  setPaused(paused);
  pauseButton?.addEventListener('click', () => setPaused(!paused));

  /* Hero slideshow */
  const hero = document.querySelector('[data-hero]');
  if (hero) {
    const slides = [...hero.querySelectorAll('[data-slide]')];
    const marks = [...hero.querySelectorAll('[data-go]')];
    const labels = [...hero.querySelectorAll('[data-label]')];
    const duration = 6500;
    let current = 0, elapsed = 0, last = 0, visible = true;
    const materialise = (i) => {
      const template = slides[i]?.querySelector('template');
      if (!template) return;
      const content = template.content.cloneNode(true);
      content.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
      template.replaceWith(content);
    };
    async function show(i) {
      if (i === current) return;
      materialise(i);
      const img = slides[i].querySelector('img');
      if (img && !img.complete && img.decode) await img.decode().catch(() => {});
      slides[current].classList.remove('is-on');
      slides[i].classList.add('is-on');
      labels.forEach((label, n) => { label.hidden = n !== i; label.classList.toggle('is-on', n === i); });
      marks.forEach((mark, n) => { mark.setAttribute('aria-pressed', String(n === i)); mark.style.setProperty('--p', n === i ? 0 : 1); });
      current = i; elapsed = 0;
      materialise((i + 1) % slides.length);
    }
    marks.forEach((mark, i) => mark.addEventListener('click', () => { show(i); if (paused) marks[i].style.setProperty('--p', 1); }));
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(hero);
    function tick(now) {
      const step = last ? now - last : 0; last = now;
      if (!paused && visible && !document.hidden) {
        elapsed += step;
        marks[current].style.setProperty('--p', Math.min(elapsed / duration, 1));
        if (elapsed >= duration) show((current + 1) % slides.length);
      }
      requestAnimationFrame(tick);
    }
    if (motion) {
      marks[0].style.setProperty('--p', 0);
      // Prepare the second picture once the first has painted.
      addEventListener('load', () => materialise(1), { once: true });
      requestAnimationFrame(tick);
    }
  }

  /* One observer adds .in-view once, for bars, lines and headings. */
  const once = (elements, handler, options = { threshold: .35 }) => {
    if (!('IntersectionObserver' in window)) { elements.forEach(handler); return; }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) { observer.unobserve(entry.target); handler(entry.target); }
    }, options);
    elements.forEach(el => observer.observe(el));
  };

  /* Reveals */
  const heads = [...document.querySelectorAll('.lp-sec .lp-head')];
  if (motion) heads.forEach(h => h.setAttribute('data-reveal-ready', ''));
  once(heads, el => el.classList.add('in-view'), { threshold: .25 });
  once([...document.querySelectorAll('[data-reveal]')], el => el.classList.add('in-view'), { threshold: .25 });

  /* Purpose finder: an APG tablist */
  const tablist = document.querySelector('.lp-tabs');
  if (tablist) {
    const tabs = [...tablist.querySelectorAll('[role="tab"]')];
    const select = (tab, focus = false) => {
      for (const other of tabs) {
        const on = other === tab;
        other.setAttribute('aria-selected', String(on));
        other.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(other.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on) { panel.classList.remove('is-entering'); void panel.offsetWidth; panel.classList.add('is-entering'); }
      }
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: motion ? 'smooth' : 'auto' });
    };
    tablist.addEventListener('click', event => { const tab = event.target.closest('[role="tab"]'); if (tab) select(tab); });
    tablist.addEventListener('keydown', event => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(tabs[(next + tabs.length) % tabs.length], true);
    });
  }

  /* Recent records roll upward one line at a time in each finder panel.
     They stop while hovered or focused, while the page motion is paused and when the panel is hidden. */
  if (motion) document.querySelectorAll('[data-roll]').forEach(roll => {
    const list = roll.querySelector('.lp-roll-list');
    const items = [...list.children];
    if (items.length < 2) return;
    const clone = items[0].cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelector('a')?.setAttribute('tabindex', '-1');
    list.append(clone);
    roll.classList.add('is-rolling');
    let index = 0, held = false;
    const hold = value => () => { held = value; };
    roll.addEventListener('mouseenter', hold(true));
    roll.addEventListener('mouseleave', hold(false));
    roll.addEventListener('focusin', () => {
      held = true;
      const i = items.indexOf(document.activeElement.closest('li'));
      if (i >= 0) { index = i; list.style.transform = `translateY(${-index * 1.6}em)`; }
    });
    roll.addEventListener('focusout', hold(false));
    list.addEventListener('transitionend', () => {
      if (index !== items.length) return;
      list.style.transition = 'none';
      index = 0; list.style.transform = 'translateY(0)';
      void list.offsetWidth; list.style.transition = '';
    });
    setInterval(() => {
      if (held || paused || document.hidden || roll.closest('[hidden]')) return;
      index += 1; list.style.transform = `translateY(${-index * 1.6}em)`;
    }, 3200);
  });

  /* Films load only when someone presses play. */
  document.querySelectorAll('[data-film]').forEach(button => button.addEventListener('click', () => {
    const poster = button.querySelector('img');
    const base = poster.getAttribute('src').replace(/-poster\.jpg(\?.*)?$/, '');
    const video = document.createElement('video');
    video.controls = true; video.playsInline = true; video.preload = 'auto'; video.poster = poster.src;
    video.setAttribute('aria-label', button.dataset.title);
    video.src = base + '.mp4';
    if (button.dataset.captions !== 'none') for (const lang of ['ko', 'en']) {
      const track = document.createElement('track');
      track.kind = 'captions'; track.srclang = lang; track.label = lang === 'ko' ? '한국어' : 'English';
      track.src = base + '-' + lang + '.vtt';
      if (lang === root.lang) track.default = true;
      video.append(track);
    }
    button.replaceWith(video);
    video.focus();
    video.play().catch(() => {});
  }));
})();
