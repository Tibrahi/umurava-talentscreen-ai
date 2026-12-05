#!/usr/bin/env python3
"""TalentScreen AI — 30s demo video renderer + WebM muxer (pure stdlib + PIL/numpy).

Scenes mirror the real UI strings/layouts from the codebase:
  S1 Dashboard  (0-5s)    S2 Applicants ingest (5-11s)  S3 Screening run (11-17s)
  S4 Results    (17-26s)  S5 End card (26-30s)
Output: 1280x720, 12fps, VP8-in-WebM (accepted by the Agensi form).
"""
import io
import math
import os
import struct
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
FPS = 12
DUR = 30
NFRAMES = FPS * DUR
OUT_DIR = "/tmp/demovid"

# ---- palette (from the real app) ----
BG = (244, 246, 250)
WHITE = (255, 255, 255)
INK = (17, 24, 39)
GRAY = (107, 114, 128)
GRAY_D = (55, 65, 81)
LINE = (229, 231, 235)
NAVY = (15, 23, 42)
NAVY2 = (30, 41, 59)
EMERALD = (16, 185, 129)
EMERALD_D = (5, 150, 105)
BLUE = (29, 78, 216)
AMBER_BG = (254, 243, 199)
GREEN_BG = (209, 250, 229)
GREEN_FG = (6, 95, 70)
BLUE_BG = (219, 234, 254)
BLUE_FG = (30, 64, 175)
AMBER_FG = (146, 64, 14)
RED_BG = (254, 226, 226)
RED_FG = (153, 27, 27)
PURPLE_BG = (243, 232, 255)
PURPLE_FG = (109, 40, 217)
ORANGE_BG = (255, 237, 213)
ORANGE_FG = (194, 65, 12)

FD = "/usr/share/fonts/truetype/dejavu/"
_fonts = {}


def font(size, bold=False):
    key = (size, bold)
    if key not in _fonts:
        path = FD + ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf")
        _fonts[key] = ImageFont.truetype(path, size)
    return _fonts[key]


def clamp(v, a=0.0, b=1.0):
    return max(a, min(b, v))


def win(t, start, dur):
    """Progress 0..1 of time t inside [start, start+dur]."""
    if dur <= 0:
        return 1.0 if t >= start else 0.0
    return clamp((t - start) / dur)


def ease(p):
    return 1 - (1 - clamp(p)) ** 3


def lerp(a, b, p):
    return a + (b - a) * clamp(p)


def new_canvas():
    return Image.new("RGBA", (W, H), BG + (255,))


def hgradient(w, h, c1, c2):
    t = np.linspace(0, 1, w, dtype=np.float32)[None, :, None]
    a = np.array(c1, dtype=np.float32).reshape(1, 1, 3)
    b = np.array(c2, dtype=np.float32).reshape(1, 1, 3)
    arr = (a + (b - a) * t).astype(np.uint8)
    arr = np.repeat(arr, h, axis=0)
    return Image.fromarray(arr, "RGB")


def rr(d, box, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)


def txt(d, xy, s, size=20, bold=False, fill=INK, anchor="la"):
    d.text(xy, s, font=font(size, bold), fill=fill + ((255,) if len(fill) == 3 else ()), anchor=anchor)


def txt_alpha(base, xy, s, size=20, bold=False, fill=INK, anchor="la", alpha=255):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.text(xy, s, font=font(size, bold), fill=fill + (int(alpha),), anchor=anchor)
    base.alpha_composite(layer)


def dashed_rr(img, box, r, color, width=3, dash=12, gap=8):
    x0, y0, x1, y1 = box
    d = ImageDraw.Draw(img)
    # straight runs (skip rounded corners for dashes)
    for x in range(x0 + r, x1 - r, dash + gap):
        d.line([(x, y0), (min(x + dash, x1 - r), y0)], fill=color, width=width)
        d.line([(x, y1), (min(x + dash, x1 - r), y1)], fill=color, width=width)
    for y in range(y0 + r, y1 - r, dash + gap):
        d.line([(x0, y), (x0, min(y + dash, y1 - r))], fill=color, width=width)
        d.line([(x1, y), (x1, min(y + dash, y1 - r))], fill=color, width=width)
    for cx, cy, a0, a1 in [(x0 + r, y0 + r, 180, 270), (x1 - r, y0 + r, 270, 360),
                           (x0 + r, y1 - r, 90, 180), (x1 - r, y1 - r, 0, 90)]:
        d.arc([cx - r, cy - r, cx + r, cy + r], a0, a1, fill=color, width=width)


def score_colors(s):
    if s >= 80:
        return GREEN_BG, GREEN_FG
    if s >= 65:
        return BLUE_BG, BLUE_FG
    if s >= 45:
        return AMBER_BG, AMBER_FG
    return RED_BG, RED_FG


