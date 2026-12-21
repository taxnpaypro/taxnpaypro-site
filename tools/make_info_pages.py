"""Build /about.html, /contact.html and /editorial-policy.html (KO + EN) from the shell of terms.html.
Run: python3 tools/make_info_pages.py   (then python3 tools/build.py)"""
import os, re, html

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UPDATED = ('2026년 12월 20일', 'December 20, 2026')
EMAIL = 'payroll@taxnpaypro.com'

PAGES = {
'about': dict(
 title=('소개', 'About'),
 desc='About BIZLEX, INC. and taxnpaypro.com: practical accounting, tax, payroll and QuickBooks articles in Korean and English, plus free payroll and sales tax calculators. BIZLEX 소개.',
 ko='''
<p>BIZLEX는 비즈니스(BIZ)와 라틴어로 법을 뜻하는 LEX를 합친 이름입니다. 사업의 숫자와, 그 숫자가 지켜야 할 규칙을 함께 다룬다는 뜻입니다.</p>
<h2>이 사이트에서 하는 일</h2>
<ul>
<li><b>실무 글:</b> 미국 스몰 비즈니스의 회계·세무·급여·QuickBooks(Desktop·Online) 문제를 한국어와 영어로 정리합니다. 장부가 안 맞을 때 원인을 찾는 순서, 신고 전에 확인할 숫자, 세법이 바뀐 부분처럼 바로 쓸 수 있는 내용을 다룹니다.</li>
<li><b>무료 도구:</b> 직원 실수령액·인건비 계산기(NV·CA·TX·WA·GA), 네바다 판매세 계산기, 은행 CSV를 QuickBooks Desktop 파일로 바꾸는 변환기를 운영합니다. 모두 회원가입 없이 쓰고, 입력한 값과 파일은 브라우저 안에서만 처리됩니다.</li>
<li><b>무료 키트:</b> 글에 맞춘 엑셀·PDF 키트를 가입 없이 내려받을 수 있습니다.</li>
</ul>
<h2>누구를 위한 사이트인가요</h2>
<p>직접 장부를 보는 사장님, 회사 장부와 급여를 맡은 직원, QuickBooks로 일하는 북키퍼를 위해 씁니다. 영어 자료가 부담스러운 분은 한국어로, 영어가 편한 분은 영어로 같은 내용을 읽을 수 있습니다.</p>
<h2>글을 만드는 방법</h2>
<p>숫자와 규정은 IRS, 사회보장국(SSA), 각 주 세무·노동 기관, Intuit 공식 도움말 같은 원 자료로만 확인하고, 글마다 출처를 밝힙니다. 자세한 기준은 <a href="/editorial-policy.html">편집·검증 정책</a>에 있습니다.</p>
<h2>회사 정보</h2>
<p>BIZLEX, INC. · 네바다 · <a href="/contact.html">문의</a></p>
<p class="meta">이 사이트의 글과 도구는 일반적인 정보이며, 개별 상황에 대한 세무·법률·회계 자문이 아닙니다.</p>
''',
 en='''
<p>BIZLEX combines BIZ (business) with LEX, Latin for law. The name reflects what the site covers: the numbers in a business and the rules those numbers have to follow.</p>
<h2>What this site does</h2>
<ul>
<li><b>Practical articles</b> on accounting, tax, payroll and QuickBooks (Desktop and Online) for US small businesses, in English and Korean: how to find why the books do not tie, which numbers to check before filing, and what changed in the rules.</li>
<li><b>Free tools:</b> employee paycheck and employer payroll cost calculators (NV, CA, TX, WA, GA), a Nevada sales tax calculator, and a bank CSV to QuickBooks Desktop converter. No sign-up; what you enter stays in your browser.</li>
<li><b>Free kits:</b> Excel and PDF kits that go with the articles, downloadable without an account.</li>
</ul>
<h2>Who it is for</h2>
<p>Owners who keep their own books, staff who handle the company's books and payroll, and bookkeepers who work in QuickBooks. Every article is published in both English and Korean.</p>
<h2>How the articles are made</h2>
<p>Numbers and rules are checked against primary sources such as the IRS, the Social Security Administration, state tax and labor agencies and Intuit's own help articles, and each article lists its sources. The details are in our <a href="/editorial-policy.html">editorial policy</a>.</p>
<h2>Company</h2>
<p>BIZLEX, INC. · Nevada · <a href="/contact.html">Contact</a></p>
<p class="meta">Articles and tools on this site are general information, not tax, legal or accounting advice for your situation.</p>
'''),
'contact': dict(
 title=('문의', 'Contact'),
 desc='Contact BIZLEX, INC. (taxnpaypro.com) about an article or a free tool, or to report an error. BIZLEX 문의.',
 ko=f'''
<p>글이나 무료 도구에 대한 질문, 오류 신고는 이메일로 보내 주세요. 한국어 또는 영어로 답변드립니다.</p>
<p style="font-size:20px;font-weight:700;margin:18px 0"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
<h2>이런 내용을 보내 주세요</h2>
<ul>
<li>글이나 계산기에서 틀린 숫자, 바뀐 규정, 깨진 링크</li>
<li>도구가 예상대로 작동하지 않을 때: 사용한 페이지, 브라우저, 화면 설명</li>
<li>다뤄 줬으면 하는 주제</li>
</ul>
<h2>보내기 전에 확인해 주세요</h2>
<ul>
<li>이메일로 개인 세무 상담이나 신고 대행은 해 드리지 못합니다. 개별 상황은 자격을 갖춘 세무 전문가와 상의하세요.</li>
<li>사회보장번호(SSN), 은행·카드 번호, 세금 신고서 원본 같은 민감한 정보는 보내지 마세요.</li>
</ul>
<p>오류 신고를 받으면 공식 자료로 다시 확인한 뒤 고치고, 글의 수정일을 갱신합니다. 정정 기준은 <a href="/editorial-policy.html">편집·검증 정책</a>에 있습니다.</p>
<p class="meta">BIZLEX, INC. · 네바다 · 보내 주신 이메일은 답장에만 쓰입니다 (<a href="/privacy.html">개인정보처리방침</a>).</p>
''',
 en=f'''
<p>Email us with questions about an article or a free tool, or to report an error. We reply in English or Korean.</p>
<p style="font-size:20px;font-weight:700;margin:18px 0"><a href="mailto:{EMAIL}">{EMAIL}</a></p>
<h2>Good reasons to write</h2>
<ul>
<li>A wrong number, an outdated rule or a broken link in an article or calculator</li>
<li>A tool that does not work as expected: tell us the page, your browser and what you saw</li>
<li>A topic you would like us to cover</li>
</ul>
<h2>Before you send</h2>
<ul>
<li>We cannot give individual tax advice or prepare returns by email. Please talk to a qualified tax professional about your own situation.</li>
<li>Please do not send Social Security numbers, bank or card numbers, or copies of tax returns.</li>
</ul>
<p>When an error is reported, we check it against the official source, correct the page and update its date. See our <a href="/editorial-policy.html">editorial policy</a> for how corrections are handled.</p>
<p class="meta">BIZLEX, INC. · Nevada · Your email is used only to reply (<a href="/privacy.html">privacy policy</a>).</p>
'''),
'editorial-policy': dict(
 title=('편집·검증 정책', 'Editorial Policy'),
 desc='How taxnpaypro.com articles and calculators are researched, checked, updated and corrected; how ads and referral links are kept separate from content. 편집·검증 정책.',
 ko=f'''
<p>taxnpaypro.com의 글과 계산기를 어떤 자료로, 어떤 절차를 거쳐 만들고 고치는지 정리한 기준입니다.</p>
<h2>1. 숫자와 규정은 원 자료로 확인합니다</h2>
<ul>
<li>세율, 한도액, 기한, 서식 번호 같은 숫자와 규정은 IRS, 사회보장국(SSA), 미국 노동부, 각 주 기관(네바다 세무국, 캘리포니아 EDD, 텍사스 노동위원회, 워싱턴 ESD, 조지아 세무국 등), Intuit 공식 도움말에서 직접 확인합니다.</li>
<li>원 자료가 없는 내용(소프트웨어 요금 비교, 최근 판결 해설 등)에만 보조 자료를 쓰며, 그때도 출처를 밝힙니다.</li>
<li>글 끝에 확인한 출처를 링크로 밝힙니다.</li>
</ul>
<h2>2. 게시 전 검증</h2>
<ul>
<li>글의 계산과 표는 다시 계산해 맞는지 확인하고, 엑셀 수식은 실제로 실행해 봅니다.</li>
<li>게시 전에 작성과 분리된 2차 검토에서 숫자·기한·규정을 원 자료와 다시 대조합니다. 확인되지 않는 내용이 있으면 게시를 보류합니다.</li>
<li>예시에 나오는 회사·금액은 가상이며, 글에 그렇게 표시합니다.</li>
</ul>
<h2>3. 계산기</h2>
<ul>
<li>급여 계산기는 IRS Publication 15-T와 각 주의 공식 원천징수 표·요율을 그대로 옮겨 계산합니다. 별도로 만든 계산 프로그램과 결과를 비교하는 자동 테스트를 거칩니다.</li>
<li>각 계산기에 기준 자료와 마지막 확인일을 표시하고, 매년 1월 새 요율이 나오면 갱신합니다.</li>
<li>입력값은 브라우저 안에서만 계산되며 서버로 보내지 않습니다.</li>
</ul>
<h2>4. 업데이트와 정정</h2>
<ul>
<li>세법이나 화면이 바뀌면 글을 고치고 수정일을 갱신합니다.</li>
<li>오류를 발견하시면 <a href="/contact.html">문의 페이지</a>의 이메일({EMAIL})로 알려 주세요. 원 자료로 확인한 뒤 고칩니다.</li>
</ul>
<h2>5. 광고와 제휴 링크</h2>
<ul>
<li>이 사이트에는 Google AdSense 광고가 표시될 수 있습니다. 광고는 Google이 고르며, 어떤 글을 쓰고 어떤 결론을 내리는지에 영향을 주지 않습니다.</li>
<li>BIZLEX는 Intuit 추천 파트너입니다. QuickBooks 링크로 가입하면 소개 수수료를 받을 수 있으며, 해당 링크 옆에 항상 표시합니다. 다른 제품이 더 맞는 경우에는 그렇게 씁니다.</li>
</ul>
<h2>6. AI 도구 사용</h2>
<p>글의 초안 작성과 자료 정리에 AI 도구를 함께 사용합니다. 게시 전에 모든 숫자·기한·규정은 위 1~2항의 절차대로 원 자료와 다시 대조합니다.</p>
<h2>7. 자문이 아닙니다</h2>
<p>이 사이트의 글과 도구는 일반적인 정보입니다. 개별 상황에 대한 세무·법률·회계 판단은 자격을 갖춘 전문가와 상의하세요. 자세한 내용은 <a href="/terms.html">이용약관·면책</a>에 있습니다.</p>
<p class="meta">최종 수정: {UPDATED[0]} · BIZLEX, INC.</p>
''',
 en=f'''
<p>This page explains what sources the articles and calculators on taxnpaypro.com rely on and how they are checked, updated and corrected.</p>
<h2>1. Numbers and rules come from primary sources</h2>
<ul>
<li>Rates, limits, deadlines and form numbers are checked directly with the IRS, the Social Security Administration, the US Department of Labor, state agencies (Nevada Department of Taxation, California EDD, Texas Workforce Commission, Washington ESD, Georgia Department of Revenue and others) and Intuit's own help articles.</li>
<li>Secondary sources are used only where no primary source exists, such as software price comparisons or commentary on a recent court ruling, and are always cited.</li>
<li>Each article links the sources it was checked against.</li>
</ul>
<h2>2. Checks before publishing</h2>
<ul>
<li>Calculations and tables are recomputed, and spreadsheet formulas are run to confirm they work.</li>
<li>Before publishing, a second review separate from the drafting compares the numbers, deadlines and rules with the primary sources again. Anything that cannot be confirmed holds the article back.</li>
<li>Businesses and amounts in examples are invented and labeled as such.</li>
</ul>
<h2>3. Calculators</h2>
<ul>
<li>The payroll calculators apply IRS Publication 15-T and each state's official withholding tables and rates, and are tested automatically against a separately written implementation.</li>
<li>Each calculator shows its sources and the date it was last checked, and is updated when new rates come out each January.</li>
<li>What you enter is calculated in your browser and never sent to a server.</li>
</ul>
<h2>4. Updates and corrections</h2>
<ul>
<li>When the law or a software screen changes, the article is revised and its date updated.</li>
<li>If you find an error, email {EMAIL} (see the <a href="/contact.html">contact page</a>). We check it against the primary source and correct it.</li>
</ul>
<h2>5. Ads and referral links</h2>
<ul>
<li>Google AdSense ads may appear on this site. Google chooses the ads, and they have no influence on what we write or conclude.</li>
<li>BIZLEX is an Intuit referral partner and may earn a fee when someone signs up for QuickBooks through our link; the link is always labeled. When another product fits better, we say so.</li>
</ul>
<h2>6. Use of AI tools</h2>
<p>AI tools help with drafting and organizing research. Before anything is published, every number, deadline and rule is checked against primary sources as described in sections 1 and 2.</p>
<h2>7. Not advice</h2>
<p>Articles and tools on this site are general information. For decisions about your own situation, consult a qualified professional. See the <a href="/terms.html">terms and disclaimer</a>.</p>
<p class="meta">Last updated {UPDATED[1]} · BIZLEX, INC.</p>
'''),
'tools': dict(
 title=('무료 도구', 'Free Tools'),
 desc='Free paycheck and payroll cost calculators for NV, CA, TX, WA and GA, a Nevada sales tax calculator and a bank CSV to QuickBooks Desktop converter. No sign-up; runs in your browser. 무료 계산기·변환기 모음.',
 ko='''
<p>모두 무료이고 회원가입이 필요 없습니다. 입력한 숫자와 파일은 브라우저 안에서만 처리되며 서버로 전송되지 않습니다.</p>
<h2><a href="/paycheck">급여 실수령액 계산기</a></h2>
<p>직원 입장에서 급여와 W-4 내용을 넣으면 연방 소득세, Social Security, Medicare, 주 원천징수를 뺀 실수령액이 나옵니다. 세전 역산, 보너스, 식당 팁, 퇴사 정산도 계산합니다.</p>
<p>주별: <a href="/paycheck/nv">NV</a> · <a href="/paycheck/ca">CA</a> · <a href="/paycheck/tx">TX</a> · <a href="/paycheck/wa">WA</a> · <a href="/paycheck/ga">GA</a></p>
<p class="meta">기준: IRS Publication 15-T(2026·2027년), 각 주 원천징수 표 · 2026년 12월 17일 확인</p>
<h2><a href="/payroll-cost">직원 인건비 계산기</a></h2>
<p>사장님 입장에서 시급이나 연봉을 넣으면 직원 한 명에게 실제로 드는 비용(고용주 급여세, 주 실업보험, 주별 고용주 세금, 오버타임)이 2주·월·분기·연간으로 나옵니다. 예산으로 시급 역산, W-2와 1099 비교도 됩니다.</p>
<p>주별 급여 안내: <a href="/payroll/nv">NV</a> · <a href="/payroll/ca">CA</a> · <a href="/payroll/tx">TX</a> · <a href="/payroll/wa">WA</a> · <a href="/payroll/ga">GA</a></p>
<p class="meta">기준: SSA·IRS 급여세, 각 주 실업보험·고용주 세금 자료 · 2026년 12월 17일 확인</p>
<h2><a href="/nv-sales-tax">네바다 판매세 계산기 (POS 전용)</a></h2>
<p>POS의 일별 현금·카드 매출을 붙여넣고 은행 입금과 대조하면, 네바다 Sales and Use Tax 신고서에 넣을 금액과 QuickBooks 분개가 나옵니다. 17개 카운티 세율이 들어 있습니다.</p>
<p class="meta">기준: 네바다 세무국 Components of Sales Tax · 2026년 12월 20일 확인</p>
<h2><a href="/csv-to-qbo">은행 CSV → QuickBooks Desktop 변환기</a></h2>
<p>은행 CSV·QFX 파일을 QuickBooks Desktop에서 가져올 수 있는 .qbo(Web Connect)나 .iif 파일로 바꿉니다. 주요 은행 8곳의 형식을 자동으로 인식하고, 가져오기 전에 명세서 잔액과 맞는지 보여 줍니다.</p>
<p class="meta">계산기 결과는 추정치이며 세무 자문이 아닙니다. 기준 자료와 갱신 방식은 <a href="/editorial-policy.html">편집·검증 정책</a>에 있습니다.</p>
''',
 en='''
<p>All free, no sign-up. The numbers and files you enter are processed in your browser and never sent to a server.</p>
<h2><a href="/paycheck">Paycheck calculator</a></h2>
<p>For employees: enter pay and W-4 details to see take-home pay after federal income tax, Social Security, Medicare and state withholding. Also handles net-to-gross, bonuses, restaurant tips and final paychecks.</p>
<p>By state: <a href="/paycheck/nv">NV</a> · <a href="/paycheck/ca">CA</a> · <a href="/paycheck/tx">TX</a> · <a href="/paycheck/wa">WA</a> · <a href="/paycheck/ga">GA</a></p>
<p class="meta">Based on IRS Publication 15-T (2026 and 2027) and each state's withholding tables · checked December 17, 2026</p>
<h2><a href="/payroll-cost">Employer payroll cost calculator</a></h2>
<p>For owners: enter an hourly wage or salary to see what one employee really costs, including employer payroll taxes, state unemployment, state employer taxes and overtime, per paycheck, month, quarter and year. Also works backward from a budget and compares W-2 with 1099.</p>
<p>State payroll guides: <a href="/payroll/nv">NV</a> · <a href="/payroll/ca">CA</a> · <a href="/payroll/tx">TX</a> · <a href="/payroll/wa">WA</a> · <a href="/payroll/ga">GA</a></p>
<p class="meta">Based on SSA and IRS payroll tax rules and state unemployment and employer tax sources · checked December 17, 2026</p>
<h2><a href="/nv-sales-tax">Nevada sales tax calculator (POS)</a></h2>
<p>Paste daily cash and card sales from your POS, match them to bank deposits, and get the amounts for the Nevada Sales and Use Tax return plus the QuickBooks journal entry. All 17 county rates are built in.</p>
<p class="meta">Based on the Nevada Department of Taxation's Components of Sales Tax sheet · checked December 20, 2026</p>
<h2><a href="/csv-to-qbo">Bank CSV to QuickBooks Desktop converter</a></h2>
<p>Turns bank CSV or QFX files into .qbo (Web Connect) or .iif files that QuickBooks Desktop can import. Recognizes the layouts of 8 major banks and checks the statement balance before you import.</p>
<p class="meta">Calculator results are estimates, not tax advice. See our <a href="/editorial-policy.html">editorial policy</a> for sources and updates.</p>
'''),
}


