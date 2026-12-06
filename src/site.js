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
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const counter = controls.querySelector('[data-current]');
  const status = document.querySelector('[data-slide-status]');
  let current = 0;
  controls.addEventListener('click', event => {
    const step = event.target.closest('button[data-step]');
    if (!step) return;
    scenes[current].hidden = true;
    current = (current + Number(step.dataset.step) + scenes.length) % scenes.length;
    const scene = scenes[current];
    const template = scene.querySelector('template');
    if (template) {
      const picture = template.content.cloneNode(true);
      picture.querySelector('img').loading = 'eager';
      template.replaceWith(picture);
    }
    scene.hidden = false;
    counter.textContent = String(current + 1).padStart(2, '0');
    status.textContent = `${current + 1} / ${scenes.length} · ${scene.querySelector('.scene-name').textContent}`;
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
const printButton = document.querySelector('[data-print]');
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());
}
