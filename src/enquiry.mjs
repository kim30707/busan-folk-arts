import { arts, org, email, tel, phone } from './catalog.mjs';
import { escape, button, crumbs, heading } from './layout.mjs';
import { calendarPanel } from './calendar-panel.mjs';
import { trails } from './routes.mjs';
import { activities, basketItems, compositions, targetOrder, targets } from './offer.mjs';

// 공연·교육·체험 문의: a basket the association asked for (December 2026). Pick the audience and its format, add
// performances, activities and classes, then the time, group size, budget and anything else. The browser
// (src/connection.js) writes the basket into the message, so the enquiry sheet keeps its columns.
export function enquiries(c,venueDates) {
 const {t,v}=c;
 const items=basketItems(arts);
 const catalogue={
   items:Object.fromEntries(items.map(item=>[item.key,{name:v(item.name),kind:item.kind}])),
   targets:Object.fromEntries(targetOrder.map(key=>[key,{name:v(targets[key].name),formats:Object.fromEntries(targets[key].formats.map(([fk,name])=>[fk,v(name)]))}])),
 };
 const field=(label,input,full=false)=>`<label class="field ${full?'full':''}"><span>${escape(label)}</span>${input}</label>`;
 const box=(key,label,extra='')=>`<label class="basket-check"><input type="checkbox" value="${escape(key)}" data-basket-item><span>${label}</span>${extra}</label>`;
 const shows=Object.entries(arts).map(([key,art])=>{
   const set=compositions[key];
   return `<div class="basket-show">${box('show.'+key,escape(v(art.name))+' '+t('공연','performance'))}${set.pick?`<div class="basket-parts">${set.parts.map(([pk,name])=>box('show.'+key+'.'+pk,escape(v(name)))).join('')}</div>`:''}</div>`;
 }).join('');
 const tries=activities.map(item=>box(item.key,escape(v(item.name)),item.kids?`<small class="kid-badge">${t('유아추천','Kids')}</small>`:'')).join('');
 const lessons=items.filter(item=>item.kind==='learn').map(item=>box(item.key,escape(v(item.name)))).join('');
 const choices=targetOrder.map(key=>`<label class="target-choice"><input type="radio" name="program" value="${key}"><span>${escape(v(targets[key].name))}</span></label>`).join('')+
   `<label class="target-choice"><input type="radio" name="program" value="general"><span>${t('기타·일반 문의','Other')}</span></label>`;
 const formats=targetOrder.map(key=>`<fieldset class="format-choices" data-format-for="${key}" hidden><legend>${escape(v(targets[key].name))} · ${t('진행 형태','Format')}</legend>${targets[key].formats.map(([fk,name,line])=>
   `<label class="format-choice"><input type="radio" name="format" value="${fk}"><span><strong>${escape(v(name))}</strong><small>${escape(v(line))}</small></span></label>`).join('')}</fieldset>`).join('');
 const step=(n,title,body,id='')=>`<section class="basket-step"${id?` id="${id}"`:''}><h2><span class="step-no" aria-hidden="true">${n}</span>${title}</h2>${body}</section>`;
 return `<section class="portal-title"><div class="wrap">${crumbs(c)}<p class="overline">${escape(v(org))}</p><h1>${heading(c)}</h1><p>${t('공연, 체험, 교육을 장바구니처럼 골라 담고 시간·인원·예산을 적어 보내 주세요. 사무국이 가능한 구성과 일정을 회신합니다.','Pick performances, activities and classes like a basket, add the time, group size and budget, and the office will reply with a programme and dates.')}</p></div></section>
 <section class="wrap enquiry-layout basket-layout section-pad"><div>
 <noscript><p>${t('온라인 접수에는 자바스크립트가 필요합니다. 사무국 전화 또는 이메일로도 문의할 수 있습니다.','Enable JavaScript to use the form, or contact the office by phone or email.')}</p></noscript>
 <form id="inquiry-form" hidden>
 <script id="basket-catalogue" type="application/json">${JSON.stringify(catalogue).replace(/</g,'\\u003c')}</script>
 ${step(1,t('누구를 위한 자리인가요?','Who is it for?'),`<div class="target-choices">${choices}</div>${formats}`,'basket')}
 ${step(2,t('공연·체험·교육 담기','Add performances, activities and classes'),`<p class="basket-help">${t('여러 개를 함께 담을 수 있습니다.','Choose as many as you like.')} <a href="programs.html">${t('프로그램 설명 보기','Read about each programme')} ↗</a></p>
   <div class="basket-groups"><fieldset><legend>${t('공연','Performances')}</legend>${shows}</fieldset><fieldset><legend>${t('체험','Activities')}</legend>${tries}</fieldset><fieldset><legend>${t('교육','Classes')}</legend>${lessons}</fieldset></div>`)}
 ${step(3,t('시간·인원·예산','Time, group size and budget'),`<div class="form-grid">
   ${field(t('진행 시간','Time available'),`<input name="duration" maxlength="40" placeholder="${t('예: 40분','e.g. 40 minutes')}">`)}
   ${field(t('인원','Group size'),`<input name="attendees" maxlength="45" placeholder="${t('예: 고등학생 200명','e.g. 200 high-school students')}">`)}
   ${field(t('예산','Budget'),`<input name="budget" maxlength="45" placeholder="${t('예: 200만원 또는 미정','e.g. a range, or not set')}">`)}
   ${field(t('공연 지역','Region'),`<select name="region"><option value="">${t('선택하세요','Choose')}</option><option value="busan">${t('부산 시내','Within Busan')}</option><option value="korea">${t('부산 밖 국내','Elsewhere in Korea')}</option><option value="abroad">${t('해외','Overseas')}</option></select>`)}
   <label class="field-check"><input type="checkbox" name="gear" value="1">${t('무대·음향·조명 등 장비가 필요해요','We need stage, sound or lighting equipment')}</label>
   ${field(t('기타 요청 사항','Anything else'),`<textarea name="details" rows="4" maxlength="400" placeholder="${t('행사 목적, 진행 순서, 바라는 점을 적어 주세요.','The occasion, the running order and anything you would like.')}"></textarea>`,true)}</div>
   <p class="small">${t('시간과 인원은 사무국과 협의하여 진행 가능합니다.','Time and group size are agreed with the office.')}</p>`)}
 ${calendarPanel(c,venueDates)}
 ${step(4,t('연락처','Your details'),`<div class="form-grid">
   ${field(t('기관·단체명','Organisation or group'),'<input name="organization" autocomplete="organization" maxlength="120">')}
   ${field(t('장소 (행사장·주소)','Venue or address'),'<input name="place" maxlength="120">')}
   ${field(t('함께 둘러볼 코스','Local itinerary'),`<select name="route"><option value="">${t('선택 사항','Optional')}</option>${trails.map(([key,ko,en])=>`<option value="${key}">${escape(t(ko,en))}</option>`).join('')}</select>`)}
   ${field(t('회신 이메일 (필수)','Reply email (required)'),'<input name="reply" type="email" autocomplete="email" maxlength="160" required>',true)}</div>
 <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
 <p class="small">${t('회신 이메일·문의 내용은 답변과 일정 협의를 위해 협회 사무국 메일로 전달되며, 접수 자료는 90일간 보관합니다. 참가자 명단은 적지 않으셔도 됩니다.','Your email and enquiry are sent to the association office mailbox for a reply and scheduling, and the record is kept for 90 days. Participant names are unnecessary.')}</p>
 <label class="consent"><input name="consent" type="checkbox" required>${t('문의 개인정보 수집·이용에 동의합니다 (필수).','I agree to the use of my information for this enquiry (required).')}</label>
 <a class="text-link" href="privacy.html">${t('개인정보 안내 보기','Read the privacy notice')}</a>
 <div class="actions"><button type="submit" class="button vermilion">${t('문의 접수하기','Send enquiry')}</button></div><div id="submit-result" class="form-status" role="status" tabindex="-1"></div>`,'enquiry-contact')}</form></div>
 <aside class="basket-panel" aria-labelledby="basket-title"><div class="basket-sticky">
 <h2 id="basket-title">${t('문의 장바구니','Enquiry basket')} <span class="basket-count" data-basket-count>0</span></h2>
 <p class="basket-target" data-basket-target>${t('대상을 골라 주세요.','Choose an audience.')}</p>
 <ul class="basket-list" data-basket-list></ul><p class="small" data-basket-empty>${t('아직 담은 프로그램이 없습니다.','Nothing added yet.')}</p>
 <a class="button vermilion basket-go" href="#enquiry-contact">${t('연락처 적고 보내기','Add your details and send')} ↓</a>
 <div class="note-panel visit-contact"><h3>${t('협회 사무국','Association office')}</h3><a href="${tel}">${t(phone,'+82 51 555 0092')}</a><a href="mailto:${email}">${email}</a>
 <p>${t('문의 접수 후 사무국과 일정·인원·구성을 확인합니다.','The office will confirm dates, group size and programme.')}</p>
 <div class="trade-note"><h3>${t('여행사이신가요?','Travel agency?')}</h3><p>${t('여행사 전용 단가와 홍보자료는 파트너 신청 후 승인되면 볼 수 있습니다.','Partner rates and promotional material are available once your partner application is approved.')}</p>${button('partners.html',t('여행사 파트너 신청','Apply as a partner'),'outline')}</div></div></div></aside></section>`;
}
