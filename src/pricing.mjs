import { readFileSync } from 'node:fs';
import { arts, services, inquiry } from './catalog.mjs';
import { escape } from './layout.mjs';
import { feeAsOf } from './freshness.mjs';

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

// Plain-text cost answers: the same facts as the fee tables, written as questions people ask.
export function costQuestion(c,key) {
  const row = feeFor(key);
  if (!row || !Number.isInteger(row.invitation)) return [];
  const {t,v} = c, name = v(row.name);
  return [[
    t(`${name} 초청 비용은 얼마인가요?`,`How much does it cost to book ${name}?`),
    t(`${name} 초청은 부산 시내 한 장소·한 회 기준 ${price(c,row.invitation)}입니다. ${v(row.note)} 거리·지역·장비 등에 따라 추가 금액이 붙을 수 있고, 추가 금액은 항목별로 미리 안내한 뒤 동의하셔야 진행합니다.`,
      `Booking ${name} costs ${price(c,row.invitation)} for one session at one Busan venue. ${v(row.note)} Distance, region or equipment can add charges, which are itemised in advance and go ahead only with your agreement.`)
  ]];
}
export function feeQuestions(c) {
  const {t} = c;
  const list = [
    [t('공연 초청 비용에는 무엇이 포함되나요?','What does the booking fee cover?'),
      t('국내 초청은 부산 시내 한 장소·한 회 기준이며 통상 무대·음향·조명은 주최자가 제공합니다.','Domestic performance rates cover one session at one Busan venue. The host normally supplies the stage, lighting and sound.')],
    [t('추가 금액이 붙는 경우가 있나요?','Can extra charges apply?'),
      t('거리와 지역, 행사 상황에 따라 교통·숙박·추가 회차 등 추가 금액이 붙을 수 있고, 장비·재료 등 추가 품목은 별도 금액입니다. 추가 금액은 항목별로 사전 안내하고 동의 후 진행합니다.','Distance, region and event conditions may add travel, accommodation or extra sessions, and equipment or materials are charged separately. Every extra is itemised and agreed in advance.')],
    [t('공지된 개별 공연의 요금도 이 표와 같은가요?','Do advertised single events use these fees?'),
      t('이 표는 새 유료 기획의 기본 편성에 적용하는 권장 정찰가입니다. 공지된 개별 공연과 지원사업은 해당 회차의 공식 요금이 우선합니다.','These recommended standard fees cover new paid programmes. An advertised event or publicly funded programme follows the price in its own notice.')],
    [t('견적을 문의하면 바로 예약되나요?','Does asking for an estimate reserve the date?'),
      t('아니요. 달력에서 날짜를 골라 문의하면 접수번호가 나오고, 사무국이 편성과 요금을 확인해 회신한 뒤 확정합니다.','No. Choose a date on the calendar and send your enquiry to receive a reference number. The office then confirms the format and fee.')],
  ];
  if (feeAsOf) list.push([t('요금은 언제 기준인가요?','When were these fees last updated?'),
    t(`이 페이지의 요금은 협회가 공개한 요금을 ${feeAsOf.replaceAll('-','.')}에 불러와 표시한 값입니다.`,`The fees on this page were read from the association's published prices on ${feeAsOf.replaceAll('-','.')}.`)]);
  return list;
}
