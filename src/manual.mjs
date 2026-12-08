// The office's user manual for the administrator page and the Songyudang group page. Built as manual.html (to read)
// and printed to manual.pdf by scripts/manual-pdf.mjs (to download). Unlinked from the menus, noindex, not in the sitemap.
// It names no password. Rewrite it whenever a screen it describes changes, then run the PDF script again.
import { escape } from './layout.mjs';
import { email, phone } from './catalog.mjs';

const site = 'https://kim30707.github.io/busan-folk-arts/';
export const manualDate = '2026.12.09';

const steps = items => `<ol class="steps">${items.map(s => `<li>${s}</li>`).join('')}</ol>`;
const bullets = items => `<ul>${items.map(s => `<li>${s}</li>`).join('')}</ul>`;
const table = (head, rows) => `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const tip = text => `<p class="tip">${text}</p>`;
const warn = text => `<p class="warn">${text}</p>`;

const chapters = [
  ['start', '처음에 알아 둘 것', `
<h3>관리자 화면 여는 법</h3>
${bullets([
  `주소 <b>${site}admin.html</b> 를 열고 관리자 비밀번호를 입력합니다. 휴대폰에서도 열립니다.`,
  '운영 시트의 <b>홈페이지 관리 → 관리자 열기</b> 메뉴로 열어도 됩니다.',
  '비밀번호는 이 설명서에 적지 않습니다. 사무국에서 따로 보관하세요.'])}
<h3>로그인 유지와 잠금</h3>
${bullets([
  '로그인은 30분 동안 유지됩니다. 시간이 지나면 비밀번호를 다시 입력합니다.',
  '<b>이 기기 30일 기억</b>을 고르면 그 기기에서는 30일 동안 비밀번호 없이 들어옵니다. 사무국 전용 컴퓨터에서만 고르세요.',
  '비밀번호를 다섯 번 틀리면 10분 동안 로그인이 멈춥니다.',
  '다 쓰면 오른쪽 위 <b>로그아웃</b>을 누릅니다. 다른 사람에게 넘기는 기기라면 <b>이 기기 연결 해제</b>를 누릅니다.'])}
<h3>저장과 반영</h3>
${bullets([
  '저장하면 홈페이지에 바로(늦어도 1분 안에) 반영됩니다.',
  '“다른 변경이 먼저 저장됐습니다”가 나오면 다른 사람이 같은 항목을 먼저 고친 것입니다. <b>새로고침</b> 후 다시 저장하세요.',
  '화면 위쪽 메뉴: 공연·체험 요금 · 일정 달력 · 공연문의 · 소식·게시물 · 홈페이지 편집 · 여행사 파트너 · 송유당 예매·대관'])}`],

  ['calendar', '일정 달력', `
<p>홈페이지 문의 화면의 달력에 보이는 날짜 상태를 정합니다. 예술관 공식 행사표에 행사·대관이 있는 날은 자동으로 ‘시간 협의’로 보입니다.</p>
${steps(['<b>일정 달력</b>을 누릅니다.', '달력에서 날짜를 누릅니다. 날짜 아래에 그날 들어온 문의 건수가 보입니다.',
  '문의 상태를 고릅니다. <b>기본 일정</b>(자동), <b>시간 협의</b>, <b>마감</b>.', '<b>날짜 상태 저장</b>을 누릅니다.'])}
${tip('지난 날짜는 볼 수만 있고 바꿀 수 없습니다. 아래 ‘사무국에 등록한 일정’에서 바꿔 둔 날짜를 한눈에 봅니다.')}`],

  ['inquiries', '공연문의 접수함', `
<p>홈페이지 공연 문의와 <b>송유당 대관 문의</b>가 모두 여기로 들어옵니다. 새 문의가 와도 알림 메일은 가지 않으니 하루 한 번 확인하세요.</p>
${steps(['<b>공연문의</b>를 누릅니다. 위의 처리 상태로 목록을 거를 수 있습니다.',
  '문의를 눌러 펼칩니다. 기관·희망일·장소·인원·회신 이메일·문의 내용이 보입니다.',
  '회신은 사무국 메일로 직접 보냅니다. 홈페이지는 메일을 대신 보내지 않습니다.',
  '처리 상태(접수 → 검토중 → 회신완료 → 종료)와 관리자 메모를 적고 <b>처리 내용 저장</b>을 누릅니다.'])}
