#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Datasetcheck 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (238, 242, 243)
CARD = (251, 252, 254)
INK = (17, 24, 32)
INK2 = (27, 37, 48)
MUT = (70, 82, 94)
FAINT = (86, 99, 112)
RULE = (203, 213, 222)
TEAL = (36, 66, 74)
TEAL_2 = (54, 88, 97)
RUST = (138, 59, 42)
AMBER = (122, 90, 18)
OK = (31, 81, 69)
TRACK = (224, 231, 238)
CREAM = (221, 232, 234)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def sans_b(size):
    return _font(FONT_SANS_B, size)


def serif_b(size):
    return _font(FONT_SERIF_B, size)


def mono(size):
    return _font(FONT_MONO, size)


SVG = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Datasetcheck">\n'
    '<rect width="64" height="64" rx="13" fill="#24424a"/>\n'
    '<rect x="11" y="14" width="42" height="36" rx="3" fill="#dde8ea"/>\n'
    '<rect x="11" y="14" width="42" height="9" rx="3" fill="#f0f4f5"/>\n'
    '<path d="M17 18.5h4M26 18.5h4M35 18.5h4M44 18.5h3" stroke="#24424a" stroke-width="2" stroke-linecap="round"/>\n'
    '<path d="M11 30h42M11 39h42M27 30v20M41 30v20" stroke="#24424a" stroke-width="1.6"/>\n'
    '<rect x="27" y="39" width="14" height="9" fill="#8a3b2a"/>\n'
    '</svg>\n'
)


def table(d, s, cx, cy, paper, ink):
    """데이터세트 대장 — 머리 띠와 3×3 격자, 한 칸은 표시."""
    w, h = 16 * s, 13 * s
    d.rounded_rectangle([cx - w, cy - h, cx + w, cy + h], radius=max(1, int(2 * s)), fill=paper)
    d.rectangle([cx - w, cy - h, cx + w, cy - h + 3.6 * s], fill=ink)
    for i in range(1, 3):
        d.line([cx - w + i * (2 * w / 3), cy - h, cx - w + i * (2 * w / 3), cy + h], fill=ink, width=max(1, int(1.1 * s)))
    for j in range(1, 3):
        d.line([cx - w, cy - h + 3.6 * s + j * (2 * h - 3.6 * s) / 3, cx + w, cy - h + 3.6 * s + j * (2 * h - 3.6 * s) / 3], fill=ink, width=max(1, int(1.1 * s)))
    d.rectangle([cx, cy + 3.6 * s / 2, cx + 2 * w / 3, cy + h - (2 * h - 3.6 * s) / 3], fill=(138, 59, 42))


def icons() -> None:
    (ASSETS / "favicon.svg").write_text(SVG, encoding="utf-8")
    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        s = size / 64
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=TEAL)
        table(d, s * 0.95, 30 * s, 31 * s, CREAM, TEAL)
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(229, 235, 237), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(229, 235, 237), width=1)
    d.rectangle([0, 0, W, 10], fill=TEAL)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=TEAL)
    table(d, 1.15, 88, 84, CREAM, TEAL)
    d.text((136, 50), "Datasetcheck", font=serif_b(38), fill=INK)
    d.text((138, 106), "행정정보 데이터세트 점검 · dataset ledger", font=sans(17), fill=MUT)

    d.text((64, 172), "그 데이터세트,", font=serif_b(52), fill=INK)
    d.text((64, 238), "기록으로 남길 것을", font=serif_b(50), fill=INK)
    d.text((64, 304), "골랐는가", font=serif_b(50), fill=INK)
    d.text((64, 388), "등록·정의·보존기간·처분·갱신·연계·등급·품질.", font=sans(20), fill=INK2)
    d.text((64, 422), "여덟 신호로 대장을 판정합니다.", font=sans(20), fill=INK2)

    d.rounded_rectangle([742, 122, 1146, 520], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((770, 146), "표본 · 한빛시청 2026년 대장", font=sans_b(17), fill=INK)
    d.rounded_rectangle([770, 182, 846, 260], radius=12, fill=(245, 227, 220), outline=RUST, width=2)
    d.text((798, 198), "D", font=serif_b(40), fill=RUST)
    d.text((866, 190), "56.9", font=serif_b(50), fill=TEAL)
    d.text((1006, 218), "/ 100", font=mono(21), fill=FAINT)

    d.text((770, 288), "보존기간 분포", font=sans_b(13), fill=MUT)
    total = 344
    segs = [(int(total * 0.083), TEAL), (int(total * 0.083), TEAL_2), (int(total * 0.75), (143, 162, 173)), (int(total * 0.083), RUST)]
    x = 770
    for w, c in segs:
        d.rectangle([x, 310, x + w - 2, 324], fill=c)
        x += w
    for i, (lab, c) in enumerate([("영구", TEAL), ("준영구", TEAL_2), ("기간", (143, 162, 173)), ("미정", RUST)]):
        xx = 770 + i * 84
        d.rectangle([xx, 338, xx + 10, 348], fill=c)
        d.text((xx + 16, 336), lab, font=sans(13), fill=MUT)

    d.text((770, 380), "갱신 멈춤 2 · 등급 없음 1", font=sans_b(16), fill=RUST)
    d.text((770, 406), "처분 없음 1 · 연계 끊김 2", font=sans(14), fill=MUT)
    d.text((770, 432), "데이터세트 12건 · 지적 24건", font=sans(15), fill=MUT)
    d.text((770, 470), "전송 0 · 서버 0 · KO/EN", font=sans(14), fill=FAINT)

    d.text((64, 540), "changgi.github.io/datasetcheck · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
