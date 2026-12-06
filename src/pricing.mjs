import { readFileSync } from 'node:fs';
import { arts, services, inquiry } from './catalog.mjs';
import { escape } from './layout.mjs';

export const fees = JSON.parse(readFileSync(new URL('./content/fees.json', import.meta.url),'utf8'));
export const feeFor = key => fees.find(row => row.key === key);
export const selection = group => fees.filter(row => group === 'traditions' ? arts[row.key] : row.key === group || row.key.startsWith(group + '.'));
export const feeGroup = key => key.split('.')[0];
export function price(c,value) {
  if (value === null) return c.t('해당 없음','Not applicable');
  if (value === '') return c.t('사무국 확인','Contact office');
  if (Number(value) === 0) return c.t('무료','Free');
  return c.t(Number(value).toLocaleString('ko-KR') + '원','₩' + Number(value).toLocaleString('en-US'));
}
export function amount(c,row,column) {
  return `<span data-price-key="${row.key}" data-price-field="${column}" data-applicable="${row[column] != null}">${price(c,row[column])}</span>`;
}
export function note(c,row) {
  return `<span data-price-key="${row.key}" data-price-field="note">${escape(c.v(row.note))}</span>`;
}
export function policy(c) {
  return `<div class="fee-policy"><p class="overline">${c.t('정찰제 안내','Fixed-price policy')}</p>
    <p>${c.t('전통예술인의 활동을 지키고 성숙한 관람문화를 함께 만들기 위해 공연·체험 정찰제를 적용합니다.','We use fixed performance and workshop fees to support traditional artists and a considerate audience culture.')}</p>
    <p class="small">${c.t('아래는 새 유료 기획의 기본 편성에 적용하는 권장 정찰가입니다. 공지된 개별 공연과 지원사업은 해당 회차의 공식 요금이 우선합니다.','These recommended standard fees cover new paid programmes. An advertised event or publicly funded programme follows the price in its own notice.')}</p></div>`;
}
export function pricingTable(c,group) {
  const rows=selection(group);
  if(!rows.length) return '';
  const {t}=c;
  const caption=arts[group] ? c.v(arts[group].name) : services[group] ? c.v(services[group].name) : t('전승 종목','Traditions');
  return `<table class="fee-table"><caption>${escape(caption)} · ${t('기본 금액과 적용 범위','Fees and coverage')}</caption>
  <thead><tr><th scope="col">${t('종목·프로그램','Programme')}</th><th scope="col">${t('1인 관람·체험','Per participant')}</th><th scope="col">${t('단체·초청 1회','Per engagement')}</th><th scope="col">${t('기본 편성·포함 사항','Format and inclusions')}</th></tr></thead>
  <tbody>${rows.map(row=>`<tr><th scope="row"><a href="${escape(inquiry(feeGroup(row.key))+'&offer='+encodeURIComponent(row.key))}">${escape(c.v(row.name))}</a></th><td data-label="${t('1인','Individual')}">${amount(c,row,'admission')}</td><td data-label="${t('단체·초청','Engagement')}">${amount(c,row,'invitation')}</td><td>${note(c,row)}</td></tr>`).join('')}</tbody></table>`;
}
export function terms(c) {
  return `<p class="fee-terms">${c.t('개별 운영 회차는 1인 요금, 단체 전용 회차는 표시된 정원의 단체 요금 한 가지만 적용합니다. 국내 초청은 부산 시내 한 장소·한 회 기준이며 통상 무대·음향·조명은 주최자가 제공합니다. 거리와 지역, 행사 상황에 따라 교통·숙박·추가 회차 등 추가 금액이 붙을 수 있고, 장비·재료 등 추가 품목은 별도 금액입니다. 추가 금액은 항목별로 사전 안내하고 동의 후 진행합니다.','Open sessions use the per-person fee. A private group pays the single engagement fee for the stated capacity. Domestic performance rates cover one session at one Busan venue with stage, lighting and sound supplied by the host. Distance, region and event conditions may add travel, accommodation or extra sessions, and equipment, materials and other extras are charged separately. Every extra is itemised and agreed in advance.')}</p>
    <p class="small" data-feed-status></p>`;
}
export function sectionFees(c,group) {
  return `<section id="fees" class="wrap section-pad fees-section"><p class="overline">${c.t('초청·관람 안내','Admission & invitations')}</p><h2>${c.t('공연·체험 정찰가','Admission, workshop and hosting fees')}</h2>${policy(c)}${pricingTable(c,group)}${terms(c)}<a class="text-link" href="fees.html">${c.t('전체 요금표','All fees')}</a></section>`;
}