# ---------- shared components ----------
NAV = [("Dashboard", "D"), ("Jobs", "J"), ("Applicants", "A"), ("Screenings", "S")]


def browser_bar(img, url):
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 46], fill=(250, 250, 250, 255))
    for i, c in enumerate([(239, 68, 68), (245, 158, 11), (34, 197, 94)]):
        d.ellipse([18 + i * 26, 15, 36 + i * 26, 33], fill=c + (255,))
    rr(d, [110, 9, W - 24, 37], 9, fill=(238, 240, 244, 255))
    txt(d, (128, 23), url, size=17, fill=GRAY_D, anchor="lm")
    d.line([(0, 46), (W, 46)], fill=LINE + (255,), width=1)


def sidebar(img, active=0):
    d = ImageDraw.Draw(img)
    d.rectangle([0, 46, 208, H], fill=NAVY + (255,))
    txt(d, (24, 66), "Umurava AI", size=21, bold=True, fill=WHITE)
    d.line([(0, 100), (208, 100)], fill=(79, 120, 198, 255), width=1)
    y = 120
    for i, (label, short) in enumerate(NAV):
        on = (i == active)
        if on:
            rr(d, [14, y, 194, y + 52], 10, fill=WHITE)
        rr(d, [24, y + 9, 58, y + 43], 7,
           fill=(EMERALD + (255,)) if on else ((48, 63, 95, 255)))
        txt(d, (41, y + 26), short, size=17, bold=True,
            fill=(NAVY if on else WHITE), anchor="mm")
        txt(d, (70, y + 26), label, size=18, bold=on,
            fill=(NAVY if on else WHITE), anchor="lm")
        y += 62


