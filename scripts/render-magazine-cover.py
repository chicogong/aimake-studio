#!/usr/bin/env python3
"""Reusable Aimake Studio magazine-grade showcase cover compositor.

Produces 2x supersampled 3:4 portrait (768x1024) or 16:9 landscape (1280x720)
WEBP covers using native macOS Songti + Hiragino Sans + Menlo typography so
every homepage featured work keeps print-magazine craft with zero AI-slop look.

Examples:
  python3 scripts/render-magazine-cover.py \
    --mode portrait \
    --src examples/news-craft-economy-2026/assets/craft-workshop.jpg \
    --out assets/brand/showcase/craft-economy-2026.webp \
    --eyebrow "12.16 消费与文化" \
    --title "真实手艺胜过流量" \
    --subtitle "29% 消费者用 AI 比价后，信任回流匠人" \
    --footer "消费趋势与生活方式" \
    --accent "#c6a274"
"""

import argparse
import os
from PIL import Image, ImageDraw, ImageFont

SERIF_CANDS = [
    ("/System/Library/Fonts/Supplemental/Songti.ttc", 6),
    ("/System/Library/Fonts/Supplemental/Songti.ttc", 2),
    ("/System/Library/Fonts/Supplemental/Songti.ttc", 0),
]
SANS_CANDS = [
    ("/System/Library/Fonts/Hiragino Sans GB.ttc", 0),
    ("/System/Library/Fonts/STHeiti Medium.ttc", 0),
    ("/System/Library/Fonts/Supplemental/Arial Unicode.ttf", 0),
]
MONO_CANDS = [
    ("/System/Library/Fonts/Menlo.ttc", 0),
]


def pick_font(candidates, size):
    for path, idx in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size, index=idx)
            except Exception:
                continue
    return ImageFont.load_default()


def parse_hex_color(value: str):
    h = value.lstrip("#").strip()
    if len(h) != 6:
        return (133, 206, 209)
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def render_portrait(src_jpg, out_webp, eyebrow, title, subtitle, footer, accent, page_label="01 / 04"):
    W, H = 1536, 2048
    im = Image.open(src_jpg).convert("RGB")
    iw, ih = im.size
    target_ratio = W / H
    if iw / ih > target_ratio:
        nw = int(ih * target_ratio)
        left = (iw - nw) // 2
        im = im.crop((left, 0, left + nw, ih))
    else:
        nh = int(iw / target_ratio)
        top = (ih - nh) // 2
        im = im.crop((0, top, iw, top + nh))
    im = im.resize((W, H), Image.Resampling.LANCZOS).convert("RGBA")

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for y in range(0, 340):
        t = max(0.0, 1.0 - y / 340.0)
        od.line([(0, y), (W, y)], fill=(12, 14, 18, int(120 * (t ** 1.4))))
    start_y = int(H * 0.56)
    span_y = float(H - start_y)
    for y in range(start_y, H):
        t = max(0.0, (y - start_y) / span_y)
        od.line([(0, y), (W, y)], fill=(10, 12, 16, int(200 * (t ** 1.35))))
    im = Image.alpha_composite(im, overlay)
    draw = ImageDraw.Draw(im)

    pad = 104
    draw.rectangle([pad, 108, pad + 320, 118], fill=accent + (255,))
    draw.rectangle([pad + 320, 112, W - pad, 115], fill=(255, 255, 255, 110))

    f_eyebrow = pick_font(SANS_CANDS, 34)
    f_mono = pick_font(MONO_CANDS, 30)
    f_title = pick_font(SERIF_CANDS, 104)
    f_sub = pick_font(SANS_CANDS, 40)
    f_foot = pick_font(SANS_CANDS, 28)

    draw.text((pad, 144), eyebrow, font=f_eyebrow, fill=(255, 255, 255, 235))
    pg_w = draw.textlength(page_label, font=f_mono)
    draw.text((W - pad - pg_w, 146), page_label, font=f_mono, fill=(255, 255, 255, 225))
    draw.line([(pad, 202), (W - pad, 202)], fill=(255, 255, 255, 95), width=2)

    title_y = H - 500
    draw.text((pad, title_y), title, font=f_title, fill=(255, 255, 255, 250))
    draw.text((pad, title_y + 162), subtitle, font=f_sub, fill=(238, 240, 244, 225))
    draw.line([(pad, H - 188), (W - pad, H - 188)], fill=(255, 255, 255, 75), width=2)
    draw.text((pad, H - 150), footer, font=f_foot, fill=(225, 228, 232, 190))

    os.makedirs(os.path.dirname(os.path.abspath(out_webp)), exist_ok=True)
    out = im.convert("RGB").resize((768, 1024), Image.Resampling.LANCZOS)
    out.save(out_webp, "WEBP", quality=92, method=6)
    print(f"Saved portrait cover: {out_webp} {out.size}")


