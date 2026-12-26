#!/usr/bin/env python3
"""Rebuild taxnpaypro.com (homepage + /blog/) from src/<folder>/ and data/.

Each post lives in src/<YYYY-MM-DD>_<Slug>/ with:
  Blog_<Slug>_KR.html, Blog_<Slug>_EN.html   post bodies (inline styles, images by file name)
  Fig*.png                                  figures
  meta.json  {"date","category" (accounting|tax|payroll|quickbooks|qbo),
              "slug":{"ko","en"}, "title":{"ko","en"}, "excerpt":{"ko","en"}}
             optional "seoTitle":{"ko","en"} = shorter <title> for search results (the H1 keeps "title"),
             optional "updated": "YYYY-MM-DD" = dateModified in the Article JSON-LD, the "Updated" date on the page and lastmod in the sitemap
             optional "keyword":{"ko","en"} = the post's main search keyword (not shown; checked by tools/check_keywords.py)
Run:  python3 tools/build.py
      writes blog/<slug>.html, blog/img/, blog/index.html (blog list),
      index.html (homepage, from data/home_template.html) and site.json
"""
import os, re, json, glob, html, shutil, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'tools'))
import clean_blog
import restyle
import og_image
DOMAIN = 'taxnpaypro.com'
B = os.path.join(R, 'blog')

def png_size(path):
    # width/height from the PNG header, so pages can reserve image space (prevents layout shift / CLS)
    with open(path, 'rb') as f:
        h = f.read(24)
    if h[:8] != b'\x89PNG\r\n\x1a\n': return None
    return int.from_bytes(h[16:20], 'big'), int.from_bytes(h[20:24], 'big')

def add_img_size(body, folder_dir):
    def fix(m):
        tag = m.group(0)
        if re.search(r'\sheight="', tag): return tag
        sm = re.search(r'src="img/[^/"]+/([^"]+\.png)"', tag)
        sz = png_size(os.path.join(folder_dir, sm.group(1))) if sm else None
        if not sz: return tag
        w, h = sz
        wm = re.search(r'\swidth="(\d+)"', tag)
        if wm:
            dw = int(wm.group(1)); return tag.replace(wm.group(0), ' width="%d" height="%d"' % (dw, round(dw * h / w)), 1)
        return tag.replace('<img', '<img width="%d" height="%d"' % (w, h), 1)
    return re.sub(r'<img\b[^>]*>', fix, body)