${tip('희망일이 있는 문의는 <b>희망일 일정 관리</b> 버튼으로 그 날짜의 달력 상태를 바로 바꿀 수 있습니다.')}`],

  ['posts', '소식·게시물과 첫 화면 배너', `
<p>공지·공연·교육 글을 올립니다. 공개한 글은 소식·일정 게시판에 나오고, 배너를 고르면 홈페이지 첫 화면 큰 배너 맨 앞에 나옵니다.</p>
${steps(['<b>소식·게시물 → 새 글 작성</b>을 누릅니다. 고칠 때는 글의 <b>수정</b>을 누릅니다.',
  '분류(공지·공연·교육), 공개 상태, 한글 제목, 일자, 장소, 한글 본문을 적습니다. 영문은 있으면 적습니다.',
  '첫 화면에 띄우려면 <b>첫 화면 배너에 올리기</b>를 고르고 배너 사진을 고릅니다.',
  '공연·축제 포스터가 있으면 <b>공연·축제 포스터</b>에서 그림 파일을 고릅니다. 자동으로 줄여 올리고, 배너 카드와 게시판 글에 포스터가 함께 나옵니다.',
  '<b>저장</b>을 누릅니다.'])}
${bullets(['배너에는 최근 글 3개까지 나옵니다.', '공연·교육 글은 일자가 지나면 배너에서 저절로 내려갑니다. 공지는 선택을 끌 때까지 남습니다.',
  '협회 공식 홈페이지(busanminsok.or.kr)의 최근 60일 새 글도 3시간마다 자동으로 배너 뒤쪽에 붙습니다.',
  '팝업은 쓰지 않습니다. 공연·축제 홍보는 이 배너로 합니다.'])}
${warn('포스터와 배너 사진에 아이 얼굴이 나오는 경우 보호자 동의를 받은 사진만 쓰세요.')}`],

  ['content', '홈페이지 편집', `
<p>각 페이지의 문구, 사진, 링크, 영상, 대표 전화·메일을 고칩니다.</p>
${steps(['<b>홈페이지 편집</b>에서 페이지를 고릅니다.', '항목 찾기에 낱말을 넣어 고칠 항목을 찾습니다.',
  '내용을 고치고 <b>홈페이지에 저장</b>을 누릅니다. 사진은 협회 사진 중에서 고릅니다.', '<b>공개 페이지 보기</b>로 바로 확인합니다.'])}
${tip('잘못 고쳤으면 <b>기본값으로 복원</b>을 누르면 처음 문구로 돌아갑니다.')}`],

  ['prices', '공연·체험 요금', `
<p>사무국 내부 기준 요금입니다. 2026년 12월 협회 결정에 따라 <b>공개 홈페이지에는 금액이 나오지 않습니다.</b> 비용은 문의를 받은 뒤 사무국이 회신합니다.</p>
${steps(['공연이나 프로그램을 고릅니다.', '1인 관람·체험료와 단체 초청료를 원 단위 숫자로 적습니다(0은 무료, 빈칸은 사무국 확인).', '<b>요금 저장</b>을 누릅니다.'])}`],

  ['partners', '여행사 파트너', `
<p>여행사 파트너 신청을 승인하고, 여행사 전용 요금과 홍보 자료 링크를 관리합니다. (운영 여부는 사무국이 시험해 보고 정합니다.)</p>
${bullets(['처리 상태를 <b>승인</b>으로 바꿔 저장하면 여행사에 안내 메일이 한 통 나갑니다.',
  '<b>해지</b>하면 여행사 화면이 바로 막힙니다. 이미 받아 간 자료 링크는 열리므로, 해지할 때 자료 링크를 새로 바꾸세요.',
  '<b>여행사 전용 요금</b>, <b>여행사 배포 자료</b>에서 요금과 내려받기 링크(https 주소)를 고칩니다.'])}`],

  ['stage', '송유당 예매·대관 (사무국)', `
