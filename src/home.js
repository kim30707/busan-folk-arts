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

  /* Hero slideshow. Posts the office marks for the home banner come first, then the five traditions. */
  const hero = document.querySelector('[data-hero]');
  if (hero) {
    const holder = hero.querySelector('.lp-slides');
    const news = hero.querySelector('[data-hero-news]');
    const art = [...hero.querySelectorAll('[data-slide]')];
    const marks = [...hero.querySelectorAll('[data-go]')];
    const panels = [...hero.querySelectorAll('[data-hero-panel]')];
    const duration = 6500;
    let lead = [], cards = [], slides = art.slice(), shown = '[]';
    // The news card stays on screen while the tradition slides run, until its close button is pressed.
    // A closed card stays closed in this browser tab; a post the visitor has not closed brings it back.
    let stack = null, pinned = 0, dismissed = false;
    const closedKey = 'folkHeroNewsClosed';
    const closedIds = () => { try { return new Set(JSON.parse(sessionStorage.getItem(closedKey) || '[]')); } catch { return new Set(); } };
    let current = 0, requested = -1, selection = 0, elapsed = 0, last = 0, visible = true;
    const progress = (i) => (i < lead.length ? cards[i] : marks[i - lead.length]);
    const materialise = (i) => {
      const template = slides[i]?.querySelector('template');
      if (!template) return;
      const content = template.content.cloneNode(true);
      content.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
      template.replaceWith(content);
    };
    async function show(i) {
      if (i === requested || !slides[i]) return;
      requested = i;
      const version = ++selection;
      materialise(i);
      const img = slides[i].querySelector('img');
      if (img && !img.complete && img.decode) await img.decode().catch(() => {});
      if (version !== selection) return;
      slides.forEach((slide, n) => slide.classList.toggle('is-on', n === i));
      const k = i - lead.length;
      const activePanel = k < 0 ? 'news' : String(k);
      panels.forEach(panel => { panel.hidden = panel.dataset.heroPanel !== activePanel; });
      marks.forEach((mark, n) => { mark.setAttribute('aria-pressed', String(n === k)); mark.style.setProperty('--p', n === k ? 0 : 1); });
      if (k < 0) pinned = i;
      const on = cards.length ? (k < 0 ? i : Math.min(pinned, cards.length - 1)) : -1;
      cards.forEach((card, n) => { card.hidden = n !== on; card.classList.toggle('is-pinned', k >= 0); card.style.setProperty('--p', 0); });
      if (cards[on]) posterOn(cards[on]);
      if (news) news.hidden = dismissed || !cards.length;
      current = i; elapsed = 0;
      materialise((i + 1) % slides.length);
    }
    marks.forEach((mark, n) => mark.addEventListener('click', () => { show(lead.length + n); if (paused) mark.style.setProperty('--p', 1); }));
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(hero);
    function tick(now) {
      const step = last ? now - last : 0; last = now;
      if (!paused && visible && !document.hidden) {
        elapsed += step;
        progress(current)?.style.setProperty('--p', Math.min(elapsed / duration, 1));
        if (elapsed >= duration && requested === current) show((current + 1) % slides.length);
      }
      requestAnimationFrame(tick);
    }
    if (motion) {
      marks[0].style.setProperty('--p', 0);
      // Prepare the second picture once the first has painted.
      addEventListener('load', () => materialise(1), { once: true });
      requestAnimationFrame(tick);
    }

    // A post leads the banner while it is public and marked for the home page in the office.
    // Performances and classes step down the day after their date; notices stay until the office unmarks them.
    // After them comes the newest post of the last 60 days on the association's own website, set at each deployment.
    let config = {};
    try { config = JSON.parse(document.getElementById('office-page')?.textContent || '{}'); } catch {}
    const fallback = { '공연': 'festival-2026-yard', '교육': 'mask-play', '공지': 'village-2026' };
    const kindName = { '공연': t('공연 안내', 'Performance'), '교육': t('교육 안내', 'Education'), '공지': t('공지', 'Notice') };
    const boardKind = { notice: '공지', performance: '공연', education: '교육' };
    const boardName = { notice: t('협회 공지', 'Notice'), performance: t('공연 안내', 'Performance'), education: t('교육·체험', 'Classes') };
    let official = [];
    try {
      const recent = new Date(Date.now() + 9 * 3600000 - 60 * 86400000).toISOString().slice(0, 10);
      official = JSON.parse(news?.dataset.official || '[]')
        .filter(item => item && boardKind[item.board] && /^https:\/\/www\.busanminsok\.or\.kr\//.test(item.url) && item.title && item.date >= recent)
        .map(item => ({ id: 'official-' + item.board + '-' + item.id, kind: boardKind[item.board], label: boardName[item.board], ko: item.title, date: item.date, link: item.url, external: true }));
    } catch {}
    const element = (tag, className, text) => { const n = document.createElement(tag); if (className) n.className = className; if (text != null) n.textContent = text; return n; };
    function picture(key) {
      const m = config.photos?.[key];
      if (!m) return null;
      const path = (config.prefix || '') + 'media/' + key;
      const frame = document.createElement('picture'), source = document.createElement('source'), img = document.createElement('img');
      source.type = 'image/webp'; source.sizes = '100vw';
      source.srcset = m.widths.map(w => `${path}-${w}.webp ${w}w`).join(', ');
      img.src = path + '.jpg'; img.width = m.width; img.height = m.height; img.alt = ''; img.decoding = 'async';
      frame.append(source, img);
      return frame;
    }
    function slideFor(post) {
      const slide = element('div', 'lp-slide lp-slide-news');
      slide.dataset.news = post.id;
      const art = picture(config.photos?.[post.photo] ? post.photo : fallback[post.kind] || fallback['공지']);
      if (art) slide.append(art);
      return slide;
    }
    // Every card has a poster box (the association asked for one, December 2026): the show's own poster when the office
    // or the group uploaded one, otherwise a photograph of the kind of post. It fills the first time the card is shown.
    async function posterOn(card) {
      const frame = card.querySelector('.lp-news-poster');
      if (!frame || frame.dataset.done) return;
      frame.dataset.done = '1';
      const src = frame.dataset.poster ? await window.associationPoster?.(frame.dataset.poster) : '';
      if (src) {
        const img = element('img'); img.src = src; img.alt = frame.dataset.alt; img.decoding = 'async';
        frame.append(img); return;
      }
      const art = picture(frame.dataset.photo);
      if (art) { frame.classList.add('is-photo'); frame.append(art); } else { card.classList.remove('has-poster'); frame.remove(); }
    }
    function cardFor(post, i, count) {
      const card = element('a', 'lp-news-card');
      card.dataset.post = post.id;
      card.href = post.link || 'news.html#post-' + encodeURIComponent(post.id);
      card.hidden = true;
      const top = element('span', 'lp-news-top');
      top.append(element('span', 'lp-news-kind', post.label || kindName[post.kind] || post.kind));
      if (count > 1) top.append(element('span', 'lp-news-count', `${i + 1} / ${count}`));
      const title = element('strong', 'lp-news-title', ko ? post.ko : post.en || post.ko);
      if (!ko && !post.en) title.lang = 'ko';
      const when = /^\d{4}-\d{2}-\d{2}$/.test(post.date) ? post.date.replaceAll('-', '.') : '';
      const meta = [when, post.place].filter(Boolean).join(' · ');
      const frame = element('span', 'lp-news-poster');
      if (/^P[A-F0-9]{12}$/.test(post.poster || '')) frame.dataset.poster = post.poster;
      frame.dataset.photo = config.photos?.[post.photo] ? post.photo : fallback[post.kind] || fallback['공지'];
      frame.dataset.alt = (ko ? post.ko : post.en || post.ko) + t(' 포스터', ' poster');
      card.classList.add('has-poster'); card.append(frame);
      card.append(top, title);
      if (meta) card.append(element('span', 'lp-news-meta', meta));
      const more = element('span', 'lp-news-more', post.more || (post.external ? t('협회 홈페이지 원문 보기', 'Read on the association website') : t('자세히 보기', 'Read more')));
      more.append(element('span', null, post.external ? ' ↗' : ' →'));
      const bar = element('span', 'lp-news-bar'); bar.setAttribute('aria-hidden', 'true'); bar.append(element('i'));
      card.append(more, bar);
      return card;
    }
    let office = [], stage = [];
    function arrange() {
      if (!news) return;
      const list = [...office, ...stage, ...official];
      const key = JSON.stringify(list.map(post => [post.id, post.kind, post.ko, post.en, post.date, post.place, post.photo, post.poster, post.more]));
      if (key === shown) return;
      shown = key;
      lead.forEach(slide => slide.remove()); cards.forEach(card => card.remove());
      lead = list.map(slideFor); cards = list.map((post, i) => cardFor(post, i, list.length));
      if (!stack) {
        stack = element('div', 'lp-news-stack');
        const close = element('button', 'lp-news-close');
        close.type = 'button'; close.setAttribute('aria-label', t('소식 카드 닫기', 'Close the news card'));
        close.append(element('span', null, '×')); close.firstChild.setAttribute('aria-hidden', 'true');
        close.addEventListener('click', () => {
          dismissed = true; news.hidden = true;
          const ids = closedIds(); for (const card of cards) ids.add(card.dataset.post);
          try { sessionStorage.setItem(closedKey, JSON.stringify([...ids].slice(-60))); } catch {}
        });
        // With more than one post, arrows step through them; the count on the card says where you are.
        const nav = element('div', 'lp-news-nav');
        for (const [step, label, mark] of [[-1, t('이전 소식', 'Previous'), '‹'], [1, t('다음 소식', 'Next'), '›']]) {
          const button = element('button', null, mark); button.type = 'button'; button.setAttribute('aria-label', label);
          button.addEventListener('click', () => {
            const n = lead.length; if (n < 2) return;
            const base = current >= 0 && current < n ? current : pinned;
            show((base + step + n) % n);
          });
          nav.append(button);
        }
        stack.append(close, nav); news.append(stack);
      }
      stack.querySelector('.lp-news-nav').hidden = list.length < 2;
      const closed = closedIds();
      dismissed = list.length > 0 && list.every(post => closed.has(post.id));
      pinned = 0;
      holder.prepend(...lead); stack.prepend(...cards);
      slides = [...lead, ...art];
      requested = -1; current = -1;
      show(0);
    }
    document.addEventListener('association-posts', ({ detail }) => {
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
      office = (Array.isArray(detail) ? detail : [])
        .filter(post => post && post.banner === true && /^[\w-]{1,64}$/.test(String(post.id)) && (post.ko || post.en)
          && (post.kind === '공지' || !/^\d{4}-\d{2}-\d{2}$/.test(post.date) || post.date >= today))
        .slice(0, 3);
      arrange();
    });
    // Songyudang shows a group or the office marks for the home banner, nearest first, until their day has passed.
    document.addEventListener('association-stage', ({ detail }) => {
      const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
      stage = (Array.isArray(detail) ? detail : [])
        .filter(show => show && show.banner === true && /^S[A-F0-9]{12}$/.test(String(show.id)) && show.title && /^\d{4}-\d{2}-\d{2}$/.test(show.date) && show.date >= today)
        .slice(0, 3)
        .map(show => ({ id: 'stage-' + show.id, kind: '공연', label: show.open ? (Number(show.price) > 0 ? t('송유당 공연 예매', 'Tickets') : t('송유당 무료 예매', 'Free tickets')) : show.closed ? t('송유당 공연', 'Songyudang') : t('송유당 · 매진', 'Sold out'),
          ko: show.title, en: show.titleEn, date: show.date, place: [show.time, show.group].filter(Boolean).join(' · '), photo: 'hall', poster: show.poster,
          link: 'show.html?id=' + show.id, more: show.open ? t('좌석 예매하기', 'Book seats') : t('공연 정보 보기', 'See the show') }));
      arrange();
    });
    arrange();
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
