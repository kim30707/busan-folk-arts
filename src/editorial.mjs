import { readFileSync } from 'node:fs';
import { arts, board, email, history, services } from './catalog.mjs';
import { contactBand, escape, questions, records } from './layout.mjs';
import { feeFor, fees, amount, note, policy, terms } from './pricing.mjs';
import { cover, programmes, archive } from './home.mjs';
import { boardList, quickBoard } from './news.mjs';
import { audienceGuide, exampleLinks } from './audience-guide.mjs';
import { destinations } from './routes.mjs';

const pages = ['index', ...Object.keys(arts), 'about', 'news', 'traditions', 'programs', 'schools', 'routes', 'fees', 'home-en'];
const templates = new Map(pages.map(page => [page, readFileSync(new URL('./editorial/' + page + '.html', import.meta.url), 'utf8')]));
const noticeLinks = [board('education',29),board('performance',69),board('performance',68),board('performance',67),board('performance',59),history + '&sca=2025'];

function link(url, label) {
  return '<a class="guide-link" href="' + escape(url) + '">' + escape(label) + '</a>';
}

function renderSlot(c, name, key, field) {
  if (name === 'fee') {
    const row = feeFor(key);
    if (!row || !['admission','invitation','note'].includes(field)) throw Error('Unknown editorial fee ' + key + ' ' + field);
    return field === 'note' ? note(c,row) : amount(c,row,field);
  }
  if (name === 'policy') return policy(c);
  if (name === 'terms') return terms(c);
  if (name === 'home-cover') return cover(c);
  if (name === 'home-notices') return boardList(c,true);
  if (name === 'group-examples') return exampleLinks(c,c.slug);
  if (name === 'about-links') return '<div class="edition-references">' + link(history,'협회 연혁') + link('visit.html','예술관 교통·주차 안내') + link('mailto:' + email,'사무국 이메일') + '</div>';
  if (name.startsWith('destination-')) return link(destinations[Number(name.slice(12))][6],'운영처 이용 안내 ↗');
  if (name.startsWith('news-link-')) return link(noticeLinks[Number(name.slice(10))],'협회 원문 보기 ↗');
  throw Error('Unrecognised editorial content slot ' + name);
}

function dialogs(c) {
  const {t,v} = c;
  const rows = fees.map(row => ({key:row.key, name:v(row.name), admission:row.admission, invitation:row.invitation}));
  return '<button type="button" class="estimate-dock" data-open-estimate hidden aria-haspopup="dialog">' +
    t('견적함','Estimate') + ' <b data-estimate-count>0</b></button>' +
    '<dialog class="edition-dialog estimate-dialog" aria-labelledby="estimate-title"><div class="edition-dialog-head"><h2 id="estimate-title">' +
    t('공연·체험 견적함','Performance & workshop estimate') + '</h2><button type="button" data-dismiss aria-label="' +
    t('견적함 닫기','Close estimate') + '">×</button></div><div class="estimate-body"><p>' +
    t('각 항목의 단체·초청 1회 기준입니다. 개인 관람과 외부 시설 이용료는 별도로 확인해 주세요.','Each item uses its fee for one group engagement. Check individual admission and outside venue charges separately.') +
    '</p><ul data-estimate-list></ul><p class="estimate-total">' + t('단체 요금 합계','Group fee total') +
    ' <strong data-estimate-total></strong></p><a class="btn-vermilion" data-estimate-inquire href="inquire.html#calendar">' +
    t('빈 일정 확인하고 문의하기 →','Check dates and enquire →') + '</a></div></dialog>' +
    '<dialog class="edition-dialog image-dialog" aria-label="' + t('이미지 크게 보기','Enlarged image') +
    '"><div class="edition-dialog-head"><p data-image-caption></p><button type="button" data-dismiss aria-label="' +
    t('이미지 닫기','Close image') + '">×</button></div><img data-full-image alt=""></dialog>' +
    '<div class="edition-toast" role="status" aria-live="polite"></div><script type="application/json" id="estimate-data">' +
    JSON.stringify(rows).replace(/</g,'\\u003c') + '</script>';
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
  if (slug === 'about') return '<section class="wrap section-pad"><h2>공연과 교육의 발자취</h2>' + records(c,['stage','workshops','schoolGaya','indonesia']) + '</section>';
  return '';
}

export function editorialPage(c) {
  // The home page is built by landing.mjs as the enquiry desk; its old editorial templates are no longer routed.
  if (c.slug === 'index') return null;
  if (arts[c.slug]) return audienceGuide(c, c.lang === 'ko' ? templates.get(c.slug) : '', dialogs(c));
  const key = c.lang === 'en' ? (c.slug === 'index' ? 'home-en' : '') : c.slug;
  const template = templates.get(key);
  if (!template) return null;
  const content = template.replace(/\[\[([\w.-]+)(?:\|([\w.-]+)\|(\w+))?\]\]/g,(_,name,id,field) => renderSlot(c,name,id,field));
  if (content.includes('[[')) throw Error('Unresolved editorial content on ' + key);
  return '<div class="editorial edition-' + c.slug + '">' + content + dialogs(c) + '</div>' + supplementary(c);
}