<p>송유당을 대관한 공연 단체가 직접 공연을 올리고 관객 예매를 받게 합니다. 공연마다 <b>선착순</b>(매수만 고름) 또는 <b>지정석</b>(좌석표에서 자리를 고름)과, <b>무료</b> 또는 <b>유료</b>(공연 단체 계좌로 직접 입금)를 정합니다. 관객은 <b>${site}theater.html</b> 에서 이메일로 예매하고, 단체는 <b>${site}stage.html</b> 에서 관리합니다.</p>
<h3>대관부터 예매까지</h3>
${steps(['대관 문의가 <b>공연문의</b> 접수함에 ‘송유당 대관’으로 들어옵니다.',
  '사무국이 일정을 확인해 메일로 회신하고, 대관신청서·부대시설 사용 신청서를 받습니다(협회 서식자료실 양식).',
  '승인하면 대관료 납부와 안전교육 수료증 제출을 안내합니다.',
  '<b>송유당 예매·대관</b> 탭에서 그 단체의 계정을 만들어 아이디와 비밀번호를 전달합니다.',
  '단체가 공연과 포스터를 올리고 공개하면 관객 예매가 열립니다.'])}
<h3>단체 계정 만들기</h3>
${steps(['<b>새 단체 계정 만들기</b>를 누릅니다.',
  '단체 이름, 로그인 아이디(영문 소문자·숫자 3~30자, 예: <code>dongnae-yaryu</code>), 담당자 메일을 적습니다. 담당자 메일은 그 단체가 새 공연을 올릴 때 예약 알림 메일 칸에 미리 채워집니다.',
  '<b>계정 만들기</b>를 누르면 노란 상자에 비밀번호가 나옵니다. <b>이 비밀번호는 지금 한 번만 보입니다.</b> <b>복사</b>를 눌러 단체에 직접 전달하세요.'])}
${bullets(['비밀번호를 잊었다는 연락이 오면 그 단체의 <b>수정·비밀번호 재발급 → 비밀번호 새로 만들기</b>를 고르고 저장합니다. 새 비밀번호가 한 번 보이고, 예전 비밀번호는 바로 못 씁니다.',
  '대관이 끝났거나 문제가 있으면 계정 상태를 <b>중지</b>로 바꿉니다. 그 단체는 바로 로그인할 수 없습니다.',
  '사무국 메모는 단체에게 보이지 않습니다.'])}
<h3>공연 직접 등록·수정</h3>
<p>단체가 올린 공연도 사무국이 고치거나 비공개로 돌릴 수 있고, 사무국이 직접 올릴 수도 있습니다. <b>공연 직접 등록</b> 또는 공연의 <b>수정</b>을 누릅니다.</p>
${table(['항목', '뜻'], [
  ['관리 단체', '예매 명단을 볼 수 있는 단체. ‘협회(사무국)’를 고르면 사무국만 봅니다.'],
  ['여는 단체 표시 이름', '공연 카드에 보이는 단체 이름. 비우면 관리 단체 이름이 나옵니다.'],
  ['예약 알림 받을 이메일', '공연 담당자의 이메일. 새 예매와 관객 취소가 생길 때마다 공연명·좌석·금액·남은 좌석을 알려 줍니다(관객 이름·연락처는 넣지 않습니다). 관객이 안내 메일에 답장하면 이 주소로 갑니다.'],
  ['공개 상태', '‘공개’여야 홈페이지에 보이고 예매를 받습니다.'],
  ['예매', '‘마감’으로 바꾸면 남은 좌석이 있어도 예매를 멈춥니다. 공연 시작 시각이 지나면 저절로 마감됩니다.'],
  ['예매 방식', '<b>선착순</b>: 관객이 매수만 고릅니다. <b>지정석</b>: 관객이 좌석표에서 자리를 고르고, 같은 자리는 두 번 팔리지 않습니다.'],
  ['1인 최대 매수', '이메일 하나로 이 공연에 예매할 수 있는 최대 매수(1~20).'],
  ['전체 좌석 수 · 막아 둘 좌석', '선착순일 때만. 막아 둘 좌석은 초대석·음향석처럼 예매로 내주지 않을 좌석 수입니다.'],
  ['줄 수 · 한 줄 좌석 수 · 통로 위치', '지정석일 때만. A열부터 줄 수(최대 26줄)와 한 줄 좌석 수(최대 40석), 통로가 있는 자리(몇 번 좌석 뒤인지, 예: 4, 10)를 적으면 좌석표가 나옵니다. 좌석표에서 누른 자리는 팔지 않는 좌석(초대석·음향석·기둥 자리)이 됩니다.'],
  ['1석 금액', '0이면 무료. 금액을 적으면 은행·계좌번호·예금주·입금 기한 칸이 나오고, 모두 적어야 저장됩니다.'],
  ['입금 기한', '예매한 날부터 며칠 안에 입금할지(1·2·3·5·7·14일). 공연 시작 시각보다 늦어지지는 않습니다.'],
  ['포스터', '그림 파일(JPG·PNG)을 고르면 자동으로 줄여 올립니다. 저장을 눌러야 공연에 붙습니다.'],
  ['첫 화면 배너', '고르면 공연일까지 홈페이지 첫 화면 배너에 포스터와 함께 나옵니다.']])}
