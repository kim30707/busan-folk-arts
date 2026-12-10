import test from 'node:test';
import assert from 'node:assert/strict';
import { clockOf, postDetails, roomsOf } from './venue-calendar.mjs';

const post = body => `<section id="bo_v_info">일정 : 2026년12월21일 작성일 26-10-21 10:48</section><section id="bo_v_atc"><h2 id="bo_v_atc_title">본문</h2><div id="bo_v_img"></div><!-- 본문 내용 시작 { --><div id="bo_v_con">${body}</div><!-- } 본문 내용 끝 --></section><div id="bo_v_top"><a href="https://www.busanminsok.or.kr/bbs/board.php?bo_table=schedule">목록</a></div>`;

test('clock times in the office’s wording', () => {
  assert.equal(clockOf('2026년 12월 21일(월요일) 오후 7시 30분~8시 30분'), '19:30~20:30');
  assert.equal(clockOf('12월12일 오후 3시 30분~4시30분'), '15:30~16:30');
  assert.equal(clockOf('오전 11시~1시'), '11:00~13:00');
  assert.equal(clockOf('15:00'), '15:00');
  assert.equal(clockOf('오후 2시 반'), '14:30');
  assert.equal(clockOf('2026년 12월 21일(월요일)'), '');
});

test('a post written to the form gives every detail', () => {
  const found = postDetails(post(`<p>[본공연 안내]</p><p>최정욱 타악 연주회</p><p>일시 : 2026년 12월 21일(월) 오후 7시 30분~8시 30분</p><p>장소 : 송유당</p><p>관람연령 : 8세 이상</p><p>관람료 : 전석 무료</p><p>예매 : <a href="https://example.org/book?id=3">예매하기</a></p><p>문의 : 051-555-0092</p><p><img src="https://www.busanminsok.or.kr/data/editor/2612/poster_1.jpg" alt=""></p>`));
  assert.deepEqual(found, { image: 'https://www.busanminsok.or.kr/data/editor/2612/poster_1.jpg', time: '19:30~20:30', age: '8세 이상', fee: '전석 무료', link: 'https://example.org/book?id=3', contact: '051-555-0092', rooms: ['songyudang'] });
});

test('the hours on the line under the date, and rooms from a bracket line', () => {
  const found = postDetails(post(`<p>장소 : 송유당</p><p>일시 : 2026년 12월 21일(월요일) </p><p>       오후 7시 30분~8시 30분</p><p><br /></p><p>대관장소 [송유당 / 대연습실]</p>`));
  assert.deepEqual(found, { time: '19:30~20:30', rooms: ['songyudang', 'large'] });
});

test('a place that is not one of the rooms is kept as written; other lines are ignored', () => {
  const found = postDetails(post(`<p>민들레 유치원 대관</p><p>장소 : 부산시민공원 다솜마당</p><p>문의 : 사무국</p><p>예매 : http://insecure.example/</p><p><img src="https://elsewhere.example/a.jpg"></p>`));
  assert.deepEqual(found, { place: '부산시민공원 다솜마당' });
  assert.deepEqual(postDetails(post('<p>민들레 유치원 대관</p>')), {});
  assert.deepEqual(postDetails('<html></html>'), {});
  assert.deepEqual(roomsOf('[송/소1] 짓무용단 대관'), ['songyudang', 'small1']);
});
