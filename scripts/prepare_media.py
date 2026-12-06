"""Rebuild the site's image derivatives from the association's supplied archive."""

import io
import json
import subprocess
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "부산민속예술보존협회" / "06_사진_영상_팸플릿"
OUTPUT = ROOT / "src" / "media"
OFFICIAL = "https://www.busanminsok.or.kr/bbs/board.php"
SOURCES = {r["file"]: r["url"] for r in json.loads((ARCHIVE / "다운로드_원본_출처.json").read_text())}

# Each image comes from the association's gallery of the 7 May 2022 festival.
GALLERIES = {
    "동래야류": ("yagallery", 7),
    "동래학춤": ("hakgallery", 3),
    "동래지신밟기": ("jigallery", 2),
    "동래고무": ("gomugallery", 1),
    "동래한량춤": ("hangallery", 1),
}
PHOTOS = [
    ("fan-close", "동래한량춤", 6, "갓을 쓴 춤꾼들이 고개를 숙이고 부채를 들어 올리는 모습", "Dancers bow their heads beneath black hats and lift open fans."),
    ("fan", "동래한량춤", 7, "흰 도포를 입은 춤꾼들이 부채를 펴고 팔을 뻗는 모습", "Dancers extend their arms with open fans above their white robes."),
    ("fan-above", "동래한량춤", 3, "마당에 간격을 두고 선 한량춤 춤꾼들을 위에서 본 장면", "An overhead view of the fan dancers spaced across the courtyard."),
    ("mask", "동래야류", 7, "흰 도포 차림의 인물과 붉은 옷의 탈 쓴 인물이 마주한 장면", "Two masked characters face each other, one in white and the other in red."),
    ("mask-play", "동래야류", 5, "탈을 쓴 검은 옷의 인물이 마당 가운데 선 장면", "A masked figure in a dark costume stands in the centre of the playing space."),
    ("mask-yard", "동래야류", 10, "서로 다른 탈과 의상을 갖춘 연희자들이 마당에 모인 장면", "An ensemble of masked performers in different costumes in the courtyard."),
    ("crane", "동래학춤", 4, "갓을 쓴 동래학춤 춤꾼들이 흰 도포의 넓은 소매를 펼치는 모습", "Crane dancers spread the wide white sleeves of their robes."),
    ("crane-above", "동래학춤", 7, "나무 그림자가 드리운 마당에서 학춤을 추는 대열을 위에서 본 장면", "An overhead view of the crane dancers moving through patches of tree shade."),
    ("crane-line", "동래학춤", 2, "검은 갓과 흰 도포 차림으로 팔을 뻗는 학춤의 팔사위", "A line of crane dancers in black hats reaching out with one arm."),
    ("village", "동래지신밟기", 2, "색색의 고깔을 쓴 풍물패와 붉은 옷의 연희자가 어울린 장면", "A folk ensemble in coloured pompom headdresses gathers around a performer in red."),
    ("village-drums", "동래지신밟기", 5, "작은 북을 높이 들어 줄지어 선 동래지신밟기 풍물패", "Members of the village ensemble hold their small drums aloft in a line."),
    ("village-yard", "동래지신밟기", 9, "야외 객석 앞 마당에 모여 연희하는 풍물패", "The village ensemble performing in front of the outdoor audience."),
    ("drum", "동래고무", 1, "초록 저고리와 붉은 치마를 입은 무원들이 북 주위에서 소매를 펴는 장면", "Drum dancers in green jackets and red skirts open their sleeves around the drum."),
    ("drum-yard", "동래고무", 9, "관객 앞에서 동래고무 무원들이 대형을 지어 춤추는 장면", "The drum dancers form a circle in front of the festival audience."),
    ("hall", "동래고무", 7, "나무 사이 부산민속예술관 앞 놀이마당에서 열린 동래고무 공연", "A drum dance in the tree-lined courtyard in front of the Busan Folk Arts Center."),
    ("musicians", "동래고무", 5, "야외 천막 아래에 앉아 동래고무 반주를 연주하는 악사들", "Musicians seated together under a canopy, accompanying the drum dance."),
]
HEROES = {"fan-close", "drum-yard", "crane", "mask", "village"}
BOOKLETS = [
    ("joint-2026", "2026_부산시_무형유산_합동공개행사.pdf", 59),
    ("festival-2026", "동래민속예술축제_금강미래연희동행.pdf", 68),
    ("ritual-2026", "동래지신밟기_성주신을울러메고.pdf", 67),
]


def first_page(path, options):
    result = subprocess.run(
        ["pdftoppm", "-q", "-f", "1", "-l", "1", "-singlefile", *options, "-png", str(path)],
        check=True, stdout=subprocess.PIPE,
    )
    return Image.open(io.BytesIO(result.stdout)).convert("RGB")


def make_brand(pdf):
    # The full Korean / English lockup appears in the host credit on page one.
    art = first_page(pdf, ["-r", "600", "-x", "880", "-y", "6620", "-W", "1060", "-H", "354"])
    art = art.crop((108, 74, 978, 230))
    background = art.getpixel((0, 0))
    rgba = art.convert("RGBA")
    rgba.putdata([(*p, 0 if max(abs(a - b) for a, b in zip(p, background)) < 7 else 255)
                  for p in art.getdata()])
    rgba.save(OUTPUT / "association.png", optimize=True)
    symbol = rgba.crop((0, 0, 288, 156))
    square = Image.new("RGBA", (192, 192), (255, 255, 255, 0))
    symbol.thumbnail((184, 130), Image.Resampling.LANCZOS)
    square.alpha_composite(symbol, ((192 - symbol.width) // 2, (192 - symbol.height) // 2))
    square.save(OUTPUT / "symbol.png", optimize=True)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    catalog = {}
    for key, name, number, ko, en in PHOTOS:
        relative = f"공연사진/{name}/축제_2022-05-07_{number:02d}.jpg"
        with Image.open(ARCHIVE / relative) as original:
            source = ImageOps.exif_transpose(original).convert("RGB")
            widths = [576, 1040, 1760] if key in HEROES else [576, 1040]
            for width in widths:
                height = round(source.height * width / source.width)
                version = source.resize((width, height), Image.Resampling.LANCZOS)
                version.save(OUTPUT / f"{key}-{width}.webp", quality=82, method=5)
                if width == widths[-1]:
                    version.save(OUTPUT / f"{key}.jpg", quality=83, optimize=True, progressive=True)
            board, number = GALLERIES[name]
            catalog[key] = dict(width=widths[-1], height=height, widths=widths, alt=[ko, en],
                                post=f"{OFFICIAL}?bo_table={board}&wr_id={number}", original=SOURCES[relative])
    for key, name, number in BOOKLETS:
        pdf = ARCHIVE / "공식_팸플릿" / name
        cover = first_page(pdf, ["-scale-to", "760"])
        if key == "festival-2026":
            # Remove the printer's crop marks outside the final cover.
            w, h = cover.size
            cover = cover.crop((round(w * .055), round(h * .043), round(w * .95), round(h * .955)))
        cover.thumbnail((420, 575), Image.Resampling.LANCZOS)
        cover.save(OUTPUT / f"{key}.jpg", quality=86, optimize=True)
        if key == "joint-2026":
            make_brand(pdf)
    (ROOT / "src" / "content" / "media.json").write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
