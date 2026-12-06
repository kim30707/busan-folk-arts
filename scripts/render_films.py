"""Render the three photo films from the approved Gemini edit list."""
import json
import math
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "src/media"
OUT = MEDIA / "films"
OUT.mkdir(exist_ok=True)
EDITS = json.loads((ROOT / "src/content/film-edits.json").read_text())
FONT = "/System/Library/Fonts/AppleSDGothicNeo.ttc"
SERIF = "/System/Library/Fonts/Supplemental/AppleMyungjo.ttf"
STYLES = {"shorts": (720, 1280, "동래의 다섯 마당", "SHORT FILM"),
          "highlights": (1280, 720, "다섯 종목의 공연 장면", "PERFORMANCE ARCHIVE"),
          "ad": (1280, 720, "동래의 마당을 초대하세요", "PERFORMANCES & WORKSHOPS")}
FPS = 25


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *map(str, args)], check=True)


def draw_text(draw, xy, label, size, fill="white", serif=False, bold=False):
    face = ImageFont.truetype(SERIF if serif else FONT, size, index=0 if serif or not bold else 6)
    draw.text(xy, label, font=face, fill=fill, anchor="lt")


def frame(work, kind, i, cuts):
    w, h, title, kicker = STYLES[kind]
    vertical = h > w
    shot = cuts[i]
    source = Image.open(MEDIA / (shot["image"] + ".jpg")).convert("RGB")
    top, bottom = (132, 864) if vertical else (0, h)
    bg = Image.new("RGB", (w, h), "#142a24")
    bg.paste(ImageOps.fit(source, (w, bottom-top), centering=(.5,.46)), (0,top))
    bg.save(work / "base.jpg", quality=94)
    overlay = Image.new("RGBA", (w,h))
    d = ImageDraw.Draw(overlay)
    margin = 46 if vertical else 65
    if vertical:
        d.rectangle((0,0,w,top), fill="#142a24")
        d.rectangle((0,bottom,w,h), fill="#142a24")
        draw_text(d,(margin,34),'부산민속예술보존협회',28,bold=True)
        draw_text(d,(margin,78),kicker,16,fill="#e6c9a0")
        label_y,cap_y = 915,977
        draw_text(d,(margin,label_y),title,26,fill="#edc99c")
    else:
        for y in range(h):
            opacity = int(200 * max(0,(y-h*.50)/(h*.50))**.8 + 95 * max(0,1-y/100))
            d.line((0,y,w,y),fill=(9,19,15,opacity))
        draw_text(d,(margin,36),'부산민속예술보존협회',25,bold=True)
        draw_text(d,(margin,495),kicker,17,fill="#ffe5be")
        cap_y = 540
    caption=shot["caption"][0]
    capsize = (37 if len(caption)>17 else 43) if vertical else (44 if len(caption)>20 else 50)
    draw_text(d,(margin,cap_y),caption,capsize,serif=True)
    credit = "제57주년 동래민속예술축제  ·  2022.05.07  ·  현장사진"
    draw_text(d,(margin, h-116 if vertical else h-70),credit,18,fill="#ece4d7")
    if kind=="ad" and i==len(cuts)-1:
        draw_text(d,(margin,609),"051-555-0092   |   92@pusanminsok.or.kr",23,bold=True)
    ruler_y=h-45 if vertical else h-29
    for j in range(len(cuts)):
        length=(w-margin*2)/len(cuts)
        d.rectangle((int(margin+j*length),ruler_y,int(margin+(j+1)*length-5),ruler_y+3),
                    fill="#e8b879" if j<=i else "#77837b")
    overlay.save(work / "titles.png")
    if i==0:
        Image.alpha_composite(bg.convert("RGBA"),overlay).convert("RGB").save(OUT/(kind+"-poster.jpg"),quality=86)
    n=shot["seconds"]*FPS
    zoom = "1.045-on*0.00035" if i%2 else "1+on*0.00035"
    filt=(f"[0:v]scale={w*2}:{h*2},zoompan=z='{zoom}':x='iw/2-iw/zoom/2':"
          f"y='ih/2-ih/zoom/2':d={n}:s={w}x{h}:fps={FPS}[photo];"
          "[photo][1:v]overlay=0:0:format=auto,format=yuv420p[v]")
    dest=work/f"{i:02}.mp4"
    ffmpeg("-i",work/"base.jpg","-i",work/"titles.png","-filter_complex_threads","2",
           "-filter_complex",filt,"-map","[v]","-frames:v",n,"-c:v","libx264","-threads","3",
           "-preset","veryfast","-crf","22","-pix_fmt","yuv420p",dest)
    return dest


def soundtrack(path, duration, kind):
    """Original, softly struck tones. No samples or performance audio."""
    rate=24000
    mix=np.zeros(rate*duration)
    beat={"shorts":.49,"highlights":.86,"ad":.52}[kind]
    tones=[146.83,220,293.66,329.63,220,196]
    for i, start in enumerate(np.arange(.18,duration-.35,beat)):
        n=min(int(rate*1.25),len(mix)-int(start*rate))
        t=np.arange(n)/rate
        tone=tones[(i//2 if kind=="highlights" else i)%len(tones)]
        envelope=np.minimum(t/.013,1)*np.exp(-t*(3.4 if i%2 else 2.9))
        wavelet=(np.sin(2*np.pi*tone*t)+.35*np.sin(2*np.pi*tone*2.004*t))*envelope
        mix[int(start*rate):int(start*rate)+n]+=wavelet*(.058 if i%2 else .083)
    mix*=np.minimum(1,np.arange(len(mix))[::-1]/(rate*1.4))
    with wave.open(str(path),"wb") as audio:
        audio.setparams((1,2,rate,0,"NONE","not compressed"))
        audio.writeframes((mix*32767).astype("<i2").tobytes())


def stamp(s):
    return f"{s//3600:02}:{s//60%60:02}:{s%60:02}.000"


for kind,cuts in EDITS.items():
    with tempfile.TemporaryDirectory() as tmp:
        work=Path(tmp)
        files=[frame(work,kind,i,cuts) for i in range(len(cuts))]
        (work/"list.txt").write_text("".join(f"file '{p.name}'\n" for p in files))
        seconds=sum(c["seconds"] for c in cuts)
        soundtrack(work/"audio.wav",seconds,kind)
        ffmpeg("-f","concat","-safe","0","-i",work/"list.txt","-i",work/"audio.wav",
               "-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-b:a","96k",
               "-movflags","+faststart","-t",seconds,OUT/(kind+".mp4"))
        for lang,col in [("ko",0),("en",1)]:
            lines=["WEBVTT",""]
            offset=0
            for shot in cuts:
                lines.extend([f"{stamp(offset)} --> {stamp(offset+shot['seconds'])}",shot["caption"][col],""])
                offset+=shot["seconds"]
            (OUT/f"{kind}-{lang}.vtt").write_text("\n".join(lines)+"\n")
        print(kind,seconds,(OUT/(kind+".mp4")).stat().st_size,flush=True)