${warn('예매가 하나라도 들어온 뒤에는 선착순·지정석을 바꿀 수 없고, 이미 예매된 자리를 좌석표에서 빼거나 막을 수 없습니다. 금액을 바꾸면 그 뒤의 예매부터 새 금액이 적용됩니다.')}
<h3>유료 공연과 입금 확인</h3>
${steps(['관객이 예매하면 상태가 <b>입금 대기</b>가 되고, 화면과 메일로 금액·계좌·예금주·입금 기한을 안내받습니다. 계좌는 예매를 마친 관객에게만 보입니다.',
  '관객은 공연 단체의 계좌로 직접 입금합니다. 협회와 홈페이지는 돈을 받거나 결제 정보를 다루지 않습니다.',
  '단체(또는 사무국)가 통장에서 입금을 확인하면 예매 명단에서 <b>입금 확인</b>을 누릅니다. 상태가 <b>예매</b>(확정)로 바뀌고 관객에게 확정 메일이 갑니다.',
  '기한이 지나도 입금이 없으면 명단에 <b>기한 지남</b>이 빨갛게 표시됩니다. 자동으로 취소되지 않으니, 확인한 뒤 <b>취소</b>를 누르면 좌석이 다시 판매됩니다.',
  '이미 입금한 관객이 취소하면 환불은 공연 단체가 직접 처리합니다. 취소 메일에도 그렇게 안내됩니다.'])}
<h3>예매 명단</h3>
${steps(['공연의 <b>예매 명단</b>을 누르면 예매번호·좌석·이름·이메일·연락처·금액·입금자명·상태가 나옵니다.',
  '<b>입금 확인</b>, <b>예매 취소</b>, <b>되살리기</b>(남은 좌석이 있고, 지정석이면 그 자리가 비어 있을 때만)를 누르면 관객 이메일로 안내 메일이 갑니다. 유료 공연의 예매를 되살리면 입금 대기로 돌아갑니다.',
  '<b>CSV 내려받기</b>를 누르면 엑셀로 여는 명단 파일이 받아집니다. 입장 확인용으로 출력해 쓰세요.'])}
${warn('예매 명단의 이름과 연락처는 그 공연 입장 확인과 입금 확인에만 씁니다. 내려받은 명단 파일은 공연이 끝나면 지우세요. 홈페이지의 명단은 공연일로부터 30일이 지나면 자동으로 지워집니다.')}
<h3>메일과 하루 발송량</h3>
${bullets(['관객에게 가는 메일: 예매 확정(무료) 또는 입금 안내(유료), 입금 확인, 취소, 되살리기. 관객이 적은 이메일로만 가고, 관객이 적은 이름 같은 글은 메일에 넣지 않습니다.',
  '공연 담당자에게 가는 메일: 새 예매와 관객 취소 알림.',
  '메일은 협회 구글 계정에서 나가며, 일반 구글 계정은 하루에 보낼 수 있는 수가 정해져 있습니다(약 100통). 남은 양이 적으면 담당자 알림부터 멈추고, 더 적으면 관객 메일도 멈춥니다. 이때도 예매는 그대로 되고, 관객 화면에 “확인 메일을 보내지 못했습니다”가 나옵니다.',
  '한 이메일 주소로는 하루 6통까지만 보내, 남의 주소로 예매해 메일을 퍼붓는 일을 막습니다.'])}
