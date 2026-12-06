import { arts, info, level, inquiry, media } from './catalog.mjs';
import { button, crumbs, escape, photo } from './layout.mjs';
import { feeFor, amount, note } from './pricing.mjs';

const guides={
  yaryu:[['네 과장으로 읽는 동래야류','Four acts of Dongnae Yaryu'],['문둥이','양반','영노','할미·영감'],['Mundungi','Yangban','Yeongno','Halmi & Yeonggam'],'#873b28'],
  hakchum:[['학의 몸짓을 따라가는 시선','Following the crane’s movement'],['한 발로 서기','날개처럼 펴기','소매 거두기'],['Balancing','Spreading wings','Folding sleeves'],'#2e6158'],
  jisinbalgi:[['풍물패와 함께 옮겨 가는 마당','Following the village procession'],['마을의 안녕','집으로 이동','집안의 축원'],['Village rite','Procession','Household blessing'],'#635126'],
  gomu:[['중앙의 북과 여덟 무원','The drum and its eight dancers'],['큰북','무원 네 쌍','둘러서는 춤'],['Central drum','Four pairs','Circling the drum'],'#8b3e41'],
  hallyangchum:[['부채 끝에서 보이는 호흡','Reading the arc of the fan'],['거두기','펼치기','머무르기'],['Gather','Open','Pause'],'#43567a'],
};
const masks=`<g stroke="currentColor" stroke-width="3" fill="none">${[57,147,237,327].map((x,i)=>`<g transform="translate(${x} 64) rotate(${i%2?5:-6})"><path fill="#f6e7cc" d="M-25-25 Q0-38 24-23 Q30 7 6 28 Q-5 36-22 10Z"/><path d="M-17-6 Q-12-12-5-7 M3-7 Q10-14 16-8 M-2-6l-3 13 8-1 M-10 14 Q1 ${i%2?8:23} 12 13"/></g>`).join('')}</g>`;
const wings=`<g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M26 83Q64 38 99 71Q119 83 130 51 M132 70Q165 28 196 59Q214 77 247 41 M262 72Q286 25 314 54Q335 73 359 48"/><path d="M28 91Q66 59 97 81 M137 80Q170 43 194 69 M266 82Q286 47 311 65" opacity=".5"/></g>`;
const homes=`<g stroke="currentColor" stroke-width="3" fill="#f5e9d1">${[60,188,317].map((x,i)=>`<g transform="translate(${x} 70)"><path d="M-24-3L0-26 24-3 M-18-7V19H17V-7 M-5 19V5H5V19"/></g>`).join('')}<path d="M86 76q36-24 76 0m53 0q37 23 75 0" fill="none" stroke-dasharray="4 6"/></g>`;
const drum=`<g fill="none" stroke="currentColor" stroke-width="3"><ellipse cx="190" cy="67" rx="88" ry="42" stroke-dasharray="3 6"/><circle cx="190" cy="67" r="24" fill="#f4d4a8"/><circle cx="190" cy="67" r="17"/>${Array.from({length:8},(_,i)=>`<circle cx="${190+88*Math.cos(i*Math.PI/4)}" cy="${67+42*Math.sin(i*Math.PI/4)}" r="6" fill="currentColor"/>`).join('')}</g>`;
const fan=`<g stroke="currentColor" stroke-width="2.5" fill="none"><path d="M190 110L102 65Q177-25 280 56L190 110Z" fill="#e1e6ec"/>${[[112,53],[130,39],[149,30],[171,24],[193,22],[214,25],[238,33],[261,43]].map(([x,y])=>`<path d="M190 110L${x} ${y}"/>`).join('')}<circle cx="190" cy="110" r="4" fill="currentColor"/></g>`;
const illustrations={yaryu:masks,hakchum:wings,jisinbalgi:homes,gomu:drum,hallyangchum:fan};
export function artIntro(c) {
  const {slug,t,v}=c, art=arts[slug], item=c.data.heritage[slug], fee=feeFor(slug);
  return `<div class="exhibit-intro" style="--art-color:${guides[slug][3]}"><div class="wrap">${crumbs(c)}<div class="exhibit-grid">
    <figure class="art-poster">${photo(c,art.photos[0],{high:true,sizes:'(max-width: 740px) 90vw, 42vw'})}<figcaption><span>${t('동래의 전승예술','Living arts of Dongnae')}</span><strong>${escape(v(art.name))}</strong><small>${escape(v(art.kind))}</small></figcaption></figure>
    <div class="exhibit-copy"><p class="overline">${escape(v(level(slug)))} · ${escape(v(art.kind))}</p><h1>${escape(v(art.name))}</h1><p class="intro-lead">${escape(item.lead)}</p>
    <dl class="facts"><div><dt>${t('전승 지역','Origin')}</dt><dd>${t('부산광역시 동래','Dongnae, Busan')}</dd></div><div><dt>${t('유료 관람 기준','Standard admission')}</dt><dd>${amount(c,fee,'admission')} / ${t('1인','person')}</dd></div><div><dt>${t('초청 정찰가','Presenter fee')}</dt><dd>${amount(c,fee,'invitation')} / ${t('1회','engagement')}</dd></div><div><dt>${t('초청 기본형','Standard format')}</dt><dd>${note(c,fee)}</dd></div></dl>
    <div class="actions">${button(inquiry(slug),t('이 공연 초청 문의','Invite this performance'),'vermilion')}${button('#watch',t('공연 영상 보기','Watch performance'),'outline')}</div>
    <p class="small">${t('공개 공연의 일시·장소·관람료는 회차별 공지를 확인해 주세요.','Check the individual notice for dates, venues and ticket prices of public events.')}</p></div></div></div></div>
    <nav class="jump-bar" aria-label="${t('공연 상세 목차','On this page')}"><div class="wrap">${[['overview',t('작품 소개','Overview')],['visual',t('관람 도해','Visual guide')],['gallery',t('공연 사진','Gallery')],['watch',t('영상','Film')],['fees',t('초청·관람료','Fees')]].map(([id,label])=>`<a href="#${id}">${label}</a>`).join('')}</div></nav>`;
}
export function artGuide(c) {
  const [label,ko,en,color]=guides[c.slug];
  return `<section class="visual-guide" id="visual" style="--art-color:${color}"><div class="wrap guide-grid"><div><p class="overline">${c.t('관람 도해','Illustrated viewing guide')}</p><h2>${escape(c.v(label))}</h2><p>${escape(c.v(arts[c.slug].line))}</p><a class="text-link" href="${escape(info(arts[c.slug].intro))}">${c.t('협회 종목 자료','Association reference')}</a></div>
  <figure><svg viewBox="0 0 380 135" aria-hidden="true" focusable="false">${illustrations[c.slug]}</svg><figcaption>${c.t(ko,en).map(v=>`<span>${escape(v)}</span>`).join('')}</figcaption></figure></div></section>`;
}