PAGE = '''<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{seotitle} · BIZLEX</title>
<meta name="description" content="{desc}">
{seohead}
<link rel="canonical" href="https://taxnpaypro.com/blog/{slug}.html">
<link rel="alternate" hreflang="{lang}" href="https://taxnpaypro.com/blog/{slug}.html"><link rel="alternate" hreflang="{olang}" href="https://taxnpaypro.com/blog/{oslug}.html">
{commonhead}
<style>
:root{{color-scheme:light;--navy:#14202E;--gold:#D4A845;--bg:#FFFFFF;--ink:#222;--muted:#5A6573}}
*{{box-sizing:border-box}}
html,body{{margin:0;background:var(--bg);color:var(--ink)}}
body{{word-break:keep-all;overflow-wrap:break-word}}
main{{max-width:820px;margin:0 auto;padding-block:36px 64px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}}
.meta{{font-size:14px;color:var(--muted);margin:0 0 10px}}
h1.t{{font-weight:800;font-size:clamp(28px,4.4vw,40px);line-height:1.25;color:#1F3A5F;margin:0 0 18px;text-wrap:balance}}
main img{{max-width:100%;height:auto}}
main table{{display:block;max-width:100%;overflow-x:auto}} main th,main td{{overflow-wrap:normal}} main pre,main p{{max-width:100%}}
.post{{font-size:17px;line-height:1.75;color:var(--ink)}}
.post p{{margin:12px 0}} .post ul,.post ol{{margin:10px 0;padding-left:24px}} .post li{{margin:5px 0;line-height:1.7}}
.post li.nl,.post ul.nl{{list-style:none}} .post ul.nl{{padding-left:0}}
.post h2{{font-size:24px;line-height:1.35;color:#1F3A5F;margin:48px 0 12px;font-weight:700}}
.post h3{{font-size:19px;line-height:1.4;color:#1F3A5F;margin:30px 0 8px;font-weight:700}}
.post a{{color:#1F3A5F;text-decoration:underline;text-decoration-color:rgba(31,58,95,.35);text-underline-offset:3px}}
.post a:hover{{color:#8A6512;text-decoration-color:currentColor}}
.post figure{{margin:28px 0}} .post figure img,.post>img,.post p img{{border:1px solid #dde3ea;border-radius:8px}}
.post figcaption{{font-size:13.5px;color:var(--muted);margin:6px 0 0;line-height:1.55}}
.post .fine{{font-size:14px;color:var(--muted);line-height:1.6;margin:6px 0 14px}}
.post .b{{font-weight:700}}
.post table{{border-collapse:collapse;width:100%;margin:16px 0 20px;font-size:15px;line-height:1.55}}
.post caption{{caption-side:top;text-align:left;font-weight:700;font-size:14px;color:var(--muted);padding:0 0 6px}}
.post th{{background:#1F3A5F;color:#fff;text-align:left;font-weight:700;padding:8px 10px;vertical-align:bottom;word-break:keep-all}}
.post th.r{{text-align:right}} .post th.c{{text-align:center}} @media(max-width:600px){{.post th.mw{{min-width:5.4em}} .post th.mf{{min-width:7.8em}}}} @media(max-width:350px){{.post th.ms{{min-width:5.4em}}}}
.post td{{padding:8px 10px;border-bottom:1px solid #dde3ea;vertical-align:top}}
.post tr.hd td{{background:#1F3A5F;color:#fff;font-weight:700}}
.post .r{{text-align:right;font-variant-numeric:tabular-nums}} .post .c{{text-align:center}} .post .nw{{white-space:nowrap}}
.post td.ok{{background:#EEF6EC}} .post td.bad,.post tr.bad td{{background:#FBEDEC}} .post td.hl{{background:#FBF5E6}}
.post code,.post .mono{{font-family:var(--code-font);font-size:.9em;background:#F3F5F8;padding:1px 5px}}
.post .code{{font-family:var(--code-font);font-size:14.5px;line-height:1.6;background:#F3F5F8;padding:12px 14px;border-radius:8px;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}}
.post code{{overflow-wrap:anywhere;word-break:keep-all}} .post td code{{overflow-wrap:normal}} .post .nb{{white-space:pre}} .nw{{white-space:nowrap}}
.post pre{{font-family:var(--code-font);font-size:14.5px;background:#F3F5F8;padding:12px 14px;border-radius:8px;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}}
.post .note{{background:#FBF8F0;border-left:4px solid var(--gold);border-radius:8px;padding:12px 16px;margin:20px 0}}
.conv{{margin-top:36px;padding:16px 18px;border:1px solid #dde3ea;border-left:5px solid var(--gold);border-radius:8px;background:#FBF8F0;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}}
.conv b{{color:#1F3A5F}} .conv span{{color:var(--muted);flex:1 1 260px}} .conv a{{color:#fff;background:var(--navy);padding:8px 14px;border-radius:8px;text-decoration:none;font-weight:700;min-height:40px;display:inline-flex;align-items:center}}
.kittop{{margin:0 0 22px}} .kittop a{{display:inline-flex;align-items:center;min-height:40px;padding:8px 14px;border-radius:8px;background:#FBF8F0;border:1px solid var(--gold);color:#1F3A5F;font-weight:700;text-decoration:none}}
.kit{{margin-top:40px;padding:20px 20px 14px;border:2px solid var(--navy);border-radius:8px;background:#F7F9FB;scroll-margin-top:16px}}
.kit h2{{margin:0 0 6px;font-size:22px;color:#1F3A5F}} .kit>p{{margin:0 0 12px;color:var(--muted)}}
.kit ul{{list-style:none;margin:0;padding:0;display:grid;gap:10px}}
.kit li{{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:10px 12px;background:#fff;border:1px solid #dde3ea;border-radius:8px}}
.kit li a{{color:#fff;background:var(--navy);padding:8px 14px;border-radius:8px;text-decoration:none;font-weight:700;min-height:40px;display:inline-flex;align-items:center}}
.kit li small{{color:var(--muted);font-size:13px;overflow-wrap:anywhere}}
.kit .fine{{font-size:12.5px;color:var(--muted);margin:12px 0 0}}
.ref{{margin-top:14px;padding:16px 18px;border:1px solid #dde3ea;border-left:5px solid #2CA01C;border-radius:8px;background:#F4FAF3;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}}
.ref b{{color:#1F3A5F}} .ref span{{color:var(--muted);flex:1 1 260px}} .ref a{{color:#fff;background:#2CA01C;padding:8px 14px;border-radius:8px;text-decoration:none;font-weight:700;min-height:40px;display:inline-flex;align-items:center}}
.ref small{{flex-basis:100%;font-size:12.5px;color:var(--muted)}}
.memo{{margin:30px 0 8px;padding:16px 18px;border:1px solid #dde3ea;border-left:5px solid #8A94A3;border-radius:8px;background:#F4F5F7}}
.memo b{{display:block;color:#1F3A5F;margin-bottom:6px}} .memo p{{margin:0 0 8px}} .memo small{{display:block;font-size:12.5px;color:var(--muted)}} .memo small a{{color:inherit}}
.back{{margin-top:40px;padding-top:20px;border-top:1px solid #dde3ea}}
.back a{{color:#1F3A5F;font-weight:700;text-decoration:none}} .back a.pv{{float:right;font-weight:400;font-size:14px;color:#5A6573}} .back a.pv+a.pv{{margin-right:14px}}
:focus-visible{{outline:3px solid #14202E;outline-offset:2px}}
</style></head><body>
{header}
<main>
<p class="meta">{date} · {cat}</p>
<h1 class="t">{title_h1}</h1>
<div class="post">{body}</div>
<aside class="conv"><b>{convh}</b><span>{convt}</span><a href="/csv-to-qbo">{convb}</a></aside>
{refbox}
<p class="back"><a href="/blog/">{backtxt}</a> <a class="pv" href="/privacy.html">{privtxt}</a><a class="pv" href="/terms.html">{termstxt}</a><a class="pv" href="/editorial-policy.html">{edtxt}</a><a class="pv" href="/contact.html">{contxt}</a></p>
</main>
</body></html>
'''

def seo_head(lang, title, desc, url, img, date, updated, cat):
    """Open Graph / Twitter tags (link previews in KakaoTalk, texts, social) + Article and Breadcrumb JSON-LD."""
    e = lambda x: html.escape(x, quote=True)
    t = ['<meta property="og:type" content="article">', '<meta property="og:site_name" content="BIZLEX">',
         '<meta property="og:locale" content="%s">' % ('ko_KR' if lang == 'ko' else 'en_US'),
         '<meta property="og:title" content="%s">' % e(title), '<meta property="og:description" content="%s">' % e(desc),
         '<meta property="og:url" content="%s">' % e(url), '<meta property="article:published_time" content="%s">' % date,
         '<meta name="twitter:card" content="%s">' % ('summary_large_image' if img else 'summary')]
    if img: t.append('<meta property="og:image" content="%s">' % e(img))
    if '/img/og/' in img:
        t.append('<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="%s">' % e(title))
    org = {'@type': 'Organization', 'name': 'BIZLEX, INC.', 'url': 'https://%s/' % DOMAIN}
    art = {'@context': 'https://schema.org', '@type': 'Article', 'headline': title[:110], 'description': desc, 'inLanguage': lang,
           'datePublished': date, 'dateModified': updated, 'author': org, 'publisher': org, 'mainEntityOfPage': url, 'articleSection': cat}
    if img: art['image'] = img
    crumbs = {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'BIZLEX', 'item': 'https://%s/' % DOMAIN},
        {'@type': 'ListItem', 'position': 2, 'name': '블로그' if lang == 'ko' else 'Blog', 'item': 'https://%s/blog/' % DOMAIN},
        {'@type': 'ListItem', 'position': 3, 'name': title[:110], 'item': url}]}
    for j in (art, crumbs):
        t.append('<script type="application/ld+json">%s</script>' % json.dumps(j, ensure_ascii=False).replace('</', '<\\/'))
    return '\n'.join(t)

def human_size(n):
    return '%d KB' % max(1, round(n / 1024)) if n < 1024 * 1024 else '%.1f MB' % (n / 1048576)

