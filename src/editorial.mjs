import { readFileSync } from 'node:fs';
import { arts, board, email, history, services } from './catalog.mjs';
import { contactBand, escape, questions } from './layout.mjs';
import { compare, trackRecord } from './landing.mjs';
import { feeFor, formatNote } from './pricing.mjs';
import { cover, programmes, archive } from './home.mjs';
import { boardList, quickBoard } from './news.mjs';
import { audienceGuide, exampleLinks } from './audience-guide.mjs';
import { destinations } from './routes.mjs';

// The five tradition templates held the drawings the client asked to remove; they are no longer read.
const pages = ['index', 'about', 'news', 'traditions', 'programs', 'schools', 'routes', 'home-en'];
const templates = new Map(pages.map(page => [page, readFileSync(new URL('./editorial/' + page + '.html', import.meta.url), 'utf8')]));
const noticeLinks = [board('education',29),board('performance',69),board('performance',68),board('performance',67),board('performance',59),history + '&sca=2025'];

function link(url, label) {
  return '<a class="guide-link" href="' + escape(url) + '">' + escape(label) + '</a>';
}

function renderSlot(c, name, key, field) {
  // Templates may still describe a format; they never print its price.
  if (name === 'fee') {
    const row = feeFor(key);
    if (!row || field !== 'note') throw Error('Editorial pages show no prices: ' + key + ' ' + field);
    return formatNote(c,row);
  }
  if (name === 'home-cover') return cover(c);
  if (name === 'home-notices') return boardList(c,true);
  if (name === 'official-notices') return boardList(c);
  if (name === 'group-examples') return exampleLinks(c,c.slug);
  if (name === 'about-links') return '<div class="edition-references">' + link(history,'협회 연혁') + link('visit.html','예술관 교통·주차 안내') + link('mailto:' + email,'사무국 이메일') + '</div>';
  if (name.startsWith('destination-')) return link(destinations[Number(name.slice(12))][6],'운영처 이용 안내 ↗');
  if (name.startsWith('news-link-')) return link(noticeLinks[Number(name.slice(10))],'협회 원문 보기 ↗');
  throw Error('Unrecognised editorial content slot ' + name);
}

// Image enlargement only: public pages no longer carry an estimate drawer or any price data.
function dialogs(c) {
  const {t} = c;
  return '<dialog class="edition-dialog image-dialog" aria-label="' + t('이미지 크게 보기','Enlarged image') +
    '"><div class="edition-dialog-head"><p data-image-caption></p><button type="button" data-dismiss aria-label="' +
    t('이미지 닫기','Close image') + '">×</button></div><img data-full-image alt=""></dialog>' +
    '<div class="edition-toast" role="status" aria-live="polite"></div>';
}

function programmeLinks(c, keys) {
  return '<nav class="wrap edition-service-links" aria-label="'+c.t('관련 프로그램','Related programmes')+'">' +
    keys.map(key => link(key+'.html',c.v(services[key].name))).join('') + '</nav>';
}

function supplementary(c) {
  const {slug} = c;
  if (slug === 'index') return (c.lang === 'en' ? quickBoard(c) + programmes(c) + archive(c) : '') + contactBand(c);
  if (slug === 'programs') return programmeLinks(c,Object.keys(services)) + contactBand(c);
  if (slug === 'schools') return exampleLinks(c,slug) + questions(c,c.data.services.schools.facts) + contactBand(c,slug);
  if (slug === 'news') return archive(c);
  // The comparison table and the stage record moved here from the home page.
  if (slug === 'traditions') return '<div class="lp">' + compare(c) + '</div>';
  if (slug === 'about') return '<div class="lp">' + trackRecord(c) + '</div>';
  return '';
}

// Give each body cell its column heading, so a narrow screen can show a table row as a card.
function labelTables(html) {
  return html.replace(/<table\b[^>]*>[\s\S]*?<\/table>/g, table => {
    const head = table.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/);
    if (!head) return table;
    const labels = [...head[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().replace(/"/g, '&quot;'));
    return table.replace(/<tbody\b[^>]*>[\s\S]*?<\/tbody>/g, body => body.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/g, row => {
      let column = 0;
      return row.replace(/<(td|th)\b([^>]*)>/g, (cell, tag, attrs) => {
        const label = labels[column++];
        return label && !/data-label=/.test(attrs) ? '<' + tag + ' data-label="' + label + '"' + attrs + '>' : cell;
      });
    }));
  });
}

export function editorialPage(c) {
  // The home page is built by landing.mjs as the enquiry desk; its old editorial templates are no longer routed.
  if (c.slug === 'index') return null;
  if (arts[c.slug]) return labelTables(audienceGuide(c, dialogs(c)));
  const key = c.lang === 'en' ? (c.slug === 'index' ? 'home-en' : '') : c.slug;
  const template = templates.get(key);
  if (!template) return null;
  const content = template.replace(/\[\[([\w.-]+)(?:\|([\w.-]+)\|(\w+))?\]\]/g,(_,name,id,field) => renderSlot(c,name,id,field));
  if (content.includes('[[')) throw Error('Unresolved editorial content on ' + key);
  return labelTables('<div class="editorial edition-' + c.slug + '">' + content + dialogs(c) + '</div>') + supplementary(c);
}