def render_landscape(src_jpg, out_webp, eyebrow, title_lines, subtitle, footer, accent, stats, page_label="01 / 04"):
    W, H = 2560, 1440
    im = Image.open(src_jpg).convert("RGB").resize((W, H), Image.Resampling.LANCZOS).convert("RGBA")

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    max_x = int(W * 0.70)
    for x in range(0, max_x):
        t = max(0.0, 1.0 - x / float(max_x))
        od.line([(x, 0), (x, H)], fill=(247, 244, 238, int(195 * (t ** 1.1))))
    im = Image.alpha_composite(im, overlay)
    draw = ImageDraw.Draw(im)

    pad_x, pad_y = 136, 108
    draw.rectangle([pad_x, pad_y, pad_x + 360, pad_y + 10], fill=accent + (255,))
    draw.rectangle([pad_x + 360, pad_y + 4, W - pad_x, pad_y + 7], fill=(28, 32, 38, 55))

    f_eyebrow = pick_font(SANS_CANDS, 36)
    f_mono = pick_font(MONO_CANDS, 32)
    f_title = pick_font(SERIF_CANDS, 112)
    f_sub = pick_font(SANS_CANDS, 42)
    f_stat_num = pick_font(SERIF_CANDS, 68)
    f_stat_lbl = pick_font(SANS_CANDS, 28)
    f_foot = pick_font(SANS_CANDS, 30)

    draw.text((pad_x, pad_y + 34), eyebrow, font=f_eyebrow, fill=(26, 29, 34, 215))
    pg_w = draw.textlength(page_label, font=f_mono)
    draw.text((W - pad_x - pg_w, pad_y + 36), page_label, font=f_mono, fill=(26, 29, 34, 185))
    draw.line([(pad_x, pad_y + 92), (W - pad_x, pad_y + 92)], fill=(26, 29, 34, 55), width=2)

    ty = 330
    for line in title_lines[:2]:
        draw.text((pad_x, ty), line, font=f_title, fill=(18, 22, 28, 250))
        ty += 140
    draw.text((pad_x, ty + 30), subtitle, font=f_sub, fill=(46, 52, 62, 225))

    if stats:
        sx, sy = pad_x, 835
        for num, lbl in stats[:3]:
            draw.rounded_rectangle(
                [sx, sy, sx + 340, sy + 186],
                radius=18,
                fill=(255, 255, 255, 224),
                outline=(26, 29, 34, 42),
                width=2,
            )
            draw.text((sx + 34, sy + 28), num, font=f_stat_num, fill=(22, 42, 78, 250))
            draw.text((sx + 34, sy + 118), lbl, font=f_stat_lbl, fill=(72, 78, 88, 225))
            sx += 368

    draw.line([(pad_x, H - 165), (W - pad_x, H - 165)], fill=(26, 29, 34, 55), width=2)
    draw.text((pad_x, H - 124), footer, font=f_foot, fill=(46, 52, 62, 200))

    os.makedirs(os.path.dirname(os.path.abspath(out_webp)), exist_ok=True)
    out = im.convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
    out.save(out_webp, "WEBP", quality=92, method=6)
    print(f"Saved landscape cover: {out_webp} {out.size}")


def main():
    p = argparse.ArgumentParser(description="Render Aimake Studio magazine-grade WEBP cover.")
    p.add_argument("--mode", choices=["portrait", "landscape"], default="portrait")
    p.add_argument("--src", required=True)
    p.add_argument("--out", required=True)
    p.add_argument("--eyebrow", required=True)
    p.add_argument("--title", required=True, help="Use '|' to split 2 lines in landscape mode")
    p.add_argument("--subtitle", required=True)
    p.add_argument("--footer", required=True)
    p.add_argument("--accent", default="#85ced1")
    p.add_argument("--page", default="01 / 04")
    p.add_argument("--stat", action="append", default=[], help="Optional KPI pill 'VALUE:LABEL' (landscape)")
    args = p.parse_args()

    accent = parse_hex_color(args.accent)
    if args.mode == "portrait":
        render_portrait(args.src, args.out, args.eyebrow, args.title, args.subtitle, args.footer, accent, args.page)
    else:
        stats = [tuple(s.split(":", 1)) for s in args.stat if ":" in s]
        render_landscape(
            args.src,
            args.out,
            args.eyebrow,
            args.title.split("|"),
            args.subtitle,
            args.footer,
            accent,
            stats,
            args.page,
        )


if __name__ == "__main__":
    main()