def file_label(name, lang):
    ko = lang == 'ko'
    n = name.lower()
    if n.endswith('.pdf') and 'test_sheet' in n: return '인쇄용 테스트 시트 (PDF)' if ko else 'Printable test sheet (PDF)'
    if n.endswith('.pdf'): return '단계별 가이드 (PDF)' if ko else 'Step-by-step guide (PDF)'
    if n.endswith('.iif'): return 'QuickBooks Desktop 가져오기 예시 (.iif)' if ko else 'QuickBooks Desktop import example (.iif)'
    if n.endswith('.csv'): return 'QuickBooks Online 가져오기 예시 (.csv)' if ko else 'QuickBooks Online import example (.csv)'
    if 'sample' in n: return '예시 데이터가 채워진 Excel' if ko else 'Excel workbook with sample data'
    if 'blank' in n: return '빈 Excel 양식' if ko else 'Blank Excel workbook'
    return 'Excel 계산 도구 (.xlsx)' if ko else 'Excel workbook (.xlsx)'

def table_columns(body):
    """Header cells take the alignment of the figures under them; long text columns in tables of
    3+ columns get a minimum width on phones (classes mw, mf for the first column, ms for 3 columns on very small phones), so words do not stack up in thin columns."""
    def one(m):
        t = m.group(0)
        if re.search(r'(col|row)span', t): return t
        rows = re.findall(r'<tr\b[^>]*>.*?</tr>', t, re.S)
        grid = [re.findall(r'<(t[hd])\b([^>]*)>(.*?)</\1>', r, re.S) for r in rows]
        n = len(grid[0]) if grid else 0
        if len(grid) < 2 or n < 2 or any(len(g) != n for g in grid) or any(c[0] != 'th' for c in grid[0]): return t
        cls = lambda a: (re.search(r'class="([^"]*)"', a) or [0, ''])[1].split()
        text = lambda h: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', h))).strip()
        out = []
        for i, (tag, attrs, inner) in enumerate(grid[0]):
            c = cls(attrs); al = {next((x for x in cls(g[i][1]) if x in ('r', 'c')), '') for g in grid[1:]}
            if len(al) == 1:
                c = [x for x in c if x not in ('r', 'c')] + ([a for a in al if a])
            wide = max((sum(2 if ord(ch) > 0x1100 else 1 for ch in text(g[i][2])) for g in grid if ' ' in text(g[i][2])), default=0)
            if wide >= 17 and n >= 3: c.append('ms' if n == 3 else 'mf' if n >= 5 and i == 0 else 'mw')
            rest = re.sub(r'\s*class="[^"]*"', '', attrs)
            out.append('<th%s%s>%s</th>' % (rest, ' class="%s"' % ' '.join(c) if c else '', inner))
        head = re.match(r'<tr\b[^>]*>', rows[0]).group(0)
        return t.replace(rows[0], head + ''.join(out) + '</tr>', 1)
    return re.sub(r'<table\b.*?</table>', one, body, flags=re.S)

def field_note(m, lang):
    """optional "fieldNote":{"ko":[paragraphs],"en":[paragraphs],"src":[{"t":{"ko","en"},"u":url}]} = short practitioner note, shown as a gray box before Sources"""
    fnote = m.get('fieldNote')
    if not fnote: return ''
    ko = lang == 'ko'
    paras = ''.join('<p>%s</p>' % html.escape(x) for x in fnote[lang])
    srcs = ', '.join('<a href="%s" target="_blank" rel="noopener">%s</a>' % (html.escape(x['u'], quote=True), html.escape(x['t'][lang])) for x in fnote.get('src', []))
    return '<aside class="memo"><b>%s</b>%s%s</aside>' % ('현장 메모' if ko else 'Field note', paras, ('<small>%s %s</small>' % ('근거:' if ko else 'Source:', srcs)) if srcs else '')

def kit_boxes(m, lang, folder, errors, qb=False):
    """meta.json "downloads": {"kit": "<folder under /downloads>", "ko": [files], "en": [files]}
    Returns (top link, full box) HTML; ('', '') when the post has no kit."""
    dl = m.get('downloads')
    if not dl: return '', ''
    kit, files = dl.get('kit', ''), dl.get(lang, [])
    if not re.fullmatch(r'[a-z0-9-]+', kit) or not files:
        errors.append('%s: bad downloads entry' % folder); return '', ''
    ko = lang == 'ko'
    items = []
    for f in files:
        p = os.path.join(R, 'downloads', kit, f)
        if '/' in f or not os.path.isfile(p):
            errors.append('%s: missing download downloads/%s/%s' % (folder, kit, f)); continue
        items.append('<li><a href="/downloads/%s/%s" download>%s</a><small>%s · %s</small></li>' % (
            kit, html.escape(f, quote=True), file_label(f, lang), html.escape(f), human_size(os.path.getsize(p))))
    top = '<p class="kittop"><a href="#kit">%s</a></p>' % ('↓ 이 글의 무료 Excel·PDF 키트 받기' if ko else '↓ Get the free Excel + PDF kit for this article')
    box = ('<section class="kit" id="kit"><h2>%s</h2><p>%s</p><ul>%s</ul><p class="fine">%s</p></section>' % (
        '무료 키트 다운로드' if ko else 'Free kit download',
        '글에서 설명한 내용을 그대로 따라 할 수 있는 도구입니다. 가입 없이 바로 받으세요.' if ko else 'Tools to follow this article step by step. No sign-up needed.',
        ''.join(items),
        ('본인과 본인 사업에 무료로 쓰세요. 재판매·재배포는 하지 마세요. 일반 정보이며 세무·법률·회계 자문이 아닙니다. 숫자는 본인 자료로 꼭 확인하세요.' + (' QuickBooks는 Intuit Inc.의 상표입니다. 이 파일은 BIZLEX가 만든 것이며 Intuit의 승인을 받은 것이 아닙니다.' if qb else '')) if ko else
        ('Free to use for yourself and your own business; please do not resell or redistribute. General information, not tax, legal or accounting advice; check every figure against your own records.' + (' QuickBooks is a trademark of Intuit Inc. These files are made by BIZLEX and are not endorsed by Intuit.' if qb else ''))))
    return top, box

COMMON_HEAD = '<link rel="stylesheet" href="/fonts/pretendard/pretendardvariable-dynamic-subset.css">\n<link rel="stylesheet" href="/css/site.css">'
NAV = {'ko': ('블로그', '도구', '소개'), 'en': ('Blog', 'Tools', 'About')}

