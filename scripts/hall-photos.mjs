// Rebuild the Songyudang room photos from the association's own PDF of the hall
// (form library post "부산민속예술관 대관신청 서식자료 일체", file "부산민속예술관 송유당 관련 사진.pdf").
// Needs pdfimages (poppler), sips (macOS) and cwebp. Run: node scripts/hall-photos.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const pdf = join(root, '부산민속예술보존협회/06_사진_영상_팸플릿/송유당/부산민속예술관_송유당_관련_사진.pdf');
const out = join(root, 'src/media');
const post = 'https://www.busanminsok.or.kr/bbs/board.php?bo_table=reference&wr_id=36';
const original = 'https://www.busanminsok.or.kr/bbs/download.php?bo_table=reference&wr_id=36&no=3';

// [key, image number in the PDF, top offset of the 3:2 crop (null when already 3:2), Korean alt, English alt]
const photos = [
  ['songyudang', 0, 60, '붉은 객석 너머로 검은 댄스플로어를 깐 무대와 조명이 보이는 송유당 공연장', 'Songyudang from the seats: red rows, a black dance floor on the stage and the lighting rig.'],
  ['songyudang-stage', 1, null, '나무 무대 바닥이 드러난 송유당 무대와 붉은 객석', 'The Songyudang stage with its wooden floor, seen over the red seats.'],
  ['songyudang-seats', 2, 120, '송유당 무대에서 바라본 세 구역의 붉은 객석과 가운데 계단', 'The view from the Songyudang stage: three blocks of red seats and the centre stairs.'],
  ['songyudang-lobby', 5, null, '창가에 의자가 놓인 송유당 로비 복도', 'The Songyudang lobby corridor with chairs along the windows.'],
  ['dressing-room', 12, 80, '거울과 분장대, 의자가 놓인 부산민속예술관 1층 분장실', 'The ground-floor dressing room with mirrors, make-up tables and chairs.'],
  ['waiting-room', 15, 60, '긴 의자와 텔레비전이 있는 송유당 옆 대기실', 'The waiting room beside Songyudang, with a long bench and a television.'],
  ['changing-room', 16, 60, '분장실 옆 남자 탈의실 입구와 커튼', 'The men’s changing room beside the dressing room.'],
  ['rehearsal-small-1', 6, 60, '창문 아래 거울 벽과 나무 바닥이 있는 부산민속예술관 소연습실1', 'Small rehearsal room 1, with windows above a mirror wall and a wooden floor.'],
  ['rehearsal-small', 8, null, '기둥 옆 거울 벽과 나무 바닥이 있는 부산민속예술관 소연습실2', 'Small rehearsal room 2, with a mirror wall beside a pillar and a wooden floor.'],
  ['rehearsal-large', 10, null, '거울 벽과 나무 바닥이 넓게 깔린 부산민속예술관 대연습실', 'The large rehearsal room with a long mirror wall and wooden floor.'],
];

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
const size = file => run('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]).match(/pixelWidth: (\d+)[\s\S]*pixelHeight: (\d+)/).slice(1).map(Number);

const work = mkdtempSync(join(tmpdir(), 'hall-photos-'));
try {
  run('pdfimages', ['-j', pdf, join(work, 'img')]);
  const catalog = JSON.parse(readFileSync(join(root, 'src/content/media.json'), 'utf8'));
  for (const [key, number, top, ko, en] of photos) {
    const source = join(work, `img-${String(number).padStart(3, '0')}.jpg`);
    let [w, h] = size(source);
    const cropped = join(work, `${key}.jpg`);
    if (top !== null) {
      const height = Math.round(w * 2 / 3);
      // sips ignores a crop that ends exactly on the bottom edge, so stop one row short of it.
      run('sips', ['-c', String(height), String(w), '--cropOffset', String(Math.min(top, h - height - 1)), '0', source, '--out', cropped]);
      h = height;
    } else run('cp', [source, cropped]);
    const widths = w >= 1440 ? [576, 1040, 1440] : [576, w];
    for (const width of widths) {
      run('cwebp', ['-quiet', '-q', '82', '-m', '5', '-resize', String(width), '0', cropped, '-o', join(out, `${key}-${width}.webp`)]);
    }
    const last = widths.at(-1);
    run('sips', ['--resampleWidth', String(last), '-s', 'format', 'jpeg', '-s', 'formatOptions', '83', cropped, '--out', join(out, `${key}.jpg`)]);
    const [, height] = size(join(out, `${key}.jpg`));
    catalog[key] = { width: last, height, widths, alt: [ko, en], post, original };
  }
  writeFileSync(join(root, 'src/content/media.json'), JSON.stringify(catalog, null, 2) + '\n');
  console.log(photos.length, 'Songyudang photos');
} finally {
  rmSync(work, { recursive: true, force: true });
}
