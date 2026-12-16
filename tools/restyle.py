"""Strip inline style="" attributes from a post body and keep only the meaning as classes.

The post sources in src/*/Blog_*.html carry inline styles (teal h2 underlines, blue links,
colored boxes, table borders). The page template's CSS now styles posts in one place, so the
build removes every style attribute and maps the few things that carry meaning to classes:

  td/th  text-align right/center      -> r / c
         white-space:nowrap           -> nw
         font-weight bold (td, tr, p) -> b
         green / red / amber cell     -> ok / bad / hl   (light zebra or label tints are dropped)
  tr     dark background              -> hd  (a header row inside tbody)
  li/ul  list-style:none              -> nl
  p/span/td/ul monospace or pre-wrap  -> code (block) / mono (inline)
  p      font-size <= 14px            -> fine  (captions, "example values" notes)
  p/div  warm left-border box         -> note, only the first one per post (others become plain text)
  p/div  teal "who this is for" box   -> plain paragraph (box removed)

The source files are not changed.
"""
import re

TAG = re.compile(r'<([a-zA-Z][a-zA-Z0-9]*)\b([^>]*?)\sstyle=("([^"]*)"|\'([^\']*)\')([^>]*)>')


def _decl(s):
    d = {}
    for part in s.split(';'):
        if ':' in part:
            k, v = part.split(':', 1)
            d[k.strip().lower()] = v.strip().lower()
    return d


def _rgb(v):
    m = re.search(r'#([0-9a-f]{6}|[0-9a-f]{3})\b', v or '')
    if not m:
        return None
    h = m.group(1)
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def _tint(v):
    """Rough color class of a background: dark, green, red, amber, teal or light (neutral)."""
    c = _rgb(v)
    if not c:
        return None
    r, g, b = c
    lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
    if lum < 0.45:
        return 'dark'
    if g > r + 12 and g > b + 12:
        return 'green'
    if r > g + 25 and r > b + 25 and g < 225:
        return 'red' if g < b + 20 or g < 215 else 'amber'
    if r > b + 25:
        return 'amber'
    if b > r + 15 and g > r + 15 and abs(g - b) < 25 and r < 240:
        return 'teal'
    return 'light'


def restyle(body):
    state = {'note': False}

    def fix(m):
        tag, before, after = m.group(1).lower(), m.group(2), m.group(6)
        d = _decl(m.group(4) if m.group(4) is not None else m.group(5))
        cls = []
        ta = d.get('text-align', '')
        bg = d.get('background', d.get('background-color', ''))
        bl = d.get('border-left', '')
        mono = 'monospace' in d.get('font-family', '') or 'pre' in d.get('white-space', '')
        if tag in ('td', 'th'):
            if ta == 'right': cls.append('r')
            elif ta == 'center': cls.append('c')
            if d.get('white-space') == 'nowrap': cls.append('nw')
        if tag in ('td', 'tr') and d.get('font-weight') in ('700', 'bold'):
            cls.append('b')
        if tag == 'td':
            t = _tint(bg)
            if t == 'green': cls.append('ok')
            elif t == 'red': cls.append('bad')
            elif t == 'amber': cls.append('hl')
            if mono: cls.append('mono')
        if tag == 'tr':
            t = _tint(bg)
            if t == 'dark': cls.append('hd')
            elif t == 'red': cls.append('bad')
        if tag in ('li', 'ul', 'ol') and d.get('list-style') == 'none':
            cls.append('nl')
        if tag == 'ul' and mono:
            cls.append('code')
        if tag == 'span' and mono:
            cls.append('mono')
        if tag in ('p', 'div'):
            fs = re.match(r'(\d+(?:\.\d+)?)px', d.get('font-size', ''))
            edge = _rgb(bl)
            fill = _rgb(bg)
            warm = (edge and edge[0] > edge[2] + 60) or (not edge and fill and _tint(bg) in ('amber', 'red'))
            if mono:
                cls.append('code')
            elif warm:
                # caution / tip box: keep only the first one in the post
                if not state['note']:
                    cls.append('note'); state['note'] = True
            # teal or blue boxes ("who this is for", summaries) and plain tinted boxes: box removed, text kept
            if fs and float(fs.group(1)) <= 14 and 'code' not in cls:
                cls.append('fine')
            if tag == 'p' and d.get('font-weight') in ('700', 'bold'):
                cls.append('b')
        if not cls:
            return '<%s%s%s>' % (m.group(1), before, after)
        cm = re.search(r'\sclass="([^"]*)"', before + after)
        if cm:
            return ('<%s%s%s>' % (m.group(1), before, after)).replace(cm.group(0), ' class="%s %s"' % (cm.group(1), ' '.join(cls)), 1)
        return '<%s%s class="%s"%s>' % (m.group(1), before, ' '.join(cls), after)

    return TAG.sub(fix, body)
