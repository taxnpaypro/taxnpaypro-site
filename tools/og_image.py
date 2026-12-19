#!/usr/bin/env python3
"""Share thumbnails (og:image, 1200x630) for blog posts and site pages.

Navy background, BIZ | LEX INC. logo, the page title in white, one gold rule.
Images go to img/og/<name>.png. Each PNG keeps a hash of its inputs in a text chunk,
so build.py only redraws an image when its title or label changed.
Needs Pillow and the Pretendard fonts in tools/fonts/ (SIL Open Font License 1.1).
If Pillow is missing, existing images are kept and missing ones are skipped (build.py then
falls back to the post's first figure).
"""
import os, re, hashlib
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(R, 'img', 'og')
FONT_B = os.path.join(R, 'tools', 'fonts', 'Pretendard-Bold.otf')
FONT_M = os.path.join(R, 'tools', 'fonts', 'Pretendard-Medium.otf')
W, H = 1200, 630
NAVY, GOLD, WHITE, MUTED = (20, 32, 46), (212, 168, 69), (255, 255, 255), (168, 180, 194)
VERSION = '2'  # bump to redraw every image after a design change

try:
    from PIL import Image, ImageDraw, ImageFont, PngImagePlugin
    HAVE_PIL = os.path.exists(FONT_B) and os.path.exists(FONT_M)
except ImportError:
    HAVE_PIL = False

def _key(title, label, lang):
    return hashlib.sha1(('%s|%s|%s|%s' % (VERSION, title, label, lang)).encode('utf-8')).hexdigest()[:16]

def _tokens(text):
    # break only at spaces (Korean words stay whole); a single over-long token is split by characters later
    return [t for t in re.split(r'(\s+)', text) if t and not t.isspace()]

def _wrap(draw, text, font, width):
    # a "\n" in the title starts a new line (used for Korean name / English name on the tool cards)
    if '\n' in text:
        return [ln for part in text.split('\n') for ln in _wrap(draw, part, font, width)]
    lines, cur = [], ''
    for tok in _tokens(text):
        trial = tok if not cur else cur + ' ' + tok
        if draw.textlength(trial, font=font) <= width:
            cur = trial; continue
        if cur: lines.append(cur); cur = ''
        while draw.textlength(tok, font=font) > width:  # very long token: split by characters
            i = len(tok)
            while i > 1 and draw.textlength(tok[:i], font=font) > width: i -= 1
            lines.append(tok[:i]); tok = tok[i:]
        cur = tok
    if cur: lines.append(cur)
    return lines

def _fit(draw, title, width, max_lines):
    for size in range(68, 39, -2):
        f = ImageFont.truetype(FONT_B, size)
        lines = _wrap(draw, title, f, width)
        if len(lines) <= max_lines: return f, size, lines
    return None

def _layout(draw, title, width):
    # try the whole title; if it does not fit in 4 lines, drop a trailing "(...)" part; last resort: cut with "…"
    for t in (title, re.sub(r'\s*\([^()]*\)\s*$', '', title)):
        r = _fit(draw, t, width, 4)
        if r: return r
    f = ImageFont.truetype(FONT_B, 40)
    lines = _wrap(draw, title, f, width)[:4]
    lines[-1] = lines[-1].rstrip(' ,·:') + '…'
    return f, 40, lines

def _draw(title, label, lang):
    im = Image.new('RGB', (W, H), NAVY)
    d = ImageDraw.Draw(im)
    x0 = 80
    # logo: BIZ | LEX / INC.  (same proportions as the site header)
    fb = ImageFont.truetype(FONT_B, 44); fl = ImageFont.truetype(FONT_M, 44); fi = ImageFont.truetype(FONT_B, 14)
    y = 72
    def spaced(x, yy, s, font, fill, sp):
        for ch in s:
            d.text((x, yy), ch, font=font, fill=fill); x += d.textlength(ch, font=font) + sp
        return x - sp
    xe = spaced(x0, y, 'BIZ', fb, WHITE, 5)
    bx = xe + 20
    d.rectangle([bx, y + 2, bx + 6, y + 58], fill=GOLD)
    lx = bx + 26
    spaced(lx, y - 2, 'LEX', fl, WHITE, 5)
    spaced(lx + 2, y + 48, 'INC.', fi, GOLD, 8)
    # small label (category or page type), normal case
    if label:
        fs = ImageFont.truetype(FONT_M, 28)
        tw = d.textlength(label, font=fs)
        d.text((W - 80 - tw, y + 14), label, font=fs, fill=MUTED)
    # title
    width = W - 2 * x0
    f, size, lines = _layout(d, title, width)
    lh = int(size * 1.32)
    block = lh * len(lines)
    top = 168 + max(0, (310 - block) // 2)
    for i, ln in enumerate(lines):
        d.text((x0, top + i * lh), ln, font=f, fill=WHITE)
    # gold rule + site address
    d.rectangle([x0, H - 92, x0 + 72, H - 88], fill=GOLD)
    fs = ImageFont.truetype(FONT_M, 26)
    d.text((x0 + 96, H - 106), 'taxnpaypro.com', font=fs, fill=MUTED)
    return im

def ensure(name, title, label='', lang='ko'):
    """Make img/og/<name>.png if missing or outdated. Returns the site path (/img/og/<name>.png) or '' if none exists."""
    path = os.path.join(OUT, name + '.png')
    key = _key(title, label, lang)
    if HAVE_PIL:
        cur = None
        if os.path.exists(path):
            try: cur = Image.open(path).text.get('og-key')
            except Exception: cur = None
        if cur != key:
            os.makedirs(OUT, exist_ok=True)
            im = _draw(title, label, lang).quantize(colors=48, method=Image.Quantize.MEDIANCUT)
            info = PngImagePlugin.PngInfo(); info.add_text('og-key', key)
            im.save(path, optimize=True, pnginfo=info)
    return '/img/og/%s.png' % name if os.path.exists(path) else ''

def prune(keep):
    """Delete images in img/og/ that no page uses any more (e.g. a renamed post)."""
    if not os.path.isdir(OUT): return
    for f in os.listdir(OUT):
        if f.endswith('.png') and f[:-4] not in keep: os.remove(os.path.join(OUT, f))