<h3>매진과 좌석</h3>
${bullets(['남은 좌석이 0이 되면 홈페이지에 ‘매진’이 표시되고 예매가 멈춥니다. 입금 대기 예매도 좌석을 차지합니다.',
  '같은 이메일로 여러 번 예매해도 1인 최대 매수를 넘을 수 없습니다.',
  '송유당의 실제 좌석 배치는 공연마다 단체가 좌석표로 맞춰 넣습니다.',
  '매월 첫째 월요일은 송유당 정기점검일로 대관 달력에 표시됩니다.'])}`],

  ['group', '공연 단체용 안내 (이 장만 출력해 단체에 드리세요)', `
<p>공연 단체 화면: <b>${site}stage.html</b> · 홈페이지 <b>예매·대관</b> 페이지 맨 아래 <b>공연 단체 로그인</b>으로도 들어갑니다.</p>
<h3>로그인과 비밀번호</h3>
${steps(['사무국에서 받은 아이디와 비밀번호로 로그인합니다. 로그인은 6시간 유지됩니다.',
  '처음 로그인하면 <b>비밀번호 변경</b>에서 10자 이상의 새 비밀번호로 바꿔 주세요.',
  '비밀번호를 다섯 번 틀리면 15분 동안 로그인이 멈춥니다. 잊었으면 사무국에 재발급을 요청하세요.'])}
<h3>공연 올리기</h3>
${steps(['<b>새 공연 등록</b>을 누릅니다.',
  '공연명, 공연일, 시작 시각을 적고, <b>예약 알림 받을 이메일</b>에 공연 담당자의 이메일을 적습니다. 새 예매와 취소가 생길 때마다 이 주소로 알림이 갑니다.',
  '<b>좌석 방식</b>을 고릅니다. 선착순이면 전체 좌석 수와 막아 둘 좌석을, 지정석이면 줄 수·한 줄 좌석 수·통로 위치를 적고 좌석표에서 팔지 않을 자리를 누릅니다. 1인 최대 매수도 정합니다.',
  '<b>관람료와 입금 계좌</b>에 1석 금액을 적습니다. 무료면 0입니다. 유료면 은행·계좌번호·예금주와 입금 기한을 적습니다.',
  '공연 소개와 관람 안내(관람 연령, 입장 시각, 주차 등)를 적습니다.',
  '포스터 이미지를 고르면 자동으로 줄여 올라갑니다. 홈페이지 첫 화면에 띄우려면 <b>첫 화면 배너에 올리기</b>를 고릅니다.',
  '처음에는 <b>비공개</b>로 저장해 내용을 확인하고, 준비되면 <b>공개</b>로 바꿔 저장합니다. 공개하면 1분 안에 홈페이지에 예매가 열립니다.'])}
${warn('예매가 들어온 뒤에는 선착순·지정석을 바꿀 수 없고, 예매된 자리를 좌석표에서 막을 수 없습니다. 공개 전에 좌석표를 꼭 확인하세요.')}
<h3>입금 확인 (유료 공연)</h3>
${steps(['관객은 예매 직후 화면과 메일로 계좌와 입금 기한을 안내받고 단체 계좌로 입금합니다. 이때 상태는 <b>입금 대기</b>입니다.',
  '통장에서 입금을 확인하면 <b>예매 명단</b>에서 그 예매의 <b>입금 확인</b>을 누릅니다. 관객에게 예매 확정 메일이 갑니다.',
  '기한이 지난 입금 대기는 명단에 빨갛게 <b>기한 지남</b>으로 보입니다. 자동으로 취소되지 않으니 확인 뒤 <b>취소</b>를 눌러 주세요.',
  '이미 입금한 관객이 취소하면 환불은 단체가 직접 해 주세요.'])}
<h3>예매 확인</h3>
${bullets(['공연 카드에 남은 좌석·예매 좌석(입금 대기 포함)·전체 좌석이 보입니다.',
  '<b>예매 명단</b>에서 예매자를 보고 <b>입금 확인</b>, <b>취소</b>, <b>되살리기</b>를 할 수 있습니다. 누를 때마다 관객에게 안내 메일이 갑니다.',
  '<b>CSV 내려받기</b>로 입장 확인용 명단을 받습니다. 명단은 입장 확인과 입금 확인에만 쓰고 공연 뒤에는 지워 주세요.',
  '다 쓰면 <b>로그아웃</b>을 누릅니다.'])}`],

  ['audience', '관객이 예매하는 방법 (전화 문의 응대용)', `
