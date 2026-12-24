"""Build paycheck.html and paycheck/<st>.html from tools/paycheck/body.html + script.js, using the head/CSS of payroll-cost.html.
Run: python3 tools/paycheck/make.py   (then python3 tools/build.py)"""
import re, json, sys, os
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
H = os.path.join(R, 'tools', 'paycheck')
src = open(R + '/payroll-cost.html', encoding='utf-8').read()
head = src[:src.index('</style>')]
header = src[src.index('<body'):src.index('</header>') + len('</header>')]
head = re.sub(r'<title>.*?</title>', '<title>Paycheck Calculator 2026–2027 (NV, CA, TX, WA, GA) · 급여 실수령액 계산기</title>', head)
head = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Free paycheck calculator for Nevada, California, Texas, Washington and Georgia: take-home pay after federal income tax (IRS Pub. 15-T), Social Security, Medicare and state withholding. 2026 and 2027 tables. 급여 실수령액 계산기.">', head)
head = head.replace('https://taxnpaypro.com/payroll-cost', 'https://taxnpaypro.com/paycheck')
head = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="Paycheck Calculator 2026–2027 (NV, CA, TX, WA, GA)">', head)
head = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="Take-home pay after federal and state withholding for NV, CA, TX, WA and GA. Free, runs in your browser.">', head)
ld = {"@context": "https://schema.org", "@type": "WebApplication", "name": "Paycheck Calculator (NV, CA, TX, WA, GA)", "url": "https://taxnpaypro.com/paycheck",
      "applicationCategory": "FinanceApplication", "operatingSystem": "Any (web browser)", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
      "description": "Estimate take-home pay after federal income tax, Social Security, Medicare and state withholding in Nevada, California, Texas, Washington and Georgia, using 2026 and 2027 tables. Runs in your browser.",
      "publisher": {"@type": "Organization", "name": "BIZLEX, INC.", "url": "https://taxnpaypro.com/"}}
head = re.sub(r'<script type="application/ld\+json">.*?</script>', '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>', head, flags=re.S)
extra_css = '''
.seg{display:flex;border:1px solid var(--rule);border-radius:8px;overflow:hidden;min-height:46px}
.seg button{flex:1;border:0;border-right:1px solid var(--rule);background:transparent;color:var(--muted);font:500 15px var(--sans);cursor:pointer}
.seg button:last-child{border-right:0}.seg button[aria-pressed=true]{background:var(--ink);color:var(--sheet)}
.in select{border:0;background:transparent;color:var(--ink);font:500 15px var(--sans);width:100%;padding:10px 2px;outline:0}
@media(max-width:350px){.in select{font-size:13.5px}}
details.more{margin-top:16px;border-top:1px solid var(--rule);padding-top:10px}
details.more summary{cursor:pointer;font-weight:600;font-size:15px;min-height:40px;display:flex;align-items:center}
.st-CA,.st-GA,.salary,.m-gu,.m-bo,.m-fp{display:none}
body[data-mode=gu] .m-gu,body[data-mode=bo] .m-bo,body[data-mode=fp] .m-fp{display:block}body[data-mode=fp] .m-fp .row2{display:grid}body[data-mode=fp] .otblock,body[data-mode=fp] .tipblock,body[data-mode=bo] .tipblock{display:none}
body[data-st=CA] .m-fp .nonca{display:none}body:not([data-sep=quit]) .fpquit{display:none!important}
.due{margin:10px 0 0;padding:10px 12px;border-left:4px solid var(--gold);background:var(--soft);border-radius:6px;font-size:14px}
details.tiphelp{margin-top:8px}details.tiphelp summary{cursor:pointer;font-size:14px;color:var(--muted);min-height:36px;display:flex;align-items:center}
.chips button[aria-pressed=true]{background:var(--ink);color:var(--sheet);border-color:var(--ink)}body[data-mode=gu] .payin{display:none!important}
.seg.mode{margin:-6px 0 14px}
@media(max-width:520px){.seg.mode{display:grid;grid-template-columns:1fr 1fr}.seg.mode button{min-height:44px;border-bottom:1px solid var(--rule)}.seg.mode button:nth-child(2n){border-right:0}.seg.mode button:nth-child(n+3){border-bottom:0}}
body[data-st=CA] .st-CA,body[data-st=GA] .st-GA,body[data-pt=s] .salary{display:block}
body[data-pt=s] .hourly{display:none}
.tools{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tools .reset{margin-top:14px}.tools #reset{grid-column:1/-1;margin-top:0}
.notes{columns:1}
.steps{padding-left:20px;margin:12px 0 0}.steps li{margin:6px 0}
.faq h3{font:700 17px/1.4 var(--display);margin:20px 0 4px}.faq p{margin:0 0 8px;max-width:72ch}.faq a{color:inherit}
tbody td .hint{display:block;margin:2px 0 0}
@media print{header.gh,.headrule .lede,.card:not(.res),.faq,footer,aside{display:none!important}.grid{display:block}.res{position:static}body{background:#fff}}
'''
body = open(os.path.join(H, 'body.html'), encoding='utf-8').read()
script = open(os.path.join(H, 'script.js'), encoding='utf-8').read()
footer = '<footer><div class="wrap"><span class="e">Estimates for planning; not tax or legal advice. Payroll software applies the official tables per pay period.</span><span class="k">계획용 추정치이며 세무·법률 자문이 아닙니다. 실제 급여 프로그램은 공식 표를 급여 주기별로 적용합니다.</span> © BIZLEX, INC. · taxnpaypro.com · <a href="/privacy.html" style="color:inherit">Privacy</a> · <a href="/terms.html" style="color:inherit">Terms</a> · <a href="/editorial-policy.html" style="color:inherit">Editorial policy</a> · <a href="/contact.html" style="color:inherit">Contact</a></div></footer>'
page = head + extra_css + '</style>\n</head>\n' + header + '\n' + body + '\n' + footer + '\n<script src="/js/paytax.js"></script>\n<script>\n' + script + '</script>\n</body>\n</html>\n'
open(R + '/paycheck.html', 'w', encoding='utf-8').write(page)
import os
os.makedirs(R + '/paycheck', exist_ok=True)
NAMES = {'nv': ('Nevada', '네바다'), 'ca': ('California', '캘리포니아'), 'tx': ('Texas', '텍사스'), 'wa': ('Washington', '워싱턴'), 'ga': ('Georgia', '조지아')}
for c, (en, ko) in NAMES.items():
    q = page.replace('<html lang="en">', '<html lang="en" data-st="%s">' % c.upper(), 1)
    q = re.sub(r'<title>.*?</title>', '<title>%s Paycheck Calculator 2026–2027 · %s 급여 실수령액 계산기</title>' % (en, ko), q, count=1)
    q = q.replace('https://taxnpaypro.com/paycheck"', 'https://taxnpaypro.com/paycheck/%s"' % c)
    q = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="Free %s paycheck calculator: take-home pay after federal income tax, Social Security, Medicare and %s withholding, plus net-to-gross and bonus calculators. 2026 and 2027 tables. %s 급여 실수령액 계산기.">' % (en, en, ko), q, count=1)
    q = q.replace('<span class="e">Paycheck calculator: what lands in the bank</span><span class="k">급여 실수령액 계산기</span>', '<span class="e">%s paycheck calculator</span><span class="k">%s 급여 실수령액 계산기</span>' % (en, ko), 1)
    open(R + '/paycheck/%s.html' % c, 'w', encoding='utf-8').write(q)
print('ok', len(page))
