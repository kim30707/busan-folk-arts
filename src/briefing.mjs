// A one-page note for the association office: what needs its approval or its answer before search
// visibility work can continue. It is not linked from the site, not in the sitemap and set to noindex.
import { escape } from './layout.mjs';
import { email, official, phone } from './catalog.mjs';

const approvals = [
  ['검색 서비스에 홈페이지 등록',
    '구글·빙·네이버에 이 홈페이지를 등록해야 검색 결과에 나올 수 있습니다. 지금은 구글과 빙에서 이 홈페이지가 검색되지 않습니다(2026.12.07 확인).',
    '협회가 쓸 구글 계정 하나를 정해 주시면, 그 계정으로 직접 소유 확인(메일·태그 인증)을 진행합니다. 비용은 없습니다.'],
  ['협회 공식 홈페이지에 링크 한 줄',
    `협회 공식 홈페이지(${official.replace(/^https?:\/\//,'')})는 종목명·단체명 검색에서 이미 상위에 나옵니다. 여기서 이 홈페이지로 연결되면 검색 서비스가 새 홈페이지를 빠르게 알아봅니다.`,
    '공식 홈페이지의 공연 안내나 문의 부근에 "초청 안내 및 정찰가" 링크를 걸어도 되는지, 걸 수 있는 담당자가 누구인지 알려 주세요.'],
  ['협회 도메인 하위 주소 연결',
    '지금 주소(kim30707.github.io/…)를 협회 주소(예: invite.busanminsok.or.kr)로 바꾸면 협회 홈페이지와 한 묶음으로 인식됩니다. 기존 주소로 들어와도 새 주소로 넘어갑니다.',
    '도메인 관리 업체(또는 담당자)가 DNS에 연결 정보 한 줄을 추가하는 작업입니다. 사용해도 되는 주소 이름과 담당자를 알려 주세요.'],
];

const checks = [
  ['요금 조건',
    '부가세 포함 여부와 최소 인원 같은 조건이 정해져 있나요? 정해진 조건만 요금표 옆에 적겠습니다.'],
  ['영문 협회명',
    '지금 홈페이지는 "Busan Folklore Conservation Association", 부산시 영문 보도자료는 대부분 "Busan Folk Arts Preservation Association"입니다. 공식 영문 표기는 어느 쪽인가요?'],
  ['지도·플레이스 등록',
    '네이버 플레이스, 구글 비즈니스 프로필에 협회·예술관이 등록되어 있나요? 등록되어 있다면 관리 계정은 누구인가요? (카카오맵에는 "부산민속예술관"이 등록되어 있습니다.)'],
  ['공연 조건 안내',
    '공연 상세 페이지에 넣을 무대 크기·음향·대기 공간 등 필요 조건이 있다면 알려 주세요. 확인된 내용만 적겠습니다.'],
];

const list = rows => rows.map(([title, why, ask], i) => `<li><span class="n">${i + 1}</span><div><h3>${escape(title)}</h3><p>${escape(why)}</p>${ask ? `<p class="ask"><b>부탁드리는 것</b> ${escape(ask)}</p>` : ''}</div></li>`).join('');
const questions = rows => rows.map(([title, ask], i) => `<li><span class="n">${i + 1}</span><div><h3>${escape(title)}</h3><p>${escape(ask)}</p></div></li>`).join('');

export function briefingPage() {
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><title>협회 확인·승인 요청</title>
<style>
:root{--ink:#1a2233;--muted:#5b6578;--line:#dfe3ea;--paper:#f6f7f9;--blue:#1f43a8;--red:#c0392b}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 Pretendard,"Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif}
main{max-width:46rem;margin:0 auto;padding:clamp(1.2rem,4vw,2.4rem) clamp(1rem,4vw,1.6rem) 3rem}
h1{font-size:clamp(1.5rem,5vw,2rem);line-height:1.3;margin:0 0 .4rem;letter-spacing:-.03em}
h2{font-size:1.15rem;margin:2.2rem 0 .8rem;padding-bottom:.4rem;border-bottom:2px solid var(--ink)}
h3{font-size:1.02rem;margin:0 0 .2rem}p{margin:0 0 .5rem}
.lead{color:var(--muted)}.date{font-size:.85rem;color:var(--muted)}
ol{list-style:none;margin:0;padding:0;display:grid;gap:.8rem}
li{display:flex;gap:.9rem;background:#fff;border:1px solid var(--line);border-radius:12px;padding:1rem 1.1rem}
.n{flex:none;width:1.9rem;height:1.9rem;border-radius:50%;background:var(--blue);color:#fff;display:grid;place-items:center;font-weight:700;font-size:.95rem}
.checks .n{background:var(--red)}
.ask{background:var(--paper);border-radius:8px;padding:.5rem .7rem;font-size:.95rem}
.note{margin-top:2rem;font-size:.88rem;color:var(--muted)}
@media print{body{background:#fff}li{break-inside:avoid}}
</style></head><body><main>
<h1>부산 동래 전통공연 홈페이지<br>협회 확인·승인 요청</h1>
<p class="lead">홈페이지가 검색에 나오도록 하려면 협회의 승인과 확인이 필요한 일이 있습니다. 아래 7가지에 대해 "가능 / 불가 / 담당자"만 회신해 주시면 됩니다.</p>
<p class="date">정리일 2026.12.07 · 대상 홈페이지: kim30707.github.io/busan-folk-arts</p>
<h2>1. 협회의 승인이 필요한 일 (3가지)</h2>
<ol>${list(approvals)}</ol>
<h2>2. 협회가 확인해 주시면 되는 일 (4가지)</h2>
<ol class="checks">${questions(checks)}</ol>
<p class="note">검색 순위나 AI 답변에 나오는 것은 검색 서비스가 정하는 일이라 위 작업으로 보장되지는 않습니다. 다만 등록과 연결이 되어 있지 않으면 나올 길 자체가 없습니다.<br>문의: ${escape(phone)} · ${escape(email)}</p>
</main></body></html>
`;
}
