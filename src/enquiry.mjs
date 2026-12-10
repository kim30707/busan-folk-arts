import { arts, level, org, email, tel, phone } from './catalog.mjs';
import { escape, button, crumbs, heading, photo } from './layout.mjs';
import { calendarPanel } from './calendar-panel.mjs';
import { trails } from './routes.mjs';
import { activities, basketItems, compositions, targetOrder, targets } from './offer.mjs';

// 공연·교육·체험 문의: a basket the association asked for (December 2026). The date calendar comes first (the
// office asked for that on 10 December 2026) and every #basket link lands on it; then pick the audience and its
// format, add performances, activities and classes, then the time, group size, budget and anything else. The browser
// (src/connection.js) writes the basket into the message, so the enquiry sheet keeps its columns.
export function enquiries(c,venueDates) {
 const {t,v}=c;
 const items=basketItems(arts);
 const catalogue={
   items:Object.fromEntries(items.map(item=>[item.key,{name:v(item.name),kind:item.kind}])),
   targets:Object.fromEntries(targetOrder.map(key=>[key,{name:v(targets[key].name),formats:Object.fromEntries(targets[key].formats.map(([fk,name])=>[fk,v(name)]))}])),
 };
 const field=(label,input,full=false)=>`<label class="field ${full?'full':''}"><span>${escape(label)}</span>${input}</label>`;
 // Step 2 reads like a delivery-app menu (the association asked for this, December 2026): name and a short description on
 // the left, a photograph with a round add button on the right, and no prices. Each row is still a checkbox, so the
 // basket script is unchanged. Activities and classes have no photographs of their own yet, so they borrow a
 // performance photograph of their tradition.
 const pictures={'show.yaryu':'mask-play','show.hakchum':'crane','show.jisinbalgi':'village','show.gomu':'drum-yard','show.hallyangchum':'fan-close',
   'try.instrument':'musicians','try.costume':'drum-2026','try.mask':'mask','try.fan':'fan','try.jokduri':'drum','try.gat':'crane-line','try.sotdae':'village-2026','try.papertoy':'mask-yard',
   'learn.yaryu':'mask-2026','learn.hakchum':'crane-above','learn.jisinbalgi':'village-drums','learn.gomu':'hall','learn.hallyangchum':'fan-above'};
 const row=(key,name,desc,tags,after='')=>`<div class="menu-cell"><label class="menu-item"><input type="checkbox" value="${escape(key)}" data-basket-item>
   <span class="menu-copy"><span class="menu-tags">${tags.map(([label,kind=''])=>`<small${kind?` class="${kind}"`:''}>${escape(label)}</small>`).join('')}</span><strong>${escape(name)}</strong><span class="menu-desc">${escape(desc)}</span><span class="menu-state" aria-hidden="true">${t('담았어요','Added')}</span></span>
   <span class="menu-photo">${photo(c,pictures[key],{sizes:'112px',decorative:true})}<span class="menu-plus" aria-hidden="true"></span></span></label>${after}</div>`;
 const artNames=list=>list.length===5?t('다섯 종목 모두','All five traditions'):list.map(a=>v(arts[a].name)).join(' · ');
 const shows=Object.entries(arts).map(([key,art])=>{
   const set=compositions[key];
   const acts=set.pick?`<div class="menu-options"><span>${t('과장만 골라 담기','Or choose single acts')}</span>${set.parts.map(([pk,name])=>`<label class="menu-option"><input type="checkbox" value="show.${key}.${pk}" data-basket-item><span>${escape(v(name))}</span></label>`).join('')}</div>`:'';
   return row('show.'+key,v(art.name)+' '+t('공연','performance'),v(set.lead),[[v(art.kind)],[v(level(key))]],acts);
 }).join('');
 const tries=activities.map(item=>row(item.key,v(item.name),v(item.desc),[...(item.kids?[[t('유아추천','Good for young children'),'kid']]:[]),[artNames(item.arts)]])).join('');
 const lessons=items.filter(item=>item.kind==='learn').map(item=>row(item.key,v(item.name),v(item.desc),[[t('교육','Class')],[artNames(item.arts)]])).join('');
 const group=(id,title,line,rows)=>`<div class="menu-group" id="menu-${id}" role="group" aria-labelledby="menu-${id}-title"><h3 id="menu-${id}-title">${title}</h3><p class="menu-sub">${line}</p><div class="menu-list">${rows}</div></div>`;
 const choices=targetOrder.map(key=>`<label class="target-choice"><input type="radio" name="program" value="${key}"><span>${escape(v(targets[key].name))}</span></label>`).join('')+
   `<label class="target-choice"><input type="radio" name="program" value="general"><span>${t('기타·일반 문의','Other')}</span></label>`;
 const formats=targetOrder.map(key=>`<fieldset class="format-choices" data-format-for="${key}" hidden><legend>${escape(v(targets[key].name))} · ${t('진행 형태','Format')}</legend>${targets[key].formats.map(([fk,name,line])=>
   `<label class="format-choice"><input type="radio" name="format" value="${fk}"><span><strong>${escape(v(name))}</strong><small>${escape(v(line))}</small></span></label>`).join('')}</fieldset>`).join('');
 const cart='<svg class="cart-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2.3l2.2 10.3a1.5 1.5 0 0 0 1.5 1.2h8.1a1.5 1.5 0 0 0 1.5-1.2L20 7.2H6.1"/><circle cx="9.6" cy="19.4" r="1.4"/><circle cx="16.8" cy="19.4" r="1.4"/></svg>';
 const step=(n,title,body,id='')=>`<section class="basket-step"${id?` id="${id}"`:''}><h2><span class="step-no" aria-hidden="true">${n}</span>${title}</h2>${body}</section>`;
 return `<section class="portal-title"><div class="wrap">${crumbs(c)}<p class="overline">${escape(v(org))}</p><h1>${heading(c)}</h1><p>${t('동래 전통공연 섭외와 체험·교육, 단체관람 문의를 한곳에서 받습니다. 공연, 체험, 교육을 장바구니처럼 골라 담고 시간·인원·예산을 적어 보내 주세요. 사무국이 가능한 구성과 일정, 비용 견적을 회신합니다.','Pick performances, activities and classes like a basket, add the time, group size and budget, and the office will reply with a programme and dates.')}</p></div></section>
 <section class="wrap enquiry-layout basket-layout section-pad"><div>
 <noscript><p>${t('온라인 접수에는 자바스크립트가 필요합니다. 사무국 전화 또는 이메일로도 문의할 수 있습니다.','Enable JavaScript to use the form, or contact the office by phone or email.')}</p></noscript>
 <form id="inquiry-form" hidden>
 <script id="basket-catalogue" type="application/json">${JSON.stringify(catalogue).replace(/</g,'\\u003c')}</script>
 <div class="basket-first" id="basket">
 ${calendarPanel(c,venueDates)}</div>
 ${step(1,t('누구를 위한 자리인가요?','Who is it for?'),`<div class="target-choices">${choices}</div>${formats}`)}
 ${step(2,t('공연·체험·교육 담기','Add performances, activities and classes'),`<p class="basket-help">${t('여러 개를 함께 담을 수 있습니다.','Choose as many as you like.')} <a href="programs.html">${t('프로그램 설명 보기','Read about each programme')} ↗</a></p>
   <nav class="menu-tabs" data-menu-tabs aria-label="${t('프로그램 종류','Programme types')}"><a href="#menu-show">${t('공연','Performances')}</a><a href="#menu-try">${t('체험','Activities')}</a><a href="#menu-learn">${t('교육','Classes')}</a><a class="menu-cart" href="#basket-title">${cart}${t('장바구니','Basket')} <span data-basket-count>0</span></a></nav>
   ${group('show',t('공연','Performances'),t('다섯 종목의 공연입니다. 동래야류는 과장만 골라 담을 수도 있습니다.','Five performances. Dongnae Yaryu can also be booked act by act.'),shows)}
   ${group('try',t('체험','Activities'),t('직접 해 보는 체험 8가지입니다. ‘유아추천’은 유아·저학년에게 알맞습니다.','Eight hands-on activities. “Good for young children” suits pre-school and early-years groups.'),tries)}
   ${group('learn',t('교육','Classes'),t('종목별 기본 춤사위와 장단을 배웁니다.','Learn the basic movements and rhythms of each tradition.'),lessons)}`)}
 ${step(3,t('시간·인원·예산','Time, group size and budget'),`<div class="form-grid">
   ${field(t('진행 시간','Time available'),`<input name="duration" maxlength="40" placeholder="${t('예: 40분','e.g. 40 minutes')}">`)}
   ${field(t('인원','Group size'),`<input name="attendees" maxlength="45" placeholder="${t('예: 고등학생 200명','e.g. 200 high-school students')}">`)}
   ${field(t('예산','Budget'),`<input name="budget" maxlength="45" placeholder="${t('예: 200만원 또는 미정','e.g. a range, or not set')}">`)}
   ${field(t('공연 지역','Region'),`<select name="region"><option value="">${t('선택하세요','Choose')}</option><option value="busan">${t('부산 시내','Within Busan')}</option><option value="korea">${t('부산 밖 국내','Elsewhere in Korea')}</option><option value="abroad">${t('해외','Overseas')}</option></select>`)}
   <label class="field-check"><input type="checkbox" name="gear" value="1">${t('무대·음향·조명 등 장비가 필요해요','We need stage, sound or lighting equipment')}</label>
   ${field(t('기타 요청 사항','Anything else'),`<textarea name="details" rows="4" maxlength="400" placeholder="${t('행사 목적, 진행 순서, 바라는 점을 적어 주세요.','The occasion, the running order and anything you would like.')}"></textarea>`,true)}</div>
   <p class="small">${t('시간과 인원은 사무국과 협의하여 진행 가능합니다.','Time and group size are agreed with the office.')}</p>`)}
 ${step(4,t('연락처','Your details'),`<div class="form-grid">
   ${field(t('기관·단체명','Organisation or group'),'<input name="organization" autocomplete="organization" maxlength="120">')}
   ${field(t('장소 (행사장·주소)','Venue or address'),'<input name="place" maxlength="120">')}
   ${field(t('함께 둘러볼 코스','Local itinerary'),`<select name="route"><option value="">${t('선택 사항','Optional')}</option>${trails.map(([key,ko,en])=>`<option value="${key}">${escape(t(ko,en))}</option>`).join('')}</select>`)}
   ${field(t('회신 이메일 (필수)','Reply email (required)'),'<input name="reply" type="email" autocomplete="email" maxlength="160" required>',true)}</div>
 <label class="honey" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
 <p class="small">${t('회신 이메일·문의 내용은 답변과 일정 협의를 위해 협회 사무국 메일로 전달되며, 접수 자료는 90일간 보관합니다. 참가자 명단은 적지 않으셔도 됩니다.','Your email and enquiry are sent to the association office mailbox for a reply and scheduling, and the record is kept for 90 days. Participant names are unnecessary.')}</p>
 <label class="consent"><input name="consent" type="checkbox" required>${t('문의 개인정보 수집·이용에 동의합니다 (필수).','I agree to the use of my information for this enquiry (required).')}</label>
 <a class="text-link" href="privacy.html">${t('개인정보 안내 보기','Read the privacy notice')}</a>
 <div class="actions"><button type="submit" class="button vermilion">${t('문의 접수하기','Send enquiry')}</button></div><div id="submit-result" class="form-status" role="status" tabindex="-1"></div>`,'enquiry-contact')}</form>
 <div class="basket-bar" data-basket-bar hidden><a class="basket-bar-open" href="#basket-title"><span class="basket-bar-ico">${cart}<span class="basket-count" data-basket-count>0</span></span><span class="basket-bar-text"><b>${t('담은 프로그램','In your basket')}</b><span data-basket-names></span></span></a><a class="button vermilion basket-bar-go" href="#enquiry-contact">${t('문의 보내기','Send enquiry')}</a></div></div>
 <aside class="basket-panel" aria-labelledby="basket-title"><div class="basket-sticky"><div class="basket-card">
 <h2 id="basket-title">${cart}${t('문의 장바구니','Enquiry basket')} <span class="basket-count" data-basket-count>0</span></h2>
 <p class="basket-target" data-basket-target>${t('대상을 골라 주세요.','Choose an audience.')}</p>
 <ul class="basket-list" data-basket-list></ul><p class="small" data-basket-empty>${t('아직 담은 프로그램이 없습니다.','Nothing added yet.')}</p>
 <a class="button vermilion basket-go" href="#enquiry-contact">${t('연락처 적고 보내기','Add your details and send')} ↓</a></div>
 <div class="note-panel visit-contact"><h3>${t('협회 사무국 전화번호·이메일','Association office')}</h3><a href="${tel}">${t(phone,'+82 51 555 0092')}</a><a href="mailto:${email}">${email}</a>
 <p>${t('초청 절차: 문의 접수 → 사무국과 일정·인원·구성 확인 → 비용 안내 → 출연 확정.','How it works: send your enquiry, confirm dates, group size and programme with the office, receive the costs, then the booking is confirmed.')}</p>
 <div class="trade-note"><h3>${t('여행사이신가요?','Travel agency?')}</h3><p>${t('여행사 전용 단가와 홍보자료는 파트너 신청 후 승인되면 볼 수 있습니다.','Partner rates and promotional material are available once your partner application is approved.')}</p>${button('partners.html',t('여행사 파트너 신청','Apply as a partner'),'outline')}</div></div></div></aside></section>`;
}
