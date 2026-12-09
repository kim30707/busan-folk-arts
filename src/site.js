'use strict';

const root = document.documentElement;
const korean = root.lang === 'ko';
const text = (ko, en) => korean ? ko : en;

function setUpMenu() {
  const button = document.querySelector('.menu-button');
  const mast = button.closest('.mast');
  const nav = document.getElementById('main-nav');
  function setOpen(open) {
    button.setAttribute('aria-expanded', String(open));
    mast.classList.toggle('menu-open', open);
  }
  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    setOpen(false);
    if (link.hash && link.pathname === location.pathname) {
      const section = document.getElementById(link.hash.slice(1));
      if (section) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
      }
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mast.classList.contains('menu-open')) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener('click', event => { if (!mast.contains(event.target)) setOpen(false); });
  matchMedia('(min-width: 961px)').addEventListener('change', () => setOpen(false));
  mast.classList.add('menu-ready');
}

function setUpCover(controls) {
  const cover = controls.closest('.cover');
  const scenes = [...cover.querySelectorAll('[data-scene]')];
  const choices = controls.querySelectorAll('[data-index]');
  const title = cover.querySelector('h1');
  const intro = cover.querySelector('.cover-lead');
  const detail = cover.querySelector('.cover-detail');
  const status = cover.querySelector('[data-slide-status]');
  let visible = 0;
  let requested = 0;

  async function show(index) {
    requested = index;
    if (index === visible) return;
    const scene = scenes[index];
    const template = scene.querySelector('template');
    if (template) {
      const picture = template.content.cloneNode(true);
      picture.querySelector('img').loading = 'eager';
      template.replaceWith(picture);
    }
    const img = scene.querySelector('img');
    if (!img.complete && img.decode) await img.decode().catch(() => {});
    if (requested !== index) return;
    scenes[visible].hidden = true;
    scene.hidden = false;
    visible = index;
    title.textContent = scene.dataset.title;
    intro.textContent = scene.dataset.intro;
    detail.setAttribute('href', scene.dataset.href);
    choices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(i === index)));
    status.textContent = `${scene.dataset.title} · ${index + 1} / ${scenes.length}`;
    cover.classList.add('cover-browsed');
  }

  function step(direction) {
    show((requested + direction + scenes.length) % scenes.length);
  }

  controls.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-index')) show(Number(button.dataset.index));
    else step(Number(button.dataset.step));
  });
  controls.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
    if (event.target.hasAttribute('data-index')) choices[requested].focus();
  });

  let touchStart = null;
  cover.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') return;
    touchStart = event.isPrimary && !event.target.closest('a, button')
      ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  });
  cover.addEventListener('pointercancel', () => { touchStart = null; });
  cover.addEventListener('pointerup', event => {
    if (event.pointerId !== touchStart?.id) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  });
  controls.hidden = false;
}

function setUpFilters(filters) {
  const cards = [...document.querySelectorAll('[data-kind]')];
  const buttons = [...filters.querySelectorAll('button')];
  const status = document.querySelector('[data-filter-status]');
  filters.addEventListener('click', event => {
    const chosen = event.target.closest('button[data-filter]');
    if (!chosen) return;
    for (const button of buttons) button.setAttribute('aria-pressed', String(chosen === button));
    let count = 0;
    for (const card of cards) {
      card.hidden = chosen.dataset.filter !== 'all' && card.dataset.kind !== chosen.dataset.filter;
      if (!card.hidden) count++;
    }
    status.textContent = text(`${count}개 종목`, `${count} traditions shown`);
  });
  filters.hidden = false;
}

function setUpFilm(button) {
  button.addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.title = button.dataset.title;
    const stage = button.closest('[data-film-stage]');
    frame.src = `https://www.youtube-nocookie.com/embed/${button.dataset.video}?cc_load_policy=1${stage ? '&autoplay=1' : ''}`;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.tabIndex = 0;
    frame.className = 'film-frame';
    if (stage) {
      stage.replaceChildren(frame);
    } else {
      button.closest('.video-block').append(frame);
      button.hidden = true;
    }
    frame.focus();
  });
  button.hidden = false;
}

setUpMenu();
const controls = document.querySelector('[data-carousel-controls]');
if (controls) setUpCover(controls);
const filters = document.querySelector('[data-filters]');
if (filters) setUpFilters(filters);
document.querySelectorAll('[data-video]').forEach(setUpFilm);
// The media room (홍보관): photographs open larger in a dialog, and the activity strip scrolls with its arrows.
const hallViewer = document.querySelector('.hall-viewer');
if (hallViewer && typeof hallViewer.showModal === 'function') {
  const image = hallViewer.querySelector('[data-viewer-image]'), title = hallViewer.querySelector('[data-viewer-title]');
  document.querySelectorAll('[data-hall-photo]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    const picture = link.querySelector('img');
    image.src = link.href; image.alt = picture ? picture.alt : '';
    title.textContent = picture ? picture.alt : '';
    hallViewer.showModal();
  }));
  hallViewer.querySelector('[data-viewer-close]').addEventListener('click', () => hallViewer.close());
  hallViewer.addEventListener('click', event => { if (event.target === hallViewer) hallViewer.close(); });
}
const hallStrip = document.querySelector('[data-hall-strip]');
if (hallStrip) document.querySelectorAll('[data-strip]').forEach(button => {
  button.hidden = false;
  button.addEventListener('click', () => hallStrip.scrollBy({ left: Number(button.dataset.strip) * hallStrip.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
});
const printButton = document.querySelector('[data-print]');
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());
}