FORMULA_RE = re.compile(r'[A-Z]{2,}\(|=\s*[-(\$A-Z0-9\uac00-\ud7a3]')
NW_RE = re.compile(r'\b(?:SEP|SIMPLE)-IRA\b|\b[CS]-[Cc]orp(?:oration)?s?\b|[\uac00-\ud7a3]{1,10}\([^\s()<]{1,10}\)?[\uac00-\ud7a3]{0,8}|[^\s(>]{1,12}\)[\uac00-\ud7a3]{1,8}|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}/\d{1,2}/\d{4}\b|\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z0-9]-[A-Z0-9])[A-Z0-9]+(?:-[A-Z0-9]+)+(?![A-Za-z0-9])')
SUB_RE = re.compile(r'(?<=\()|(?=[+*/&])|(?<=[A-Za-z0-9$)\]])(?=-)')


def formula_breaks(body):
    """Line breaks in formulas only after a comma; dates, form numbers and Korean ')+particle' never split.
    Adds only <wbr> and <span> tags, so the text people copy stays exactly the same."""
    def chunks(inner):
        plain = html.unescape(re.sub(r'<[^>]+>', '', inner))
        if not FORMULA_RE.search(plain):
            return inner
        out = []
        for x in re.split(r'(<[^>]+>)', inner):
            if x.startswith('<'):
                out.append(x); continue
            for piece in re.split(r'(?<=,)', x):
                if not piece: continue
                subs = [piece] if len(html.unescape(piece).strip()) <= 30 else [x for x in SUB_RE.split(piece) if x]
                for k, sp in enumerate(subs):
                    if k: out.append('<wbr>')
                    out.append('<span class="nb">%s</span>' % sp if sp.strip() and len(html.unescape(sp).strip()) <= 30 else sp)
                if piece.endswith(','): out.append('<wbr>')
        return ''.join(out)
    body = re.sub(r'(<code\b[^>]*>)(.*?)(</code>)', lambda m: m.group(1) + chunks(m.group(2)) + m.group(3), body, flags=re.S)
    body = re.sub(r'(<(p|div|span) class="(?:code|mono)"[^>]*>)(.*?)(</\2>)', lambda m: m.group(1) + chunks(m.group(3)) + m.group(4), body, flags=re.S)
    # keep dates, form numbers (1120-S, W-2, INV-1082) and Korean ")+particle" on one line, outside formulas
    parts = re.split(r'(<code\b.*?</code>|<(?:p|div|span) class="(?:code|mono)".*?</(?:p|div|span)>|<[^>]+>)', body, flags=re.S)
    body = ''.join(x if (not x or x.startswith('<')) else NW_RE.sub(lambda m: '<span class="nw">%s</span>' % m.group(0), x) for x in parts)
    # table cells: keep a one-syllable Korean word with its neighbour (할 일, 안 쓴) and
    # a spaced hyphen (Misprinted - voided) never starts a line
    CELL_RE = re.compile(r'(?<!\S)[\uac00-\ud7a3] [\uac00-\ud7a3]{1,4}(?![\uac00-\ud7a3])'
                         r'|(?<!\S)[\uac00-\ud7a3]{1,4} [\uac00-\ud7a3](?!\S)')
    def cell(m):
        parts = re.split(r'(<[^>]+>)', m.group(2))
        depth = 0
        for k, seg in enumerate(parts):
            if seg.startswith('<'):
                if re.match(r'<(code|span class="(nw|nb)")', seg): depth += 1
                elif seg in ('</code>', '</span>') and depth: depth -= 1
            elif not depth:
                seg = re.sub(r'(?<=[A-Za-z]) - (?=[A-Za-z])', '&nbsp;- ', seg)  # never start a line with "- voided"
                parts[k] = CELL_RE.sub(lambda x: '<span class="nw">%s</span>' % x.group(0), seg)
        return m.group(1) + ''.join(parts) + m.group(3)
    body = re.sub(r'(<t[hd]\b[^>]*>)(.*?)(</t[hd]>)', cell, body, flags=re.S)
    return body


def english_home(src):
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(src, 'html.parser')
    root = soup.find('html'); root['lang'] = 'en'; root['data-page-lang'] = 'en'
    soup.title.string = 'Free Paycheck and Payroll Cost Calculators, QuickBooks and Tax Guides · BIZLEX'
    soup.find('meta', attrs={'name': 'description'})['content'] = ('Free take-home pay and employer payroll cost calculators (NV, CA, TX, WA, GA; 2026 and 2027 tables), '
        'a Nevada sales tax calculator and a bank CSV to QBO converter, plus practical accounting, tax, payroll and QuickBooks guides in English and Korean. No sign-up; everything runs in your browser.')
    soup.find('link', rel='canonical')['href'] = 'https://taxnpaypro.com/en/'
    for prop, val in (('og:image', 'https://taxnpaypro.com/img/og/home-en.png'), ('og:image:alt', 'BIZLEX · Paycheck calculators and QuickBooks and tax guides'), ('og:description', 'Free take-home pay and payroll cost calculators for five states, a Nevada sales tax calculator and a bank CSV to QBO converter, plus accounting, tax, payroll and QuickBooks guides.'), ('og:url', 'https://taxnpaypro.com/en/'), ('og:title', 'Free Paycheck Calculators and QuickBooks and Tax Guides · BIZLEX'), ('og:locale', 'en_US')):
        m = soup.find('meta', property=prop)
        if m: m['content'] = val
    for el in soup.select('[data-en]'):
        el['data-ko'] = el.decode_contents()
        el.clear()
        el.append(BeautifulSoup(el['data-en'], 'html.parser'))
    for img in soup.select('img[data-en-src]'):
        img['src'] = img['data-en-src']
        if img.get('data-en-alt'): img['alt'] = img['data-en-alt']
    lk, le = soup.find(id='lk'), soup.find(id='le')
    if lk and le: lk['aria-pressed'] = 'false'; le['aria-pressed'] = 'true'
    return str(soup)


