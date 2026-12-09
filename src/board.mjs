// The promotion status board (board.html): a Korean office page, opened with the office password, that shows how
// many people reach the site and from where, the enquiries that came in, the search phrases to check on each
// search engine and AI, and the promotions the office posted. It is never indexed and is not in the sitemap.
import { arts, connection, official, services } from './catalog.mjs';
import { context, escape, heading } from './layout.mjs';
import { searchTerms, sourceKinds } from './search-terms.mjs';

const extraPages = ['index', 'about', 'news', 'traditions', 'programs', 'films', 'theater', 'rental', 'visit', 'inquire', 'routes', 'partners', 'privacy', 'show'];

export function boardPage(site, coverage) {
  const c = context('ko', 'board');
  const slugs = [...new Set([...extraPages, ...Object.keys(arts), ...Object.keys(services)])];
  const label = slug => slug === 'index' ? '첫 화면' : slug === 'show' ? '공연 상세' : heading(context('ko', slug));
  const pages = Object.fromEntries(slugs.map(slug => [slug, label(slug)]));
  const programs = { general: '일반 문의', rental: '송유당 대관', visit: '방문·관람', ...Object.fromEntries([...Object.keys(arts), ...Object.keys(services)].map(k => [k, label(k)])) };
  const linkPages = ['index', 'theater', 'rental', ...Object.keys(services), ...Object.keys(arts), 'films', 'visit', 'inquire'].map(slug => [slug, pages[slug]]);
  const data = { site, api: connection.publicApi, official, pages, programs, terms: searchTerms, coverage, sources: sourceKinds, linkPages };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  const consoles = [
    ['구글 서치 콘솔', 'https://search.google.com/search-console', '구글 검색에 등록된 페이지 수, 사람들이 검색한 말과 노출·클릭 수를 봅니다. 사이트맵을 내고, 새 페이지는 "URL 검사 → 색인 생성 요청"으로 빨리 알립니다.'],
    ['네이버 서치어드바이저', 'https://searchadvisor.naver.com/console/site', '네이버 검색 반영 현황과 검색어별 노출·클릭을 봅니다. 사이트맵과 RSS를 내고 "웹 페이지 수집"으로 새 페이지를 알립니다.'],
    ['빙 웹마스터 도구', 'https://www.bing.com/webmasters', '빙과 빙을 쓰는 AI 답변(코파일럿 등)에 페이지를 알립니다. 홈페이지가 바뀌면 IndexNow로 자동으로 알립니다.'],
    ['다음 검색 등록', 'https://register.search.daum.net/index.daum', '다음(카카오) 검색에 사이트를 등록합니다. 등록 결과는 메일로 옵니다.'],
  ];
  const files = [['사이트맵', 'sitemap.xml'], ['RSS(새 글 알림)', 'rss.xml'], ['AI용 요약', 'llms.txt']];
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#142b50">
<title>홍보 상황판 | 부산민속예술보존협회</title>
<link rel="icon" href="${c.asset('media/symbol.png')}" type="image/png">
<link rel="stylesheet" href="${c.asset('board.css')}"><script defer src="${c.asset('board.js')}"></script>
<script type="application/json" id="board-data">${json}</script>
</head><body>
<header class="board-head"><div><p>부산민속예술보존협회</p><h1>홍보 상황판</h1></div>
<nav class="board-links" aria-label="바로가기"><a href="admin.html">관리자 화면</a><a href="./" target="_blank" rel="noopener">홈페이지 보기 ↗</a><button type="button" id="signOut" hidden>로그아웃</button></nav></header>
<main>
<form id="boardLogin" class="board-card login" novalidate>
  <h2>관리자 로그인</h2><p>홈페이지 관리자 비밀번호로 상황판을 엽니다.</p>
  <label for="boardPassword">관리자 비밀번호</label><input id="boardPassword" type="password" autocomplete="current-password" maxlength="128" required>
  <button type="submit" class="primary">상황판 열기</button><p id="loginStatus" role="status" aria-live="polite"></p>
</form>
<div id="board" hidden>
<nav class="board-tabs" aria-label="상황판 목차"><a href="#traffic">유입 현황</a><a href="#enquiries">문의</a><a href="#search">검색어 점검</a><a href="#promo">홍보 링크·기록</a><a href="#register">검색 등록</a></nav>
<p id="boardStatus" class="board-status" role="status" aria-live="polite"></p>

<section id="traffic" aria-labelledby="trafficTitle">
  <div class="board-bar"><h2 id="trafficTitle">유입 현황</h2>
    <div class="periods" role="group" aria-label="기간"><button type="button" data-days="7">7일</button><button type="button" data-days="30" aria-pressed="true">30일</button><button type="button" data-days="90">90일</button><button type="button" data-days="365">1년</button></div>
    <button type="button" id="reload" class="quiet">새로 고침</button></div>
  <p class="board-note" id="periodLine"></p>
  <div class="tiles" id="tiles"></div>
  <figure class="board-card chart"><figcaption id="chartTitle">하루 방문 수</figcaption><div id="dailyChart" class="daily"></div>
    <details><summary>표로 보기</summary><div class="table-wrap"><table id="dailyTable"></table></div></details></figure>
  <div class="pair">
    <div class="board-card"><h3>어디서 들어왔나요</h3><p class="board-note">방문은 홈페이지에 처음 들어온 횟수, 보기는 그 방문에서 연 페이지 수입니다.</p><div class="table-wrap"><table id="sourceTable"></table></div></div>
    <div class="board-card"><h3>들어온 사이트</h3><p class="board-note">검색 사이트, 블로그, AI 답변 등 방문자가 링크를 누른 곳입니다.</p><div class="table-wrap"><table id="siteTable"></table></div></div>
  </div>
  <div class="pair">
    <div class="board-card"><h3>많이 본 페이지</h3><div class="table-wrap"><table id="pageTable"></table></div></div>
    <div class="board-card"><h3>홍보 링크 성과</h3><p class="board-note">아래 "홍보 링크 만들기"로 만든 링크로 들어온 방문입니다.</p><div class="table-wrap"><table id="campaignTable"></table></div>
      <h3>기기와 언어</h3><p id="deviceLine"></p></div>
  </div>
</section>

<section id="enquiries" aria-labelledby="enquiryTitle">
  <div class="board-bar"><h2 id="enquiryTitle">문의 현황</h2><a class="quiet" href="admin.html">관리자 화면에서 문의 보기</a></div>
  <p class="board-note">운영 시트에 들어온 공연·체험 문의와 송유당 대관 문의입니다. 문의는 90일 뒤 지워지므로 그보다 긴 기간은 남아 있는 것만 셉니다.</p>
  <div class="tiles" id="enquiryTiles"></div>
  <div class="board-card"><h3>종목·대상별 문의</h3><div class="table-wrap"><table id="programTable"></table></div></div>
</section>

<section id="search" aria-labelledby="searchTitle">
  <div class="board-bar"><h2 id="searchTitle">검색어 점검</h2></div>
  <p class="board-note">처음 홈페이지를 만들 때 정한 카테고리별 검색어(1·2순위)와 그 뒤에 생긴 페이지의 검색어입니다. "페이지 반영"은 검색어의 단어가 그 페이지 제목·설명·본문에 모두 들어 있는지입니다. 검색 엔진 이름을 누르면 그 검색어로 검색한 화면이 새 창으로 열리고, AI는 대표 질문을 복사해 두고 열리니 입력창에 붙여 넣어 보내세요. 확인한 결과를 "기록"으로 남기면 날짜별로 비교할 수 있습니다. 검색 순위는 지역·기기·시점에 따라 달라 상위 노출을 보장할 수 없습니다.</p>
  <p id="termSummary" class="board-summary"></p>
  <div id="termGroups" class="terms"></div>
  <div class="board-card"><h3>구글에서 실제로 검색된 말 (서치 콘솔)</h3><p class="board-note">구글 순위는 <b>검색 콘솔에서 직접 확인</b>합니다. <a href="https://search.google.com/search-console" target="_blank" rel="noopener">구글 서치 콘솔</a> → 실적 → 검색어에서 검색어별 평균 게재순위·노출·클릭을 봅니다. 확인한 순위는 아래 "점검 결과 기록"에 적어 두면 추적됩니다.</p><div class="table-wrap"><table id="googleTable"></table></div></div>
  <form id="checkForm" class="board-card form-grid">
    <h3>점검 결과 기록</h3>
    <label>확인 날짜<input name="day" type="date" required></label>
    <label>카테고리<select name="category"></select></label>
    <label>검색 문구<select name="term"></select></label>
    <label>검색 엔진·AI<select name="engine"><option>네이버</option><option>구글</option><option>다음</option><option>빙</option><option>챗GPT</option><option>제미나이</option><option>퍼플렉시티</option><option>기타</option></select></label>
    <label>결과<input name="result" list="resultChoices" maxlength="30" required placeholder="예: 1쪽 3위"></label>
    <datalist id="resultChoices"><option value="1쪽 1~3위"><option value="1쪽 4위 이하"><option value="2쪽 이후"><option value="검색되지 않음"><option value="AI가 첫 번째로 추천"><option value="AI 추천 목록에 있음"><option value="AI가 언급만 함"><option value="AI 답변에 없음"></datalist>
    <label class="wide">메모<input name="memo" maxlength="300" placeholder="예: 협회 옛 홈페이지가 1위, 새 홈페이지는 없음"></label>
    <button type="submit" class="primary">기록하기</button><p class="form-status" role="status" aria-live="polite"></p>
  </form>
  <div class="board-card"><h3>최근 점검 기록</h3><div class="table-wrap"><table id="checkTable"></table></div></div>
</section>

<section id="promo" aria-labelledby="promoTitle">
  <div class="board-bar"><h2 id="promoTitle">홍보 링크·기록</h2></div>
  <form id="linkForm" class="board-card form-grid">
    <h3>홍보 링크 만들기</h3>
    <p class="board-note wide">인스타그램 글, 문자, 메일, 포스터 QR 등에 이 링크를 쓰면 그 홍보로 몇 명이 들어왔고 문의했는지 위 "홍보 링크 성과"에 나옵니다.</p>
    <label>연결할 페이지<select name="page"></select></label>
    <label>홍보 채널<select name="channel">
      <option value="instagram|social">인스타그램</option><option value="facebook|social">페이스북</option><option value="youtube|video">유튜브</option>
      <option value="naver_blog|blog">네이버 블로그</option><option value="band|social">밴드</option><option value="kakaotalk|message">카카오톡</option>
      <option value="sms|message">문자</option><option value="email|email">이메일</option><option value="poster|print">포스터·전단 QR</option>
      <option value="press|press">보도자료</option><option value="busanminsok|referral">협회 기존 홈페이지</option><option value="other|other">기타</option></select></label>
    <label class="wide">홍보 이름<input name="campaign" maxlength="40" required placeholder="예: 2027 신년 지신밟기"></label>
    <output name="link" class="link-out wide"></output>
    <div class="wide actions"><button type="submit" class="primary">링크 만들기</button><button type="button" id="copyLink" class="quiet" disabled>복사</button><button type="button" id="useLink" class="quiet" disabled>이 링크로 홍보 기록 남기기</button></div>
  </form>
  <form id="promoForm" class="board-card form-grid">
    <h3>홍보 기록</h3>
    <label>올린 날짜<input name="day" type="date" required></label>
    <label>채널<input name="channel" maxlength="40" required list="channelChoices" placeholder="예: 인스타그램"></label>
    <datalist id="channelChoices"><option value="인스타그램"><option value="페이스북"><option value="유튜브"><option value="네이버 블로그"><option value="밴드"><option value="카카오톡"><option value="문자"><option value="이메일"><option value="포스터·전단"><option value="보도자료"><option value="협회 기존 홈페이지"></datalist>
    <label class="wide">내용<input name="text" maxlength="200" required placeholder="예: 송년 공연 안내 게시물"></label>
    <label>홍보 이름<input name="campaign" maxlength="60"></label>
    <label>사용한 링크<input name="link" type="url" maxlength="500" placeholder="https://"></label>
    <label class="wide">메모<input name="memo" maxlength="300"></label>
    <button type="submit" class="primary">기록하기</button><p class="form-status" role="status" aria-live="polite"></p>
  </form>
  <div class="board-card"><h3>홍보 기록과 들어온 방문</h3><div class="table-wrap"><table id="promoTable"></table></div></div>
</section>

<section id="register" aria-labelledby="registerTitle">
  <div class="board-bar"><h2 id="registerTitle">검색 등록 바로가기</h2></div>
  <p class="board-note">검색 엔진에 등록하고 검색어별 노출·클릭 수를 보는 곳입니다. 홈페이지 관리자 구글·네이버 계정으로 로그인합니다.</p>
  <ul class="consoles">${consoles.map(([name, href, text]) => `<li class="board-card"><a href="${escape(href)}" target="_blank" rel="noopener">${escape(name)} ↗</a><p>${escape(text)}</p></li>`).join('')}</ul>
  <p class="board-note">검색 엔진에 낸 파일: ${files.map(([name, file]) => `<a href="${escape(file)}" target="_blank" rel="noopener">${escape(name)}</a>`).join(' · ')}. 협회 기존 홈페이지(${escape(official.replace(/^https?:\/\//, '').replace(/\/$/, ''))})에서 새 홈페이지로 거는 링크가 검색 순위에 가장 큰 도움이 됩니다.</p>
</section>

<p class="board-foot">방문 수에는 이름·연락처·IP 주소·쿠키 같은 개인정보가 없습니다. 날짜, 본 페이지, 들어온 곳(검색·AI·SNS 등), 기기 종류와 언어만 운영 시트 "방문 기록"에 남고 약 13개월 뒤 지워집니다. 검색 로봇과 추적 거부를 설정한 브라우저는 세지 않습니다.
<label class="checkline"><input type="checkbox" id="noCount"> 이 기기에서 연 홈페이지는 방문 수에 넣지 않기</label></p>
</div>
</main>
</body></html>
`;
}
