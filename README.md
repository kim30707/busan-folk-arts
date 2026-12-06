# 부산민속예술보존협회 공연·체험 홈페이지

[홈페이지](https://kim30707.github.io/busan-folk-arts/) · [공연·체험 정찰가](https://kim30707.github.io/busan-folk-arts/fees.html) · [영상관](https://kim30707.github.io/busan-folk-arts/films.html)

Node.js 22에서 `node build.mjs`를 실행하면 한국어·영어 정적 홈페이지를 `dist/`에 생성합니다. `SITE_URL`에 배포 주소를 지정하면 공식 URL, 언어별 대체 페이지, 구조화 데이터와 사이트맵을 생성합니다. `SYNC_FEES=1`은 배포 시 공개 요금 API에서 최신 값을 읽습니다.

공개 페이지는 비공개 Google 시트의 Apps Script를 통해 요금과 공개 소식을 받아옵니다. 문의는 접수번호가 반환될 때 완료됩니다. 관리자 입구는 Google 소유자 전용 배포로 연결되며 가격, 운영 조건, 게시물, 접수 상태를 수정할 수 있습니다. 관리자 입구에는 공개 상태 달력이 있고 소유자 화면에서 달력이 첫 탭으로 열립니다. 사무국은 날짜를 눌러 마감·시간 협의를 수정하고 날짜별 접수 건수를 확인합니다. 예술관 행사 구간은 같은 배포본의 venue-calendar.json을 사용합니다. 시트 소유자가 시트 메뉴에서 연 관리 창은 Google 다중 로그인 오류 시에도 일정 상태를 저장할 수 있습니다. 이 연결은 확인된 소유자에게만 발급되며 15분 내 만료되고 호출할 때마다 교체됩니다. 공개 요청에 문의 내역이나 관리자 메모를 보내지 않습니다. 공개 달력은 협회 운영 시트의 상태를 조회하고, 공개 공연·교육일과 예술관 공식 행사표에 겹치는 날을 시간 협의로 표시합니다. 협의일은 문의할 수 있으며 마감일은 제출 시 서버에서 재확인합니다. 예술관 행사표는 배포 시와 매일 갱신합니다. 오래된 행사표로는 빈 날짜를 안내하지 않습니다. 문의만으로 날짜를 선점하지 않습니다. 브라우저는 페이지를 열거나 다시 포커스할 때 요금을 조회합니다. GitHub Actions는 main 변경 시와 하루 한 번 검색용 HTML의 요금도 갱신합니다.

공개할 소스와 웹용 이미지·영상만 이 저장소에서 관리합니다. 원본 자료, 스프레드시트 식별자를 담은 배포용 Runtime.gs, 로컬 배포 설정과 실제 문의는 프로젝트의 비공개 운영 환경에 있습니다. `backend/`는 배포한 웹앱 소스입니다. 여러 Google 계정으로 로그인한 경우 관리자 입구에서 내 Drive의 운영 시트를 열 수 있습니다. 시트 상단의 **홈페이지 관리 → 관리자 열기**와 **공연요금** 탭을 제공합니다. 웹앱에는 배포 환경에서 `spreadsheetId_()`가 제공됩니다. 공개 접수 API의 매니페스트는 `backend/appsscript.json`입니다. 소유자용 배포는 `backend/owner/appsscript.json`을 사용하며 `MYSELF` 접근과 `USER_ACCESSING` 실행 방식을 적용합니다. 관리자 입구에서 **Google 권한 승인하기**를 누르면 휴대폰 브라우저에서도 Google 계정의 권한을 확인한 뒤 관리자 화면으로 들어갑니다.

영상관의 쇼츠·하이라이트·초청 광고는 2022년 5월 7일 협회 축제 사진을 바탕으로 제작했습니다. Gemini가 컷 순서와 자막 초안을 구성했고 검토한 편집표는 `src/content/film-edits.json`에 있습니다. 재생 파일에는 별도로 제작한 편집용 음향을 사용합니다. 실황 영상은 원래 게시한 유튜브 플레이어와 협회 공식 채널로 연결합니다.

## 공연 상세페이지 디자인 참고

2026년 12월 6일 15시 30분에 표시된 NOL 티켓 뮤지컬 일간 인기순 10건입니다. 각 작품의 대표 포스터, 가격 탐색, ‘상품상세’ 본문을 열어 확인했습니다. 순위와 분류는 해당 시점 예매처 기준입니다. [NOL 티켓 뮤지컬 랭킹](https://nol.yanolja.com/ticket/display/ranking/musical)

| 순위 | 공연 상세 | 순위 | 공연 상세 |
|---:|---|---:|---|
| 1 | [스위니토드](https://nol.yanolja.com/ticket/products/26014509) | 6 | [겨울왕국](https://nol.yanolja.com/ticket/products/26007416) |
| 2 | [레베카](https://nol.yanolja.com/ticket/products/26013993) | 7 | [여신님이 보고 계셔](https://nol.yanolja.com/ticket/products/26014511) |
| 3 | [오페라의 유령](https://nol.yanolja.com/ticket/products/26013995) | 8 | [캣츠](https://nol.yanolja.com/ticket/products/26013215) |
| 4 | [미세스 다웃파이어](https://nol.yanolja.com/ticket/products/26014015) | 9 | [최현우 30주년 기념 공연](https://nol.yanolja.com/ticket/products/26007874) |
| 5 | [시카고](https://nol.yanolja.com/ticket/products/L0000150) | 10 | [로미오와 줄리엣](https://nol.yanolja.com/ticket/products/26015424) |

스위니토드·시카고·겨울왕국은 첫 화면의 포스터에서 영상으로 이동할 수 있었습니다. 레베카·오페라의 유령을 포함한 열 작품 모두 ‘상품상세’에서 세로로 이어지는 공연 이미지를 사용했습니다. 협회는 이 흐름을 공연별 현장사진 표지, 정찰가 두 칸, 관람 도해, 사진 화보, 영상 순으로 구성했습니다. 글과 가격은 휴대폰에서 확대하고 검색할 수 있도록 HTML로 제공합니다. [동래의 다섯 공연](https://kim30707.github.io/busan-folk-arts/traditions.html)

Claude Artifacts의 ‘동래 다섯 마당’ 포스터에서 다섯 색과 종목 선택 탭을 대조했습니다. 큰 화면에서는 전승 종목을 도형과 이름으로 고르고, 휴대폰에서는 표지 위의 **공연 바꾸기**를 사용합니다. 종목별 도해는 다시 재생할 수 있으며 기기의 동작 줄이기 설정을 따릅니다.