def site_header(lang, ko_href, en_href, current='blog'):
    """The one header shared by every page (styles in /css/site.css): logo · Blog · Tools · About · language."""
    b, t, a = NAV[lang]
    cur = lambda k: ' aria-current="page"' if k == current else ''
    lk = '<a href="%s" lang="ko"%s>한국어</a><a href="%s" lang="en"%s>English</a>' % (
        ko_href, ' aria-current="true"' if lang == 'ko' else '', en_href, ' aria-current="true"' if lang == 'en' else '')
    return ('<header class="gh"><div class="gh-in">'
            '<a class="gh-logo" href="/" aria-label="BIZLEX, INC."><span class="biz">BIZ</span><span class="bar" aria-hidden="true"></span><span class="lex"><b>LEX</b><i>INC.</i></span></a>'
            '<nav class="gh-nav" aria-label="Main"><a href="/blog/"%s>%s</a><a href="/tools.html">%s</a><a href="/about.html">%s</a></nav>'
            '<div class="gh-lang" role="group" aria-label="Language">%s</div></div></header>') % (cur('blog'), b, t, a, lk)

OG_PAGES = [  # (img/og/<name>.png, title on the card, small label)
    ('home', '무료 급여 계산기와\nQuickBooks·세무 실무 가이드', ''),
    ('tools', '무료 도구\nFree Tools', '계산기·변환기 · Calculators'),
    ('blog', 'BIZLEX 블로그\nAccounting, Tax, Payroll and QuickBooks', ''),
    ('paycheck', '급여 실수령액 계산기\nPaycheck Calculator', '무료 도구 · Free tool'),
    ('payroll-cost', '직원 인건비 계산기\nEmployer Payroll Cost Calculator', '무료 도구 · Free tool'),
    ('nv-sales-tax', '네바다 판매세 계산기\nNevada Sales Tax Calculator', '무료 도구 · Free tool'),
    ('csv-to-qbo', '은행 CSV → QBO 변환기\nBank CSV to QBO Converter', '무료 도구 · Free tool')]
REF_URL = 'https://quickbooks.intuit.com/partners/affiliates?cid=par_pim_Soh1FGFJx8Dc'
CAT = {'accounting': ('회계', 'Accounting'), 'tax': ('세무', 'Tax'), 'payroll': ('급여', 'Payroll'), 'quickbooks': ('QuickBooks Desktop', 'QuickBooks Desktop'), 'qbo': ('QuickBooks Online', 'QuickBooks Online')}