def page(slug):
    d = PAGES[slug]
    shell = open(os.path.join(R, 'terms.html'), encoding='utf-8').read()
    head = shell[:shell.index('<main>')]
    tail = shell[shell.index('</main>'):]
    title = '%s · %s · BIZLEX' % d['title']
    url = 'https://taxnpaypro.com/%s.html' % slug
    head = re.sub(r'<title>.*?</title>', '<title>%s</title>' % html.escape(title), head)
    head = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % html.escape(d['desc']), head)
    head = head.replace('https://taxnpaypro.com/terms.html', url)
    head = re.sub(r'content="이용약관·면책[^"]*"', 'content="%s"' % html.escape(title), head)
    if slug == 'tools':
        head = head.replace('</head>', '<meta property="og:image" content="https://taxnpaypro.com/img/og/tools.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n</head>', 1)
    body = ('<main>\n<section id="ko">\n<h1>%s</h1>\n%s</section>\n<section id="en" lang="en" class="sep">\n'
            '<h2 style="font-weight:800;font-size:clamp(26px,4vw,34px);border:0;margin:0 0 6px;padding:0">%s</h2>\n%s</section>\n'
            % (d['title'][0], d['ko'], d['title'][1], d['en']))
    open(os.path.join(R, slug + '.html'), 'w', encoding='utf-8').write(head + body + tail)


if __name__ == '__main__':
    for s in PAGES:
        page(s)