def caption_bar(img, text):
    if not text:
        return
    d = ImageDraw.Draw(img)
    f = font(23, False)
    bb = d.textbbox((0, 0), text, font=f)
    tw = bb[2] - bb[0] + 56
    x0 = (W - tw) // 2
    rr(d, [x0, H - 62, x0 + tw, H - 18], 22, fill=(15, 23, 42, 228))
    d.text((W // 2, H - 40), text, font=f, fill=(255, 255, 255, 255), anchor="mm")


def score_badge(img, x, y, score, s=62):
    d = ImageDraw.Draw(img)
    bg, fg = score_colors(score)
    rr(d, [x, y, x + s, y + s], 13, fill=bg + (255,), outline=fg + (255,), width=2)
    txt(d, (x + s / 2, y + s / 2 - 8), str(score), size=24 if s >= 60 else 20,
        bold=True, fill=fg, anchor="mm")
    txt(d, (x + s / 2, y + s / 2 + 15), "/100", size=12, fill=fg, anchor="mm")


def rec_pill(img, x, y, rec):
    d = ImageDraw.Draw(img)
    bg, fg = score_colors(90 if rec == "Strongly Recommend" else
                          75 if rec == "Recommend" else 55)
    f = font(14, True)
    bb = d.textbbox((0, 0), rec, font=f)
    w = bb[2] - bb[0] + 24
    rr(d, [x, y, x + w, y + 30], 8, fill=bg + (255,))
    d.text((x + 12, y + 15), rec, font=f, fill=fg + (255,), anchor="lm")
    return w


def metric_card(img, x, y, w, label, value):
    d = ImageDraw.Draw(img)
    rr(d, [x, y, x + w, y + 118], 14, fill=WHITE, outline=LINE + (255,), width=1)
    txt(d, (x + 22, y + 26), label, size=17, fill=GRAY)
    txt(d, (x + 22, y + 82), value, size=44, bold=True, fill=EMERALD_D, anchor="lm")


def activity_row(img, x, y, w, title, sub, status, p):
    if p <= 0:
        return
    a = int(255 * clamp(p * 1.4))
    dx = int(30 * (1 - ease(p)))
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rr(d, [x + dx, y, x + dx + w, y + 64], 10, fill=(249, 250, 251, a))
    d.text((x + dx + 18, y + 20), title, font=font(17, True), fill=INK + (a,))
    d.text((x + dx + 18, y + 44), sub, font=font(14), fill=GRAY + (a,))
    done = status == "Completed"
    pw = 108
    rr(d, [x + dx + w - pw - 16, y + 17, x + dx + w - 16, y + 47], 15,
       fill=((GREEN_BG if done else BLUE_BG) + (a,)))
    d.text((x + dx + w - 16 - pw / 2, y + 32), status, font=font(14, True),
           fill=((GREEN_FG if done else BLUE_FG) + (a,)), anchor="mm")
    img.alpha_composite(layer)


def applicant_row(img, x, y, w, name, email, skills, exp, source, badge_kind, p):
    if p <= 0:
        return
    a = int(255 * clamp(p * 1.4))
    dx = int(36 * (1 - ease(p)))
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rr(d, [x + dx, y, x + dx + w, y + 78], 12, fill=WHITE + (a,),
       outline=LINE + (a,), width=1)
    # avatar
    d.ellipse([x + dx + 16, y + 17, x + dx + 54, y + 55], fill=NAVY + (a,))
    d.text((x + dx + 35, y + 36), name[0], font=font(19, True),
           fill=WHITE + (a,), anchor="mm")
    d.text((x + dx + 68, y + 20), name, font=font(17, True), fill=INK + (a,))
    d.text((x + dx + 68, y + 44), email, font=font(13), fill=GRAY + (a,))
    sx = x + dx + 330
    for s in skills[:3]:
        f = font(12)
        bb = d.textbbox((0, 0), s, font=f)
        sw = bb[2] - bb[0] + 18
        rr(d, [sx, y + 26, sx + sw, y + 50], 12, fill=(243, 244, 246, a))
        d.text((sx + 9, y + 38), s, font=f, fill=GRAY_D + (a,), anchor="lm")
        sx += sw + 8
    d.text((x + dx + 560, y + 39), exp, font=font(14, True), fill=GRAY_D + (a,), anchor="lm")
    # source + status badges
    sb = {"CSV": (PURPLE_BG, PURPLE_FG), "PDF": (ORANGE_BG, ORANGE_FG),
          "JSON": (BLUE_BG, BLUE_FG)}.get(source, (BLUE_BG, BLUE_FG))
    rr(d, [x + dx + w - 218, y + 24, x + dx + w - 158, y + 52], 13, fill=sb[0] + (a,))
    d.text((x + dx + w - 188, y + 38), source, font=font(12, True),
           fill=sb[1] + (a,), anchor="mm")
    if badge_kind == "Structured":
        rr(d, [x + dx + w - 148, y + 24, x + dx + w - 16, y + 52], 8,
           fill=GREEN_BG + (a,))
        d.text((x + dx + w - 82, y + 38), "Structured", font=font(12, True),
               fill=GREEN_FG + (a,), anchor="mm")
    elif badge_kind == "Duplicate":
        rr(d, [x + dx + w - 148, y + 24, x + dx + w - 16, y + 52], 8,
           fill=AMBER_BG + (a,))
        d.text((x + dx + w - 82, y + 38), "Duplicate", font=font(12, True),
               fill=AMBER_FG + (a,), anchor="mm")
    img.alpha_composite(layer)


def result_row(img, x, y, w, rank, name, detail, score, rec, p):
    if p <= 0:
        return
    a = int(255 * clamp(p * 1.4))
    dx = int(40 * (1 - ease(p)))
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rr(d, [x + dx, y, x + dx + w, y + 88], 12, fill=WHITE + (a,),
       outline=LINE + (a,), width=1)
    # rank circle
    d.ellipse([x + dx + 14, y + 25, x + dx + 48, y + 59], fill=EMERALD_D + (a,))
    d.text((x + dx + 31, y + 42), "#%d" % rank, font=font(13, True),
           fill=WHITE + (a,), anchor="mm")
    d.text((x + dx + 62, y + 22), name, font=font(18, True), fill=INK + (a,))
    d.text((x + dx + 62, y + 48), detail, font=font(13), fill=GRAY + (a,))
    img.alpha_composite(layer)
    # score badge + pill drawn opaque-ish (simpler: full alpha scaled box)
    if p > 0.35:
        q = clamp((p - 0.35) / 0.65)
        sc = Image.new("RGBA", img.size, (0, 0, 0, 0))
        score_badge(sc, x + dx + w - 252, y + 13, score, 62)
        bg, fg = score_colors(score)
        f = font(13, True)
        bb = ImageDraw.Draw(sc).textbbox((0, 0), rec, font=f)
        pw = bb[2] - bb[0] + 22
        dd = ImageDraw.Draw(sc)
        rr(dd, [x + dx + w - 174, y + 29, x + dx + w - 174 + pw, y + 57], 8,
           fill=bg + (255,))
        dd.text((x + dx + w - 174 + 11, y + 43), rec, font=f, fill=fg + (255,), anchor="lm")
        # fade by blending
        img.alpha_composite(Image.blend(Image.new("RGBA", img.size, (0, 0, 0, 0)), sc, q))


def file_chip(img, x, y, fname, kind):
    d = ImageDraw.Draw(img)
    bg, fg = (PURPLE_BG, PURPLE_FG) if kind == "CSV" else (ORANGE_BG, ORANGE_FG)
    rr(d, [x, y, x + 250, y + 52], 10, fill=bg + (255,), outline=fg + (255,), width=2)
    rr(d, [x + 12, y + 12, x + 56, y + 40], 6, fill=fg + (255,))
    txt(d, (x + 34, y + 26), kind[0], size=15, bold=True, fill=WHITE, anchor="mm")
    txt(d, (x + 66, y + 26), fname, size=15, bold=True, fill=fg, anchor="lm")


def cursor(img, x, y):
    d = ImageDraw.Draw(img)
    pts = [(x, y), (x, y + 30), (x + 8, y + 23), (x + 12, y + 31),
           (x + 15, y + 29), (x + 11, y + 21), (x + 19, y + 21)]
    d.polygon(pts, fill=WHITE, outline=(17, 24, 39, 255))


# ---------- scenes ----------
def scene_dashboard(t):
    img = new_canvas()
    d = ImageDraw.Draw(img)
    browser_bar(img, "localhost:3000/dashboard")
    sidebar(img, 0)
    X, CW = 232, 1024
    # gradient banner
    grad = hgradient(CW, 130, EMERALD_D, BLUE)
    img.paste(grad, (X, 66))
    txt(d, (X + 28, 100), "Recruiter Command Center", size=30, bold=True, fill=WHITE)
    txt(d, (X + 28, 140), "Manage jobs, ingest applicants, and run Gemini-powered rankings.",
        size=17, fill=WHITE)
    # metric cards count up
    p = ease(win(t, 0.4, 1.8))
    vals = [str(int(12 * p)), str(int(248 * p)), str(int(36 * p))]
    labels = ["Active Jobs", "Total Applicants", "Screening Runs"]
    for i in range(3):
        metric_card(img, X + i * 352, 212, 328, labels[i], vals[i])
    # latest activity
    rr(d, [X, 346, X + CW, 630], 14, fill=WHITE, outline=LINE + (255,), width=1)
    txt(d, (X + 24, 372), "Latest Screening Activity", size=20, bold=True, fill=INK)
    acts = [("Screening #a3f9c1", "Top 10 shortlist configuration", "Completed"),
            ("Screening #77bd20", "Top 20 shortlist configuration", "Completed"),
            ("Screening #e51c8a", "Top 10 shortlist configuration", "Processing")]
    y = 400
    for i, (ti, su, st) in enumerate(acts):
        activity_row(img, X + 24, y, CW - 48, ti, su, st, win(t, 1.8 + i * 0.5, 0.8))
        y += 74
    caption_bar(img, "Hundreds of applicants. One command center.")
    return img


APPS = [
    ("Diane M.", "diane.m@example.com", ["Node.js", "React", "PostgreSQL"], "5.2y exp", "PDF", "Structured"),
    ("Eric N.", "eric.n@example.com", ["TypeScript", "Node.js", "AWS"], "3.1y exp", "PDF", "Structured"),
    ("Aline K.", "aline.k@example.com", ["React", "Leadership", "MySQL"], "6.0y exp", "CSV", None),
    ("Brian T.", "brian.t@example.com", ["Python", "React", "Docker"], "4.0y exp", "JSON", None),
    ("Kevin H.", "kevin.h@example.com", ["Java", "Spring", "SQL"], "5.0y exp", "CSV", "Duplicate"),
]


def scene_applicants(t):
    img = new_canvas()
    d = ImageDraw.Draw(img)
    browser_bar(img, "localhost:3000/applicants")
    sidebar(img, 2)
    X, CW = 232, 1024
    txt(d, (X, 78), "Applicants", size=26, bold=True, fill=INK)
    # drop zone
    zx, zy, zw, zh = X, 116, 480, 200
    rr(d, [zx, zy, zx + zw, zy + zh], 14, fill=WHITE, outline=LINE + (255,), width=1)
    dashed_rr(img, [zx + 12, zy + 12, zx + zw - 12, zy + zh - 12], 10, EMERALD_D)
    txt(d, (zx + zw / 2, zy + 40), "Drop files to upload", size=17, bold=True,
        fill=GRAY_D, anchor="ma")
    txt(d, (zx + zw / 2, zy + 66), "JSON · CSV · Excel · PDF · URL", size=14,
        fill=GRAY, anchor="ma")
    chips = [("candidates.csv", "CSV"), ("resume_diane.pdf", "PDF"), ("resume_eric.pdf", "PDF")]
    for i, (fn, kind) in enumerate(chips):
        p = ease(win(t, 0.3 + i * 0.5, 0.6))
        if p > 0:
            final_y = zy + 84 + i * 34
            cy = lerp(zy - 60, final_y, p)
            bg, fg = (PURPLE_BG, PURPLE_FG) if kind == "CSV" else (ORANGE_BG, ORANGE_FG)
            cx0 = zx + (zw - 380) / 2
            rr(d, [cx0, cy, cx0 + 380, cy + 30], 8, fill=bg + (255,),
               outline=fg + (255,), width=2)
            txt(d, (cx0 + 14, cy + 15), kind, size=12, bold=True, fill=fg, anchor="lm")
            txt(d, (cx0 + 62, cy + 15), fn, size=13, bold=True, fill=fg, anchor="lm")
    landed = sum(1 for i in range(3) if win(t, 0.3 + i * 0.5, 0.6) >= 1)
    if landed == 3:
        txt(d, (zx + zw / 2, zy + zh - 11), "+3 applicants added", size=13,
            bold=True, fill=EMERALD_D, anchor="ma")
    # tabs card
    rr(d, [X + 512, 116, X + CW, 316], 14, fill=WHITE, outline=LINE + (255,), width=1)
    txt(d, (X + 536, 142), "Import sources", size=17, bold=True, fill=INK)
    for i, s in enumerate(["JSON", "CSV", "Excel", "PDF", "URL"]):
        on = s in ("CSV", "PDF")
        rr(d, [X + 536 + (i % 3) * 150, 168 + (i // 3) * 56,
              X + 536 + (i % 3) * 150 + 134, 168 + (i // 3) * 56 + 44], 10,
           fill=((GREEN_BG if on else (243, 244, 246)) + (255,)))
        txt(d, (X + 536 + (i % 3) * 150 + 67, 168 + (i // 3) * 56 + 22), s,
            size=15, bold=True, fill=(GREEN_FG if on else GRAY_D), anchor="mm")
    # applicant rows (4 fit above the caption bar; 5th implied by counter)
    y = 330
    for i, (nm, em, sk, ex, so, bd) in enumerate(APPS[:4]):
        applicant_row(img, X, y, CW, nm, em, sk, ex, so, bd, win(t, 1.6 + i * 0.55, 0.8))
        y += 80
    if win(t, 3.8, 0.6) > 0:
        txt_alpha(img, (X + CW - 8, 648), "+ 247 more applicants", size=14,
                  bold=True, fill=GRAY_D, anchor="rm", alpha=255 * win(t, 3.8, 0.6))
    caption_bar(img, "Ingest PDF, CSV, Excel, JSON or URL in seconds.")
    return img


def scene_screening(t):
    img = new_canvas()
    d = ImageDraw.Draw(img)
    browser_bar(img, "localhost:3000/screenings")
    sidebar(img, 3)
    X, CW = 232, 1024
    # trigger panel
    rr(d, [X, 66, X + CW, 300], 16, fill=WHITE, outline=LINE + (255,), width=1)
    rr(d, [X, 66, X + CW, 140], 16, fill=NAVY + (255,))
    d.rectangle([X, 110, X + CW, 140], fill=NAVY + (255,))  # square bottom of header
    d.ellipse([X + 24, 84, X + 60, 120], fill=EMERALD + (255,))
    cx, cy = X + 42, 102
    d.polygon([(cx + 4, cy - 15), (cx - 9, cy + 3), (cx - 1, cy + 3),
               (cx - 5, cy + 15), (cx + 9, cy - 3), (cx + 1, cy - 3)],
              fill=WHITE)
    txt(d, (X + 74, 92), "AI Screening", size=20, bold=True, fill=WHITE)
    txt(d, (X + 74, 116), "Gemini evaluates all applicants at once against the selected job",
        size=14, fill=(180, 190, 210))
    # controls
    rr(d, [X + 24, 164, X + 520, 214], 10, fill=(249, 250, 251, 255),
       outline=LINE + (255,), width=2)
    txt(d, (X + 44, 189), "Senior Backend Engineer", size=17, fill=INK, anchor="lm")
    txt(d, (X + 496, 189), "v", size=15, bold=True, fill=GRAY, anchor="mm")
    rr(d, [X + 544, 164, X + 680, 214], 10, fill=WHITE, outline=LINE + (255,), width=2)
    txt(d, (X + 612, 189), "Top 10", size=17, bold=True, fill=GRAY_D, anchor="mm")
    pressed = win(t, 1.5, 0.3) >= 1
    rr(d, [X + 704, 164, X + CW - 24, 214], 10,
       fill=((EMERALD_D if not pressed else (4, 120, 87)) + (255,)))
    txt(d, (X + (704 + CW - 24) / 2, 189), "Analyzing..." if pressed else "Run Screening",
        size=17, bold=True, fill=WHITE, anchor="mm")
    txt(d, (X + 24, 236), "248 applicants  ·  skills: Node.js, React, TypeScript, PostgreSQL  ·  3+ yrs",
        size=14, fill=GRAY)
    # cursor click
    cp = ease(win(t, 0.4, 1.1))
    if cp < 1 or win(t, 1.5, 0.5) < 1:
        cursor(img, lerp(400, X + 830, cp), lerp(500, 200, cp))
    # progress panel
    rr(d, [X, 316, X + CW, 630], 16, fill=WHITE, outline=LINE + (255,), width=1)
    if not pressed:
        txt(d, (X + CW / 2, 470), "Select a job and press Run Screening", size=18,
            fill=GRAY, anchor="mm")
    else:
        txt(d, (X + 28, 348), "Gemini is analyzing all candidates...", size=19,
            bold=True, fill=INK)
        # shimmer cards
        for r in range(2):
            for c in range(3):
                cx, cy = X + 28 + c * 322, 380 + r * 118
                rr(d, [cx, cy, cx + 296, cy + 100], 10, fill=(243, 244, 246, 255))
                # moving band
                band_w = 120
                span = 296 + band_w * 2
                off = ((t * 260) % span) - band_w
                band = Image.new("RGBA", img.size, (0, 0, 0, 0))
                bd = ImageDraw.Draw(band)
                bd.polygon([(cx + off, cy), (cx + off + band_w, cy),
                            (cx + off + band_w - 40, cy + 100),
                            (cx + off - 40, cy + 100)], fill=(255, 255, 255, 130))
                mask = Image.new("L", img.size, 0)
                ImageDraw.Draw(mask).rounded_rectangle([cx, cy, cx + 296, cy + 100],
                                                       radius=10, fill=255)
                img.paste(Image.alpha_composite(img, band), (0, 0), mask)
    caption_bar(img, "Score every candidate against the role.")
    return img


RESULTS = [
    (1, "Diane M.", "4/4 skills · 5.2 yrs · BSc Computer Science", 92, "Strongly Recommend"),
    (2, "Eric N.", "4/4 skills · 3.1 yrs · BSc Computer Science", 88, "Strongly Recommend"),
    (3, "Aline K.", "3/4 skills · 6.0 yrs · Tech Lead", 84, "Recommend"),
    (4, "Brian T.", "3/4 skills · 4.0 yrs · OSS portfolio", 79, "Recommend"),
    (5, "Sandrine U.", "4/4 skills · 2.4 yrs · MSc Software Eng.", 76, "Recommend"),
]


def scene_results(t):
    img = new_canvas()
    d = ImageDraw.Draw(img)
    browser_bar(img, "localhost:3000/screenings")
    sidebar(img, 3)
    X, CW = 232, 1024
    rr(d, [X, 66, X + CW, 150], 14, fill=WHITE, outline=LINE + (255,), width=1)
    txt(d, (X + 28, 108), "Screening Results", size=24, bold=True, fill=INK, anchor="lm")
    rr(d, [X + 300, 88, X + 420, 128], 20, fill=GREEN_BG + (255,))
    txt(d, (X + 360, 108), "Top 10", size=16, bold=True, fill=GREEN_FG, anchor="mm")
    txt(d, (X + CW - 28, 108), "45 evaluated", size=15, fill=GRAY, anchor="rm")
    y = 162
    for rk, nm, de, sc, rc in RESULTS:
        result_row(img, X, y, CW, rk, nm, de, sc, rc, win(t, 0.3 + (rk - 1) * 0.65, 0.9))
        y += 78
    # spotlight slides in
    p = ease(win(t, 4.2, 1.2))
    if p > 0:
        pw, ph = 560, 250
        px = lerp(X + CW + 40, X + CW - pw, p)
        py = 372
        panel = Image.new("RGBA", img.size, (0, 0, 0, 0))
        pd = ImageDraw.Draw(panel)
        pd.rounded_rectangle([px, py, px + pw, py + ph], radius=14,
                             fill=(15, 23, 42, 245), outline=EMERALD + (255,), width=2)
        pd.text((px + 26, py + 26), "#1  Diane M.  ·  92/100", font=font(20, True),
                fill=WHITE + (255,))
        pd.text((px + 26, py + 62), "Strongly Recommend", font=font(15, True),
                fill=EMERALD + (255,))
        pd.text((px + 26, py + 100), "+ Full skill coverage, 4-yr PostgreSQL depth",
                font=font(14), fill=(220, 230, 240, 255))
        pd.text((px + 26, py + 128), "+ Current fintech role matches domain",
                font=font(14), fill=(220, 230, 240, 255))
        pd.text((px + 26, py + 156), "! Confirm system-design depth at interview",
                font=font(14), fill=(252, 211, 77, 255))
        pd.text((px + 26, py + 196), "Scores computed deterministically · missing = 0",
                font=font(12), fill=(150, 165, 190, 255))
        img.alpha_composite(panel)
    caption_bar(img, "Ranked shortlist - every score explained.")
    return img


def scene_endcard(t):
    grad = hgradient(W, H, (5, 150, 105), (30, 41, 59))
    img = grad.convert("RGBA")
    d = ImageDraw.Draw(img)
    p1 = ease(win(t, 0.1, 0.7))
    if p1 > 0:
        r = int(64 * p1)
        d.ellipse([W / 2 - r, 150 - r, W / 2 + r, 150 + r], fill=WHITE)
        if p1 > 0.5:
            txt(d, (W / 2, 150), "TS", size=52, bold=True, fill=EMERALD_D, anchor="mm")
    if win(t, 0.5, 0.6) > 0:
        txt_alpha(img, (W / 2, 258), "TalentScreen AI", size=54, bold=True,
                  fill=WHITE, anchor="ma", alpha=255 * win(t, 0.5, 0.6))
    if win(t, 0.9, 0.6) > 0:
        txt_alpha(img, (W / 2, 322), "Resume Ranker & Shortlister", size=30,
                  fill=WHITE, anchor="ma", alpha=255 * win(t, 0.9, 0.6))
    if win(t, 1.4, 0.6) > 0:
        a = win(t, 1.4, 0.6)
        layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ld = ImageDraw.Draw(layer)
        pills = ["Free", "Top 10 / Top 20", "Explainable AI"]
        widths = []
        for pl in pills:
            bb = ld.textbbox((0, 0), pl, font=font(18, True))
            widths.append(bb[2] - bb[0] + 44)
        x = (W - sum(widths) - 2 * 16) / 2
        for pl, wpx in zip(pills, widths):
            rr(ld, [x, 380, x + wpx, 424], 22, fill=WHITE)
            ld.text((x + wpx / 2, 402), pl, font=font(18, True),
                    fill=NAVY + (255,), anchor="mm")
            x += wpx + 16
        img.alpha_composite(Image.blend(Image.new("RGBA", img.size, (0, 0, 0, 0)),
                                        layer, a))
    if win(t, 1.9, 0.6) > 0:
        txt_alpha(img, (W / 2, 500), "Works with your AI agent - Claude Code - Cursor - Copilot +27",
                  size=20, fill=(220, 230, 240), anchor="ma",
                  alpha=255 * win(t, 1.9, 0.6))
    return img


SCENES = [
    (0, 5, scene_dashboard),
    (5, 11, scene_applicants),
    (11, 17, scene_screening),
    (17, 26, scene_results),
    (26, 30, scene_endcard),
]


def render_frame(g):
    for start, end, fn in SCENES:
        if start <= g < end or (g >= 30 and end == 30):
            return fn(min(g - start, end - start))
    return SCENES[-1][2](4)


# ---------- VP8 extraction + WebM muxer ----------
def vp8_from_webp(data):
    assert data[0:4] == b"RIFF" and data[8:12] == b"WEBP", "not a WebP"
    off = 12
    while off + 8 <= len(data):
        fourcc = data[off:off + 4]
        size = struct.unpack("<I", data[off + 4:off + 8])[0]
        if fourcc == b"VP8 ":
            return data[off + 8:off + 8 + size]
        off += 8 + size + (size & 1)
    raise ValueError("no VP8 chunk in WebP")


def vint_size(n):
    if n < 0:
        raise ValueError("negative size")
    for ln in range(1, 9):
        if n < (1 << (7 * ln)) - 1:
            raw = n.to_bytes(ln, "big")
            return bytes([raw[0] | (0x80 >> (ln - 1))]) + raw[1:]
    raise ValueError("size too big")


def uint_bytes(n):
    if n == 0:
        return b"\x00"
    ln = (n.bit_length() + 7) // 8
    return n.to_bytes(ln, "big")


def el(eid, payload):
    return eid + vint_size(len(payload)) + payload


def el_uint(eid, n):
    return el(eid, uint_bytes(n))


def mux_webm(frames, path, duration_ms=30000):
    """frames: list of (ms, vp8_payload, is_key). One video track, V_VP8."""
    header = el(b"\x1a\x45\xdf\xa3",
                el_uint(b"\x42\x86", 1) + el_uint(b"\x42\xf7", 1) +
                el_uint(b"\x42\xf2", 4) + el_uint(b"\x42\xf3", 8) +
                el(b"\x42\x82", b"webm") + el_uint(b"\x42\x87", 2) +
                el_uint(b"\x42\x85", 2))
    info = el(b"\x15\x49\xa9\x66",
              el_uint(b"\x2a\xd7\xb1", 1000000) +
              el(b"\x44\x89", struct.pack(">d", float(duration_ms))) +
              el(b"\x4d\x80", b"demovid-py") + el(b"\x57\x41", b"demovid-py"))
    video = el(b"\xe0", el_uint(b"\xb0", W) + el_uint(b"\xba", H))
    track = el(b"\xae", el_uint(b"\xd7", 1) + el_uint(b"\x73\xc5", 1) +
               el_uint(b"\x83", 1) + el_uint(b"\x9c", 0) +
               el(b"\x86", b"V_VP8") + video)
    tracks = el(b"\x16\x54\xae\x6b", track)
    seg = [info, tracks]
    CH = 60  # frames per cluster
    for c0 in range(0, len(frames), CH):
        chunk = frames[c0:c0 + CH]
        base = chunk[0][0]
        body = [el_uint(b"\xe7", base)]
        for ms, payload, key in chunk:
            rel = ms - base
            assert 0 <= rel < 32767, rel
            blk = b"\x81" + struct.pack(">h", rel) + (b"\x80" if key else b"\x00") + payload
            body.append(el(b"\xa3", blk))
        seg.append(b"\x1f\x43\xb6\x75" + b"\xff" + b"".join(body))
    with open(path, "wb") as f:
        f.write(header + b"\x18\x53\x80\x67" + b"\xff" + b"".join(seg))


# ---------- minimal EBML walk-back (container integrity check) ----------
def read_vint(data, off, is_id):
    first = data[off]
    ln = 1
    mask = 0x80
    while ln <= 8 and not (first & mask):
        mask >>= 1
        ln += 1
    if ln > 8:
        raise ValueError("bad vint")
    val = int.from_bytes(data[off:off + ln], "big")
    if not is_id:
        val &= (1 << (7 * ln)) - 1
    return val, ln


def verify_webm(path, expect_blocks):
    data = open(path, "rb").read()
    assert data[0:4] == b"\x1a\x45\xdf\xa3", "missing EBML head"
    off = 4
    size, ln = read_vint(data, off, False)
    off += ln + size
    assert data[off:off + 4] == b"\x18\x53\x80\x67", "missing Segment"
    off += 4
    ssize, ln = read_vint(data, off, False)
    assert ssize == (1 << (7 * ln)) - 1, "segment must be unknown-size"
    off += ln
    clusters = blocks = 0
    first_tag = None
    first_rel = None
    end = len(data)
    while off + 5 < end:
        eid, ln = read_vint(data, off, True)
        off += ln
        esz, ln = read_vint(data, off, False)
        off += ln
        if eid == 0x1F43B675:  # Cluster (unknown size -> consume to next cluster/EOF)
            clusters += 1
            coff = off
            # find cluster end: next cluster id or EOF
            nxt = data.find(b"\x1f\x43\xb6\x75", coff)
            cend = nxt if nxt != -1 else end
            base = None
            while coff + 5 < cend:
                cid, ln = read_vint(data, coff, True)
                coff += ln
                csz, ln = read_vint(data, coff, False)
                coff += ln
                if cid == 0xE7:
                    base = int.from_bytes(data[coff:coff + csz], "big")
                elif cid == 0xA3:
                    blocks += 1
                    assert data[coff] == 0x81, "track byte"
                    rel = struct.unpack(">h", data[coff + 1:coff + 3])[0]
                    assert 0 <= rel < 32767
                    if first_tag is None:
                        first_tag = data[coff + 3]
                        first_rel = (base or 0) + rel
                coff += csz
            off = cend
        else:
            off += esz
    return {"bytes": len(data), "clusters": clusters, "blocks": blocks,
            "first_frame_tag": first_tag, "first_ts": first_rel,
            "expect": expect_blocks}


def main():
    import time
    t0 = time.time()
    quality = int(os.environ.get("Q", "68"))
    frames = []
    qa_times = {2.5: "qa_dashboard", 8.0: "qa_ingest", 14.0: "qa_analyze",
                23.0: "qa_results", 28.0: "qa_endcard", 23.5: "poster"}
    qa_frames = {round(t * FPS): n for t, n in qa_times.items()}
    for i in range(NFRAMES):
        g = i / FPS
        img = render_frame(g).convert("RGB")
        if i in qa_frames:
            img.save(os.path.join(OUT_DIR, qa_frames[i] + ".png"))
        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=quality)
        payload = vp8_from_webp(buf.getvalue())
        frames.append((round(i * 1000 / FPS), payload, (payload[0] & 1) == 0))
        if (i + 1) % 60 == 0:
            print(f"rendered {i + 1}/{NFRAMES}  ({time.time()-t0:.0f}s)", flush=True)
    keys = sum(1 for _, _, k in frames if k)
    print(f"frames={len(frames)} keyframes={keys} quality={quality}", flush=True)
    # prove frames decode: rewrap 3 payloads as still WebP and open
    for idx in (0, NFRAMES // 2, NFRAMES - 1):
        p = frames[idx][1]
        pad = b"\x00" if len(p) & 1 else b""
        riff = b"RIFF" + struct.pack("<I", 4 + 8 + len(p) + len(pad)) + b"WEBP" + \
            b"VP8 " + struct.pack("<I", len(p)) + p + pad
        im = Image.open(io.BytesIO(riff))
        im.load()
        assert im.size == (W, H), im.size
    print("payload decode check: 3/3 OK", flush=True)
    out = os.path.join(OUT_DIR, "out.webm")
    mux_webm(frames, out)
    rep = verify_webm(out, NFRAMES)
    print("verify:", rep, flush=True)
    assert rep["blocks"] == NFRAMES, rep
    assert rep["first_frame_tag"] is not None and rep["first_frame_tag"] & 1 == 0
    print(f"DONE {out} ({rep['bytes']/1024/1024:.1f} MB, {time.time()-t0:.0f}s total)",
          flush=True)


if __name__ == "__main__":
    main()