def main():
    base = json.load(open(os.path.join(R, 'data', 'site_base.json'), encoding='utf-8'))
    posts, errors = [], []
    og_keep = set()
    # share thumbnails for the site pages (their <meta property="og:image"> tags are in each page's HTML)
    for name, title, label in OG_PAGES:
        og_image.ensure(name, title, label); og_keep.add(name)
    og_image.ensure('home-en', 'Free Paycheck Calculators\nand QuickBooks and Tax Guides', '', 'en'); og_keep.add('home-en')
    shutil.rmtree(B, ignore_errors=True); os.makedirs(B)
    for d in sorted(glob.glob(os.path.join(R, 'src', '*'))):
        folder = os.path.basename(d)
        mp = os.path.join(d, 'meta.json')
        if not os.path.exists(mp):
            errors.append(folder + ': meta.json missing'); continue
        m = json.load(open(mp, encoding='utf-8'))
        for k in ('date', 'category', 'slug', 'title', 'excerpt'):
            if k not in m: errors.append('%s: meta.json has no %s' % (folder, k))
        if m.get('category') not in CAT: errors.append('%s: bad category %r' % (folder, m.get('category')))
        for lang, L in (('ko', 'KR'), ('en', 'EN')):
            fs = glob.glob(os.path.join(d, 'Blog_*_%s.html' % L))
            if len(fs) != 1:
                errors.append('%s: need exactly one Blog_*_%s.html' % (folder, L)); continue
            if not re.fullmatch(r'[a-z0-9-]+', m['slug'][lang]): errors.append('%s: bad slug %r' % (folder, m['slug'][lang]))
            frag = clean_blog.clean(open(fs[0], encoding='utf-8').read())
            mt = re.match(r'<!-- Title: (.*?) -->\n?', frag)
            title = mt.group(1) if mt else m['title'][lang]
            body = frag[mt.end():] if mt else frag
            for src in re.findall(r'src="([^"]+)"', body):
                if '/' in src or not os.path.exists(os.path.join(d, src)): errors.append('%s: missing image %s' % (folder, src))
            body = re.sub(r'src="([^"/]+\.png)"', lambda x: 'src="img/%s/%s"' % (folder, x.group(1)), body)
            body = add_img_size(body, d)
            # inline styles in the sources are dropped here; the page CSS (.post) styles every article the same way
            body = restyle.restyle(body)
            # long spreadsheet formulas: allow a line break only after a comma (<wbr> adds no character, so copy-paste stays exact)
            body = formula_breaks(body)
            # the page template already prints the title as the only <h1>; drop any extra <h1> in the body
            body = re.sub(r'<h1\b[^>]*>.*?</h1>\s*', '', body, flags=re.S)
            seotitle = (m.get('seoTitle') or {}).get(lang) or title
            url = 'https://%s/blog/%s.html' % (DOMAIN, m['slug'][lang])
            # share thumbnail: generated title card (img/og/<slug>.png); the first figure only if no card could be made
            og = og_image.ensure(m['slug'][lang], title, CAT[m['category']][0 if lang == 'ko' else 1], lang)
            og_keep.add(m['slug'][lang])
            fig = re.search(r'src="(img/[^"]+\.png)"', body)
            img = ('https://%s%s' % (DOMAIN, og)) if og else ('https://%s/blog/%s' % (DOMAIN, fig.group(1)) if fig else '')
            seohead = seo_head(lang, title, m['excerpt'][lang], url, img, m['date'], m.get('updated', m['date']), CAT[m['category']][0 if lang == 'ko' else 1])
            o = 'en' if lang == 'ko' else 'ko'
            ktop, kbox = kit_boxes(m, lang, folder, errors, qb='QuickBooks' in body)
            body = table_columns(body)
            memo = field_note(m, lang)
            if memo:
                # field note goes before the Sources heading, after the article text
                src_h = [x.start() for x in re.finditer(r'<h2\b[^>]*>\s*(Sources|출처)\s*</h2>', body)]
                body = body[:src_h[-1]] + memo + body[src_h[-1]:] if src_h else body + memo
            if kbox:
                # put the download box before the Sources heading so readers see it before the reference list
                src_h = [x.start() for x in re.finditer(r'<h2\b[^>]*>\s*(Sources|출처)\s*</h2>', body)]
                body = body[:src_h[-1]] + kbox + body[src_h[-1]:] if src_h else body + kbox
            ko = lang == 'ko'
            refbox = ('<aside class="ref"><b>%s</b><span>%s</span><a href="%s" target="_blank" rel="sponsored noopener">%s</a><small>%s</small></aside>' % (
                ('QuickBooks Online 시작하기' if ko else 'Getting started with QuickBooks Online'),
                ('새로 장부를 시작하거나 Desktop에서 옮길 계획이라면 Intuit 공식 페이지에서 요금제와 무료 체험을 확인하세요.' if ko else 'Starting new books or moving from Desktop? See plans and the free trial on Intuit\'s official page.'),
                REF_URL, ('요금제 보기' if ko else 'See plans'),
                ('제휴 링크: 이 링크로 가입하시면 BIZLEX가 Intuit에서 소개 수수료를 받을 수 있습니다. 가격은 같습니다.' if ko else 'Referral link: BIZLEX may earn a referral fee from Intuit if you sign up. Your price is the same.'))
                if m['category'] in ('qbo', 'quickbooks', 'accounting', 'payroll') else '')
            sl = {lang: m['slug'][lang] + '.html', o: m['slug'][o] + '.html'}
            page = PAGE.format(commonhead=COMMON_HEAD, header=site_header(lang, sl['ko'], sl['en']), refbox=refbox, lang=lang, title=html.escape(title), title_h1=NW_RE.sub(lambda x: '<span class="nw">%s</span>' % x.group(0), html.escape(title)), seotitle=html.escape(seotitle), seohead=seohead, body=ktop + body, desc=html.escape(m['excerpt'][lang], quote=True), slug=m['slug'][lang], oslug=m['slug'][o], olang=o,
                               convh='무료 은행 CSV → QBO 변환기' if lang == 'ko' else 'Free bank CSV to QBO converter',
                               convt='은행 CSV를 QuickBooks Desktop용 .qbo·.iif 파일로. 브라우저 안에서만 처리합니다.' if lang == 'ko' else 'Turn bank CSV files into QuickBooks Desktop .qbo or .iif files, right in your browser.',
                               convb='CSV → QBO 변환기 열기' if lang == 'ko' else 'Open the CSV to QBO converter', date=m['date'] + ((' · 수정 ' if lang == 'ko' else ' · Updated ') + m['updated'] if m.get('updated') else ''), cat=CAT[m['category']][0 if lang == 'ko' else 1],
                               backtxt='← 블로그 글 목록' if lang == 'ko' else '← All articles', privtxt='개인정보처리방침' if lang == 'ko' else 'Privacy', termstxt='이용약관·면책' if lang == 'ko' else 'Terms', edtxt='편집·검증 정책' if lang == 'ko' else 'Editorial policy', contxt='문의' if lang == 'ko' else 'Contact')
            open(os.path.join(B, m['slug'][lang] + '.html'), 'w', encoding='utf-8').write(page)
        imgdir = os.path.join(B, 'img', folder); os.makedirs(imgdir, exist_ok=True)
        for f in os.listdir(d):
            if f.endswith('.png'): shutil.copy(os.path.join(d, f), os.path.join(imgdir, f))
        posts.append({'date': m['date'], **({'updated': m['updated']} if m.get('updated') else {}), 'category': m['category'], 'title': m['title'], 'excerpt': m['excerpt'],
                      'url': {k: 'https://%s/blog/%s.html' % (DOMAIN, v) for k, v in m['slug'].items()},
                      'previewUrl': {k: 'blog/%s.html' % v for k, v in m['slug'].items()}, 'freeKit': bool(m.get('downloads'))})
    if og_image.HAVE_PIL: og_image.prune(og_keep)
    if errors:
        print('ERRORS:'); [print(' -', e) for e in errors]; sys.exit(1)
    posts.sort(key=lambda p: p['date'], reverse=True)
    site = dict(base); site['posts'] = posts; site['blogUrl'] = 'https://%s/blog/' % DOMAIN
    site['updated'] = max([p['date'] for p in posts] + [base.get('updated', '')])
    json.dump(site, open(os.path.join(R, 'site.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    CATN = {c['id']: c['name'] for c in site['categories']}
    rows = {'ko': [], 'en': []}
    for p in posts:
        for lang in ('ko', 'en'):
            rows[lang].append('<a class="post" data-cat="%s" href="%s"><span class="d">%s</span><span class="b"><b>%s</b><em>%s</em></span><span class="c">%s</span></a>' % (
                p['category'], '/blog/' + p['previewUrl'][lang].split('/')[-1], p['date'], html.escape(p['title'][lang]), html.escape(p['excerpt'][lang]),
                ('<i class="k">%s</i>' % ('무료 키트' if lang == 'ko' else 'Free kit') if p.get('freeKit') else '') + html.escape(CATN[p['category']][lang])))
    tabs = lambda lang: ''.join('<button type="button" data-cat="%s">%s</button>' % (k, v) for k, v in [('all', '전체' if lang == 'ko' else 'All')] + [(c['id'], c['name'][lang]) for c in site['categories']])
    INDEX = '''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>BIZLEX Blog · Accounting, Tax, Payroll, QuickBooks</title>
    <meta name="description" content="회계·세무·급여·QuickBooks(Desktop·Online)를 한국어와 영어로 쉽게 설명하는 BIZLEX 블로그. Accounting, tax, payroll and QuickBooks Desktop and Online articles in Korean and English.">
    <link rel="canonical" href="https://taxnpaypro.com/blog/">
    <meta property="og:type" content="website"><meta property="og:site_name" content="BIZLEX"><meta property="og:url" content="https://taxnpaypro.com/blog/"><meta property="og:title" content="BIZLEX 블로그 · Blog"><meta property="og:description" content="회계·세무·급여·QuickBooks를 한국어와 영어로 쉽게 설명하는 BIZLEX 블로그. Accounting, tax, payroll and QuickBooks articles in Korean and English."><meta name="twitter:card" content="summary_large_image">
    <meta property="og:image" content="https://taxnpaypro.com/img/og/blog.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="BIZLEX 블로그 · Blog">
    <link rel="stylesheet" href="/fonts/pretendard/pretendardvariable-dynamic-subset.css"><link rel="stylesheet" href="/css/site.css">
    <style>
    :root{color-scheme:light}*{box-sizing:border-box}html,body{margin:0;background:#F5F6F4;color:#14202E}
    body{word-break:keep-all;overflow-wrap:break-word}
    .wrap{max-width:980px;margin:0 auto}
    .wrap{padding:40px max(16px,env(safe-area-inset-left,0px)) 64px}
    h1,h2.h1{font-weight:800;font-size:clamp(30px,4.6vw,44px);margin:0 0 8px}
    .sub{color:#556170;margin:0 0 14px}
    .intro{color:#14202E;margin:0 0 12px;line-height:1.7;max-width:760px}
    .start{margin:0 0 28px;line-height:2;font-size:15px}.start b{margin-right:6px}.start a{color:#8A6512;text-decoration:underline;text-underline-offset:3px}
    .tabs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .tabs button{font:inherit;font-size:14px;border:1px solid #D9DDDF;background:#fff;border-radius:999px;padding:7px 14px;cursor:pointer;min-height:40px}
    .tabs button[aria-pressed=true]{background:#14202E;color:#fff;border-color:#14202E}
    .post{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:4px 24px;padding:20px 0;border-bottom:1px solid #D9DDDF;color:inherit;text-decoration:none;align-items:baseline}
    @media(max-width:680px){.post{grid-template-columns:minmax(0,1fr)}}
    .post .d{font-size:13.5px;color:#556170}
    .post b{display:block;font-size:19px;line-height:1.4}.post em{display:block;font-style:normal;color:#556170;font-size:14.5px;margin-top:4px}
    .post .c{font-size:12.5px;background:#EEF0EE;border-radius:999px;padding:3px 10px;white-space:nowrap;justify-self:start}
    .post:hover b{text-decoration:underline}
    .post .k{font-style:normal;font-weight:700;color:#14202E;background:#D4A845;border-radius:999px;padding:2px 8px;margin-right:6px}
    footer{color:#556170;font-size:13px;margin-top:40px}footer p{margin:4px 0}
    [hidden]{display:none!important}
    :focus-visible{outline:3px solid #14202E;outline-offset:2px}
    </style></head><body>
    <header class="gh"><div class="gh-in"><a class="gh-logo" href="/" aria-label="BIZLEX, INC."><span class="biz">BIZ</span><span class="bar" aria-hidden="true"></span><span class="lex"><b>LEX</b><i>INC.</i></span></a>
    <nav class="gh-nav" aria-label="Main"><a href="/blog/" aria-current="page" data-ko="블로그" data-en="Blog">블로그</a><a href="/tools.html" data-ko="도구" data-en="Tools">도구</a><a href="/about.html" data-ko="소개" data-en="About">소개</a></nav>
    <div class="gh-lang" role="group" aria-label="Language"><button type="button" id="lk" aria-pressed="true">한국어</button><button type="button" id="le" aria-pressed="false">English</button></div></div></header>
    <main class="wrap">
    <section id="ko"><h1>BIZLEX 블로그</h1><p class="sub">회계·세무·급여·QuickBooks(Desktop·Online)를 쉬운 한국어로.</p><p class="intro">미국에서 사업하는 사장님과 장부 담당자가 실제로 자주 막히는 일을 다룹니다: 은행 거래 정리와 대조, 판매세·급여세 신고 준비, QuickBooks Desktop과 Online 사용법, 비거주자의 미국 법인 신고. 글마다 참고한 공식 자료를 출처로 함께 적습니다.</p><p class="start"><b>처음이라면</b> <a href="quickbooks-online-basics-korean.html">QuickBooks Online 기초</a> · <a href="us-llc-korean-nonresident-korean.html">비거주자 미국 LLC 안내</a> · <a href="/payroll-cost">직원 인건비 계산기</a> · <a href="/nv-sales-tax">NV 판매세 계산기</a> · <a href="/csv-to-qbo">은행 CSV→QBO 변환기</a></p><div class="tabs">%s</div><div class="list">%s</div></section>
    <section id="en" hidden><h2 class="h1">BIZLEX Blog</h2><p class="sub">Accounting, tax, payroll and QuickBooks Desktop and Online in plain English.</p><p class="intro">Practical guides for small business owners and bookkeepers in the US: cleaning up and reconciling bank transactions, preparing sales tax and payroll tax filings, working in QuickBooks Desktop and Online, and the US filings a foreign-owned company needs. Each guide lists the official sources it relies on.</p><p class="start"><b>New here?</b> <a href="quickbooks-online-basics-for-beginners.html">QuickBooks Online basics</a> · <a href="us-llc-for-korean-nonresidents.html">US LLC for nonresidents</a> · <a href="/payroll-cost">Payroll cost calculator</a> · <a href="/nv-sales-tax">NV sales tax calculator</a> · <a href="/csv-to-qbo">Bank CSV to QBO converter</a></p><div class="tabs">%s</div><div class="list">%s</div></section>
    <footer><p>© 2026 BIZLEX, INC. · taxnpaypro.com · <a href="/privacy.html" style="color:inherit">개인정보처리방침 · Privacy</a> · <a href="/terms.html" style="color:inherit">이용약관·면책 · Terms</a> · <a href="/editorial-policy.html" style="color:inherit">편집 정책 · Editorial policy</a> · <a href="/contact.html" style="color:inherit">문의 · Contact</a></p><p>QuickBooks is a registered trademark of Intuit Inc. BIZLEX is an Intuit referral partner and may earn a fee through referral links; articles are not endorsed by Intuit. Articles are general information, not tax, legal or accounting advice.</p></footer>
    </main>
    <script>
    (function(){
    function lang(l){document.getElementById('ko').hidden=l!=='ko';document.getElementById('en').hidden=l!=='en';document.documentElement.lang=l;
    document.querySelectorAll('.gh-nav a[data-en]').forEach(function(a){a.textContent=a.dataset[l]});document.getElementById('lk').setAttribute('aria-pressed',l==='ko');document.getElementById('le').setAttribute('aria-pressed',l==='en');try{localStorage.setItem('bizlex-lang',l)}catch(e){}}
    document.getElementById('lk').onclick=function(){lang('ko')};document.getElementById('le').onclick=function(){lang('en')};
    var s=null;try{s=localStorage.getItem('bizlex-lang')}catch(e){};lang(s==='en'?'en':'ko');
    document.querySelectorAll('section').forEach(function(sec){var bs=sec.querySelectorAll('.tabs button');
    function pick(c){bs.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.cat===c)});sec.querySelectorAll('.post').forEach(function(p){p.hidden=!(c==='all'||p.dataset.cat===c)})}
    bs.forEach(function(b){b.onclick=function(){pick(b.dataset.cat)}});pick('all')});
    })();
    </script></body></html>
    ''' % (tabs('ko'), ''.join(rows['ko']), tabs('en'), ''.join(rows['en']))
    open(os.path.join(B, 'index.html'), 'w', encoding='utf-8').write(INDEX)
    home = open(os.path.join(R, 'data', 'home_template.html'), encoding='utf-8').read()
    assert home.count('__FALLBACK__') == 1
    fb = json.dumps(site, ensure_ascii=False).replace('</', '<\\/')
    # latest posts as plain HTML links so crawlers see them without running the script (the script redraws this list)
    assert home.count('__HOME_POSTS__') == 1
    hp = ''.join('<a class="post" href="%s" target="_top"><span class="pd">%s</span><div><h3>%s</h3><p>%s</p></div><span class="pc">%s</span></a>' % (
        html.escape(p['url']['ko']), p['date'], html.escape(p['title']['ko']), html.escape(p['excerpt']['ko']), html.escape(CATN[p['category']]['ko'])) for p in posts[3:6])
    # the three newest go under the hero (plain links too); the blog section below starts at the fourth
    assert home.count('__HOME_LATEST__') == 1
    latest = lambda l: ''.join('<li><a href="%s" target="_top"><span>%s</span><b>%s</b></a></li>' % (html.escape(p['url'][l]), p['date'], html.escape(p['title'][l])) for p in posts[:3])
    open(os.path.join(R, 'index.html'), 'w', encoding='utf-8').write(home.replace('__HOME_LATEST__', latest('ko')).replace('__FALLBACK__', fb).replace('__HOME_POSTS__', hp))
    # English home at /en/: same page with the English text already in place (data-en), so search engines index it
    hp_en = ''.join('<a class="post" href="%s" target="_top"><span class="pd">%s</span><div><h3>%s</h3><p>%s</p></div><span class="pc">%s</span></a>' % (
        html.escape(p['url']['en']), p['date'], html.escape(p['title']['en']), html.escape(p['excerpt']['en']), html.escape(CATN[p['category']]['en'])) for p in posts[3:6])
    os.makedirs(os.path.join(R, 'en'), exist_ok=True)
    open(os.path.join(R, 'en', 'index.html'), 'w', encoding='utf-8').write(english_home(home.replace('__HOME_LATEST__', latest('en')).replace('__FALLBACK__', fb).replace('__HOME_POSTS__', hp_en)))
    # sitemap.xml + robots.txt for Google Search Console
    urls = [('https://%s/' % DOMAIN, site['updated']), ('https://%s/en/' % DOMAIN, site['updated']), ('https://%s/csv-to-qbo' % DOMAIN, site['updated']), ('https://%s/nv-sales-tax' % DOMAIN, site['updated']), ('https://%s/payroll-cost' % DOMAIN, site['updated']), ('https://%s/paycheck' % DOMAIN, '2026-12-17')] + [('https://%s/%s/%s' % (DOMAIN, d, c), '2026-12-17') for d in ('payroll', 'paycheck') for c in ('nv', 'ca', 'tx', 'wa', 'ga')] + [ ('https://%s/blog/' % DOMAIN, site['updated']), ('https://%s/privacy.html' % DOMAIN, '2026-12-17'), ('https://%s/terms.html' % DOMAIN, '2026-12-17'), ('https://%s/about.html' % DOMAIN, '2026-12-20'), ('https://%s/contact.html' % DOMAIN, '2026-12-20'), ('https://%s/editorial-policy.html' % DOMAIN, '2026-12-20'), ('https://%s/tools.html' % DOMAIN, '2026-12-20')]
    for p in posts:
        for lang in ('ko', 'en'): urls.append((p['url'][lang], p.get('updated', p['date'])))
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
        '  <url><loc>%s</loc><lastmod>%s</lastmod></url>\n' % (html.escape(u), d) for u, d in urls) + '</urlset>\n'
    open(os.path.join(R, 'sitemap.xml'), 'w', encoding='utf-8').write(sm)
    open(os.path.join(R, 'robots.txt'), 'w', encoding='utf-8').write('User-agent: *\nAllow: /\nSitemap: https://%s/sitemap.xml\n' % DOMAIN)
    # visitor statistics (Cloudflare Web Analytics): token in data/site_base.json "cfAnalyticsToken"; empty = off
    tok = (base.get('cfAnalyticsToken') or '').strip()
    if tok and not re.fullmatch(r'[0-9a-f]{32}', tok): print('ERRORS:\n - cfAnalyticsToken must be 32 hex characters'); sys.exit(1)
    snip = ("<!--cfwa--><script type=\"module\" src=\"https://static.cloudflareinsights.com/beacon.min.js\" data-cf-beacon='{\"token\": \"%s\"}'></script><!--/cfwa-->" % tok) if tok else ''
    pages = [os.path.join(R, 'index.html'), os.path.join(R, 'csv-to-qbo.html'), os.path.join(R, 'nv-sales-tax.html'), os.path.join(R, 'payroll-cost.html'), os.path.join(R, 'paycheck.html'), os.path.join(R, 'privacy.html'), os.path.join(R, 'terms.html'), os.path.join(R, 'about.html'), os.path.join(R, 'contact.html'), os.path.join(R, 'editorial-policy.html'), os.path.join(R, 'tools.html'), os.path.join(R, 'en', 'index.html')] + glob.glob(os.path.join(R, 'payroll', '*.html')) + glob.glob(os.path.join(R, 'paycheck', '*.html')) + glob.glob(os.path.join(B, '*.html'))
    for f in pages:
        s = open(f, encoding='utf-8').read()
        s = re.sub(r'<!--cfwa-->.*?<!--/cfwa-->', '', s, flags=re.S)
        # dates, form numbers and Korean "word(...)" stay on one line (js/nowrap.js; adds spans only, text unchanged)
        s = re.sub(r'<!--nw--><script[^>]*></script><!--/nw-->', '', s)
        i = s.rfind('</body>')
        nw = '<!--nw--><script src="/js/nowrap.js" defer></script><!--/nw-->'
        s = s[:i] + nw + s[i:] if i >= 0 else s + nw
        if snip:
            i = s.rfind('</body>')
            s = s[:i] + snip + s[i:] if i >= 0 else s + snip
        open(f, 'w', encoding='utf-8').write(s)
    print('built %d posts' % len(posts))

if __name__ == '__main__':
    main()