${steps(['홈페이지 <b>예매·대관</b>(theater.html)에서 공연을 고르고 <b>예매하기</b>를 누릅니다. 카드에 무료·유료(1석 금액)와 선착순·지정석이 적혀 있습니다.',
  '지정석 공연은 좌석표에서 자리를 누릅니다(회색은 이미 예매된 자리). 선착순 공연은 매수를 고릅니다.',
  '이름과 <b>이메일</b>(필수)을 적습니다. 휴대전화는 선택이고, 유료 공연은 입금자명을 따로 적을 수 있습니다. 개인정보 동의에 체크한 뒤 예매 버튼을 누릅니다.',
  '화면에 <b>예매번호</b>(SY로 시작하는 10자리)가 나오고, 같은 내용이 이메일로 갑니다. 유료 공연은 금액·계좌·예금주·입금 기한이 함께 나옵니다.',
  '유료 공연은 기한 안에 공연 단체 계좌로 입금합니다. 단체가 입금을 확인하면 예매 확정 메일이 갑니다.',
  '확인·취소는 같은 페이지의 <b>예매 확인·취소</b>에서 예매번호와 예매할 때 적은 이메일로 합니다. 공연 시작 뒤에는 취소할 수 없습니다.'])}
${tip('메일이 안 왔다는 관객에게는 스팸함을 먼저 보도록 안내합니다. 예매번호를 잃어버렸으면 공연 단체나 사무국이 예매 명단에서 이름·이메일로 찾아 줄 수 있습니다.')}`],

  ['trouble', '이럴 때는', table(['상황', '할 일'], [
  ['관리자 비밀번호를 다섯 번 틀렸다', '10분 뒤 다시 입력합니다.'],
  ['“운영 서버에 연결하지 못했습니다”', '인터넷 연결을 확인하고 잠시 뒤 새로고침합니다. 계속되면 담당 개발자에게 알립니다.'],
  ['“다른 변경이 먼저 저장됐습니다”', '새로고침해서 바뀐 내용을 확인한 뒤 다시 저장합니다.'],
  ['“이미 쓰는 아이디입니다”', '단체 계정 아이디를 다른 것으로 정합니다.'],
  ['포스터가 올라가지 않는다', 'JPG나 PNG 파일인지 확인합니다. 너무 큰 파일(25MB 초과)은 줄여서 올립니다.'],
  ['예매 목록이 홈페이지에 안 보인다', '공개 상태가 ‘공개’인지, 공연일이 지나지 않았는지 확인합니다. 저장 뒤 1분쯤 걸릴 수 있습니다.'],
  ['“예매가 있는 공연은 선착순·지정석을 바꿀 수 없고…”', '이미 예매가 들어온 공연입니다. 좌석 방식은 그대로 두고, 예매된 자리는 막지 않은 채 저장합니다.'],
  ['유료 공연이 저장되지 않는다', '1석 금액을 적었다면 은행·계좌번호(숫자와 -)·예금주를 모두 적어야 합니다.'],
  ['관객이 메일을 못 받았다', '스팸함을 확인하게 하고, 하루 발송량이 다 찼을 수 있으니 예매 확인·취소 화면에서 예매번호와 이메일로 조회하도록 안내합니다.'],
  ['단체가 로그인을 못 한다', '계정 상태가 ‘사용’인지 확인하고, 필요하면 비밀번호를 새로 만들어 전달합니다.']])],
];

export function manualPage() {
  const toc = chapters.map(([id, title], i) => `<li><a href="#${id}">${i + 1}. ${escape(title)}</a></li>`).join('');
  const body = chapters.map(([id, title, html], i) => `<section id="${id}"><h2><span>${i + 1}</span>${escape(title)}</h2>${html}</section>`).join('\n');
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><title>홈페이지 관리자 사용설명서 · 부산민속예술보존협회</title>
<link rel="icon" href="media/symbol.png" type="image/png">
<style>
:root{--ink:#172337;--muted:#4f5b6e;--line:#d6dde7;--paper:#f8fafc;--jade:#123e48;--action:#354da4;--red:#b3261e}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.7 "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",system-ui,sans-serif;word-break:keep-all}
main{max-width:48rem;margin:0 auto;padding:clamp(1.2rem,4vw,2.6rem) clamp(1rem,4vw,1.8rem) 4rem}
.cover{border-bottom:3px solid var(--jade);padding-bottom:1.2rem;margin-bottom:1.4rem}
.cover p{margin:0;color:var(--muted)}.cover h1{font-size:clamp(1.7rem,5vw,2.3rem);line-height:1.3;letter-spacing:-.04em;margin:.3rem 0 .6rem}
.download{display:flex;flex-wrap:wrap;gap:.6rem;margin:1rem 0 0}
.download a{display:inline-flex;align-items:center;min-height:44px;padding:.5rem 1rem;border-radius:8px;background:var(--action);color:#fff;text-decoration:none;font-weight:700}
.download a.plain{background:#fff;color:var(--ink);border:1px solid #9aa9bb}
nav.toc{background:#fff;border:1px solid var(--line);border-radius:12px;padding:1rem 1.2rem;margin:0 0 2rem}
nav.toc h2{font-size:1rem;margin:0 0 .4rem}nav.toc ol{margin:0;padding:0;list-style:none;columns:2;column-gap:2rem}nav.toc a{color:var(--ink)}
section{margin:0 0 2.2rem}
h2{display:flex;align-items:center;gap:.6rem;font-size:1.35rem;letter-spacing:-.03em;margin:0 0 .8rem;padding-bottom:.4rem;border-bottom:1px solid var(--line)}
h2 span{flex:none;display:grid;place-items:center;width:1.9rem;height:1.9rem;border-radius:50%;background:var(--jade);color:#fff;font-size:.95rem}
h3{font-size:1.05rem;margin:1.2rem 0 .4rem}p{margin:0 0 .6rem}
ul,ol{margin:0 0 .8rem;padding-left:1.3rem}li{margin:.2rem 0}
ol.steps{list-style:none;padding:0;counter-reset:s}ol.steps li{counter-increment:s;position:relative;padding-left:2.1rem;margin:.45rem 0}
ol.steps li::before{content:counter(s);position:absolute;left:0;top:.1rem;width:1.5rem;height:1.5rem;border-radius:50%;border:1.5px solid var(--action);color:var(--action);display:grid;place-items:center;font-size:.82rem;font-weight:700}
table{width:calc(100% - 2px);border-collapse:collapse;margin:.4rem 0 1rem;font-size:.94rem;background:#fff}
th,td{border:1px solid var(--line);padding:.5rem .65rem;text-align:left;vertical-align:top}th{background:#eef2f6;white-space:nowrap}
td:first-child{font-weight:600;width:32%}
code{background:#eef2f6;border-radius:4px;padding:.05rem .35rem;font-size:.92em}
.tip,.warn{border-radius:8px;padding:.6rem .85rem;font-size:.95rem}.tip{background:#e9f1fb;border-left:4px solid var(--action)}.warn{background:#fdecea;border-left:4px solid var(--red)}
.foot{font-size:.88rem;color:var(--muted);border-top:1px solid var(--line);padding-top:1rem}
@media (max-width:600px){nav.toc ol{columns:1}td:first-child{width:38%}}
@page{size:A4;margin:16mm 15mm}
@media print{body{background:#fff;font-size:10.5pt}main{max-width:none;padding:0}.download{display:none}
 nav.toc{break-inside:avoid}section{margin:0 0 1.6rem}section#stage,section#group{break-before:page}
 h2,h3{break-after:avoid}li,tr,.tip,.warn{break-inside:avoid}a{color:inherit;text-decoration:none}}
</style></head><body><main>
<header class="cover"><p>부산민속예술보존협회 사무국용</p><h1>홈페이지 관리자 사용설명서</h1>
<p>관리자 화면과 송유당 공연 예매·대관 · ${manualDate} 기준</p>
<div class="download"><a href="manual.pdf" download="홈페이지 관리자 사용설명서.pdf">PDF로 내려받기</a><a class="plain" href="admin.html">관리자 화면으로</a></div></header>
<nav class="toc" aria-label="차례"><h2>차례</h2><ol>${toc}</ol></nav>
${body}
<p class="foot">이 설명서에는 비밀번호를 적지 않습니다. 화면이 바뀌면 설명서도 함께 고칩니다.<br>협회 문의: ${escape(phone)} · ${escape(email)}</p>
</main></body></html>
`;
}
