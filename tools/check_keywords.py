"""Check that each blog post's main keyword (meta.json "keyword") shows up where search engines look.

Run after tools/build.py:  python3 tools/check_keywords.py
For every post and language it reports whether each word of the keyword appears in
the search title (<title>), the H1, the meta description and the first two paragraphs.
A word counts if it, or a known synonym, is found (case-insensitive).
"""
import glob, html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STOP = {'vs', 'to', 'of', 'the', 'a', 'an', 'and', 'for', 'which', 'in', 'on'}
ALIAS = {
    'non-us': ['non-us', 'nonresident'],
    'classes': ['class'],
    'locations': ['location'],
    'qbo': ['qbo', 'quickbooks online'],
    'quickbooks': ['quickbooks', '퀵북스'],
    'ein': ['ein'],
    'eitc': ['eitc', 'earned income'],
    's-corp': ['s corp', 's-corp', 's코퍼레이션'],
    'c-corp': ['c corp', 'c-corp', 'c 코퍼레이션'],
}


def text(s):
    return html.unescape(re.sub(r'<[^>]+>', ' ', s)).lower()


def parts(path):
    s = open(path, encoding='utf-8').read()
    title = text(re.search(r'<title>(.*?)</title>', s, re.S).group(1))
    desc = (re.search(r'<meta name="description" content="([^"]*)"', s) or [None, ''])[1]
    h1 = text(re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S).group(1))
    body = (re.search(r'<article.*?</article>|<main.*?</main>', s, re.S) or [s])[0]
    ps = re.findall(r'<p[^>]*>(.*?)</p>', body, re.S)
    return {'title': title, 'h1': h1, 'desc': html.unescape(desc).lower(), 'intro': text(' '.join(ps[:2]))}


def found(word, hay):
    opts = ALIAS.get(word, [word])
    stem = lambda w: w if re.search('[가-힣]', w) else w[:max(4, len(w) - 2)]
    return any(stem(o) in hay for o in opts)


def main():
    rows, misses = 0, []
    for m in sorted(glob.glob(os.path.join(ROOT, 'src', '*', 'meta.json'))):
        j = json.load(open(m, encoding='utf-8'))
        if 'keyword' not in j:
            misses.append((os.path.basename(os.path.dirname(m)), '-', 'no keyword in meta.json'))
            continue
        for lang in ('ko', 'en'):
            kw = j['keyword'][lang].lower()
            words = [w for w in re.split(r'\s+', kw) if w and w not in STOP]
            p = parts(os.path.join(ROOT, 'blog', j['slug'][lang] + '.html'))
            rows += 1
            for where in ('title', 'h1', 'desc', 'intro'):
                lost = [w for w in words if not found(w, p[where])]
                if lost:
                    misses.append((j['slug'][lang], where, ' '.join(lost)))
    by = {}
    for slug, where, lost in misses:
        by.setdefault(where, []).append((slug, lost))
    print('checked %d pages' % rows)
    for where in ('title', 'h1', 'desc', 'intro', '-'):
        if where in by:
            print('%-6s missing in %d pages' % (where, len(by[where])))
            for slug, lost in by[where][:200]:
                print('   %s: %s' % (slug, lost))
    return 1 if 'title' in by or '-' in by else 0


if __name__ == '__main__':
    sys.exit(main())
