// The performer groups' own page for Songyudang shows: sign in with the login the office issued, post a show and its
// poster, follow bookings and download them. It is not linked from the menus, not in the sitemap and set to noindex.
import { escape } from './layout.mjs';
import { connection, email, phone } from './catalog.mjs';

export function stagePage(version) {
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer">
<meta name="association-api" content="${escape(connection.publicApi)}">
<title>송유당 공연 단체 관리 · 부산민속예술보존협회</title>
<link rel="icon" href="media/symbol.png" type="image/png">
<style>
:root{--ink:#172337;--muted:#485467;--line:#d2dae4;--paper:#f8fafc;--linen:#eef2f6;--jade:#123e48;--action:#354da4;--red:#b3261e;--ok:#1f6b45}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.6 "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;word-break:keep-all}
header{background:var(--jade);color:#fff;padding:1.1rem clamp(1rem,4vw,2.4rem);display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
header p,header h1{margin:0}header p{font-size:.86rem;color:#cfe0e2}header h1{font-size:clamp(1.25rem,3.6vw,1.6rem);letter-spacing:-.03em}
header a{color:#fff;font-size:.9rem}
main{max-width:66rem;margin:0 auto;padding:clamp(1rem,3vw,2rem) clamp(.9rem,3vw,1.6rem) 4rem}
h2{font-size:1.3rem;margin:0 0 .6rem;letter-spacing:-.03em}h3{font-size:1.05rem;margin:0 0 .3rem}p{margin:0 0 .5rem}
.muted{color:var(--muted);font-size:.92rem}
button,input,select,textarea{font:inherit;color:inherit}
button,.button{display:inline-flex;align-items:center;justify-content:center;gap:.3rem;min-height:42px;padding:.45rem 1rem;border:1px solid #9aa9bb;background:#fff;border-radius:8px;cursor:pointer;text-decoration:none;color:var(--ink)}
button:hover,.button:hover{border-color:var(--action)}button:active{transform:translateY(1px)}
button.primary{background:var(--action);border-color:var(--action);color:#fff}button.danger{color:var(--red);border-color:#e0b4b0}
button:disabled{opacity:.55;cursor:default}
input,select,textarea{width:100%;min-height:44px;padding:.5rem .65rem;border:1px solid #aab6c5;border-radius:8px;background:#fff}
textarea{min-height:7rem;resize:vertical}
input:focus-visible,select:focus-visible,textarea:focus-visible,button:focus-visible{outline:3px solid #9db3f0;outline-offset:1px}
label{display:grid;gap:.25rem;font-weight:600;font-size:.93rem}label small{font-weight:400;color:var(--muted)}
.check{display:flex;align-items:center;gap:.5rem;font-weight:500}.check input{width:1.2rem;min-height:1.2rem}
.panel{background:#fff;border:1px solid var(--line);border-radius:14px;padding:clamp(1rem,3vw,1.6rem);margin:0 0 1.2rem}
.login{max-width:28rem;margin:2rem auto}.login form{display:grid;gap:.9rem}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:.9rem}
.bar{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin:0 0 1rem}.bar .grow{flex:1 1 16rem;margin:0}
#status{min-height:1.6rem;font-weight:600;color:var(--jade)}#status.error{color:var(--red)}
.shows{display:grid;gap:1rem}
.show{display:grid;grid-template-columns:7.5rem 1fr;gap:1rem;background:#fff;border:1px solid var(--line);border-radius:14px;padding:1rem}
.show figure{margin:0;aspect-ratio:3/4;background:var(--linen);border-radius:8px;overflow:hidden;display:grid;place-items:center;color:var(--muted);font-size:.8rem;text-align:center}
.show figure img{width:100%;height:100%;object-fit:cover}
.tags{display:flex;flex-wrap:wrap;gap:.35rem;margin:.2rem 0 .5rem}.tags span{font-size:.8rem;padding:.1rem .55rem;border-radius:99px;background:var(--linen)}
.tags .on{background:#dcefe4;color:var(--ok)}.tags .off{background:#f6dedb;color:var(--red)}
.seats{font-variant-numeric:tabular-nums;font-weight:700}.show .bar{margin:.6rem 0 0}
fieldset{border:1px solid var(--line);border-radius:10px;padding:.8rem 1rem;margin:0;display:grid;gap:.7rem}legend{font-weight:700;padding:0 .3rem}
.poster-pick{display:grid;grid-template-columns:8rem 1fr;gap:1rem;align-items:start}
.poster-pick figure{margin:0;aspect-ratio:3/4;background:var(--linen);border-radius:8px;overflow:hidden;display:grid;place-items:center;color:var(--muted);font-size:.8rem}
.poster-pick img{width:100%;height:100%;object-fit:cover}
table{width:100%;border-collapse:collapse;font-size:.92rem}th,td{padding:.55rem .5rem;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}
th{background:var(--linen);font-weight:700;white-space:nowrap}td.num{text-align:right;font-variant-numeric:tabular-nums}
tr.cancelled td{color:#8a94a3;text-decoration:line-through}tr.cancelled td:last-child{text-decoration:none}
.table-wrap{overflow-x:auto;border:1px solid var(--line);border-radius:10px;background:#fff}
.note{font-size:.88rem;color:var(--muted);margin-top:2rem}
[hidden]{display:none!important}
@media (max-width:620px){.show{grid-template-columns:5.2rem 1fr}.poster-pick{grid-template-columns:6rem 1fr}
 table.bookings thead{display:none}table.bookings tr{display:grid;grid-template-columns:1fr auto;gap:.1rem .6rem;padding:.6rem .5rem;border-bottom:1px solid var(--line)}
 table.bookings td{border:0;padding:0}table.bookings td:nth-child(n+3){grid-column:1/-1}}
</style></head><body>
<header><div><p>부산민속예술관 송유당</p><h1>공연 단체 관리</h1></div><a href="theater.html">예매·대관 안내 보기 ↗</a></header>
<main data-stage-admin>
<section class="panel login" id="loginPanel"><h2>단체 로그인</h2>
<p class="muted">협회 사무국에서 받은 아이디와 비밀번호를 입력하세요. 아이디가 없으면 사무국에 요청해 주세요.</p>
<form id="loginForm"><label>아이디<input name="login" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="30" required></label>
<label>비밀번호<input name="password" type="password" autocomplete="current-password" maxlength="64" required></label>
<button class="primary" type="submit">로그인</button><p id="loginStatus" role="status" aria-live="polite"></p></form></section>

<div id="dashboard" hidden>
<div class="bar"><h2 class="grow" id="groupName">공연 관리</h2><button id="refresh" type="button">새로고침</button><button id="passwordOpen" type="button">비밀번호 변경</button><button id="logout" type="button">로그아웃</button></div>
<p id="status" role="status" aria-live="polite"></p>

<section class="panel" id="passwordPanel" hidden><h2>비밀번호 변경</h2>
<form id="passwordForm" class="grid"><label>지금 비밀번호<input name="current" type="password" autocomplete="current-password" maxlength="64" required></label>
<label>새 비밀번호 <small>10자 이상</small><input name="next" type="password" autocomplete="new-password" minlength="10" maxlength="64" required></label>
<label>새 비밀번호 확인<input name="again" type="password" autocomplete="new-password" minlength="10" maxlength="64" required></label>
<div class="bar"><button class="primary" type="submit">변경</button><button type="button" data-close>닫기</button></div></form></section>

<section class="panel" id="editor" hidden><h2 id="editorTitle">공연 등록</h2>
<form id="showForm" novalidate><div class="grid">
<label>공연명<input name="title" maxlength="120" required></label><label>영문 공연명 <small>선택</small><input name="titleEn" maxlength="160"></label>
<label>공연일<input name="date" type="date" required></label><label>시작 시각<input name="time" type="time" required></label>
<label>장소<input name="place" maxlength="80" placeholder="부산민속예술관 송유당"></label>
<label>예매 알림 메일 <small>선택 · 예매가 들어오면 매수만 알려 드립니다</small><input name="notify" type="email" maxlength="120"></label>
<label>전체 좌석 수<input name="capacity" type="number" min="1" max="2000" inputmode="numeric" required></label>
<label>막아 둘 좌석 <small>초대석·음향석 등</small><input name="held" type="number" min="0" max="2000" inputmode="numeric" value="0"></label>
<label>1인 최대 매수<input name="perMax" type="number" min="1" max="20" inputmode="numeric" value="4" required></label>
<label>공개 상태<select name="state"><option>비공개</option><option>공개</option></select></label>
<label>예매<select name="booking"><option>받기</option><option>마감</option></select></label></div>
<label style="margin-top:.9rem">공연 소개<textarea name="about" maxlength="3000"></textarea></label>
<label style="margin-top:.9rem">관람 안내 <small>관람 연령, 입장 시각, 주차 등</small><textarea name="guide" maxlength="600" style="min-height:4.5rem"></textarea></label>
<fieldset style="margin-top:.9rem"><legend>포스터와 첫 화면 배너</legend>
<div class="poster-pick"><figure id="posterPreview">포스터 없음</figure><div style="display:grid;gap:.6rem">
<label>포스터 이미지 <small>JPG·PNG, 올릴 때 자동으로 줄여 저장합니다</small><input id="posterFile" type="file" accept="image/jpeg,image/png,image/webp"></label>
<button type="button" id="posterClear" class="danger">포스터 빼기</button>
<label class="check"><input name="banner" type="checkbox" value="예">홈페이지 첫 화면 배너에 올리기 <small>(공개 상태일 때만)</small></label></div></div></fieldset>
<div class="bar" style="margin-top:1rem"><button class="primary" type="submit">저장</button><button type="button" data-close>닫기</button></div></form></section>

<section id="bookingsPanel" class="panel" hidden><div class="bar"><h2 class="grow" id="bookingsTitle">예매 명단</h2><button id="csv" type="button">CSV 내려받기</button><button type="button" data-close>닫기</button></div>
<p class="muted" id="bookingsSummary"></p><div class="table-wrap"><table class="bookings"><thead><tr><th>예매번호</th><th>매수</th><th>이름</th><th>연락처</th><th>신청 시각</th><th>상태</th><th></th></tr></thead><tbody id="bookingRows"></tbody></table></div>
<p class="muted" style="margin-top:.6rem">관객 이름과 연락처는 이 공연의 입장 확인에만 쓰세요. 공연일로부터 30일이 지나면 명단은 자동으로 지워집니다.</p></section>

<div class="bar"><h2 class="grow">우리 단체 공연</h2><button id="newShow" class="primary" type="button">새 공연 등록</button></div>
<div class="shows" id="shows"></div>
</div>
<p class="note">문의: 부산민속예술보존협회 ${escape(phone)} · ${escape(email)}</p>
</main>
<script src="stage-app.js?v=${escape(version)}" defer></script>
</body></html>
`;
}
