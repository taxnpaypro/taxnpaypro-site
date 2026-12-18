#!/usr/bin/env python3
"""Build /payroll/<state>.html guides (KO + EN) from the shell of terms.html.
Rates match js/paytax.js and payroll-cost.html; update all three together each January.
Run: python3 tools/make_state_pages.py   (then python3 tools/build.py)"""
import os, re, html

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECKED = ('2026년 12월 17일', 'December 17, 2026')

S = {
 'nv': dict(name='Nevada', ko='네바다',
  emp_ko=['주 소득세 없음. 직원 급여에서 떼는 주 세금도 없습니다.', '연방 소득세, Social Security 6.2%, Medicare 1.45%만 원천징수합니다.'],
  emp_en=['No state income tax and no state payroll deduction from employees.', 'Only federal income tax, Social Security 6.2% and Medicare 1.45% are withheld.'],
  er_ko=['주 실업보험(SUI): 신규 고용주 2.95%, 2026년 과세 상한 직원 1명당 $43,700 (2027년 $45,400).', 'CEP(경력개발 부과금) 0.05%, SUI와 같은 과세 상한.',
         'MBT(Modified Business Tax): 회사 분기 급여에서 고용주 부담 건강보험을 뺀 금액 중 $50,000을 넘는 부분에 1.17%.', '초과근무: 시급 $18 미만 직원은 하루 8시간 초과분 1.5배 (4일×10시간 합의서가 있으면 10시간), 모든 직원은 주 40시간 초과분 1.5배.'],
  er_en=['State unemployment (SUI): 2.95% for new employers on the first $43,700 per employee in 2026 ($45,400 in 2027).', 'Career Enhancement Program (CEP) 0.05% on the same wage base.',
         'Modified Business Tax (MBT): 1.17% of quarterly company wages above $50,000, after subtracting employer-paid health benefits.', 'Overtime: employees paid under $18 an hour get 1.5x after 8 hours in a day (10 hours with a signed 4×10 agreement); everyone gets 1.5x after 40 hours in a week.'],
  src=[('NV DETR', 'https://detr.nv.gov/Page/UI_Information_for_Employers'), ('NV Department of Taxation (MBT)', 'https://tax.nv.gov/tax-types/modified-business-tax'), ('NV Labor Commissioner', 'https://labor.nv.gov/')]),
 'ca': dict(name='California', ko='캘리포니아',
  emp_ko=['주 소득세: EDD Method B로 DE 4(신고 상태·공제 수)에 따라 원천징수. 2026년 표준공제 연 $5,706 / $11,412, 2027년 $5,900 / $11,800.', 'SDI(장애·유급가족휴가 보험): 2026년 1.3%, 2027년 1.4%, 급여 상한 없음. 직원이 냅니다.'],
  emp_en=['State income tax: EDD Method B, based on the DE 4 status and allowances. Standard deduction $5,706 / $11,412 a year in 2026 and $5,900 / $11,800 in 2027.', 'SDI (disability and paid family leave): 1.3% in 2026 and 1.4% in 2027, on all wages, paid by the employee.'],
  er_ko=['주 실업보험(UI): 신규 고용주 3.4% (2~3년간), 과세 상한 $7,000.', 'ETT(직업훈련세) 0.1%, 과세 상한 $7,000.', '2026년 FUTA 감면 축소 1.5%로 실제 FUTA 2.1%.', '초과근무: 하루 8시간 초과 1.5배, 12시간 초과 2배, 7일 연속 근무일 규칙, 주 40시간 초과 1.5배.'],
  er_en=['Unemployment insurance (UI): 3.4% for new employers for 2 to 3 years, on the first $7,000.', 'Employment Training Tax (ETT) 0.1% on the first $7,000.', 'The 2026 FUTA credit reduction of 1.5% makes the effective FUTA rate 2.1%.', 'Overtime: 1.5x after 8 hours a day, 2x after 12, special seventh-day rules, and 1.5x after 40 hours a week.'],
  src=[('CA EDD rates and withholding', 'https://edd.ca.gov/en/Payroll_taxes/Rates_and_withholding')]),
 'tx': dict(name='Texas', ko='텍사스',
  emp_ko=['주 소득세 없음. 직원 급여에서 떼는 주 세금도 없습니다.', '연방 소득세, Social Security 6.2%, Medicare 1.45%만 원천징수합니다.'],
  emp_en=['No state income tax and no state payroll deduction from employees.', 'Only federal income tax, Social Security 6.2% and Medicare 1.45% are withheld.'],
  er_ko=['주 실업보험(SUI): 2026년 신규 고용주는 모든 업종 2.70%, 과세 상한 $9,000.', '초과근무: 하루 기준 없이 주 40시간 초과분 1.5배 (연방 기준).'],
  er_en=['State unemployment (SUI): 2.70% for every new employer in 2026, on the first $9,000.', 'Overtime: no daily rule; 1.5x after 40 hours a week (federal rule).'],
  src=[('Texas Workforce Commission', 'https://www.twc.texas.gov/programs/unemployment-tax/tax-rates')]),
 'wa': dict(name='Washington', ko='워싱턴',
  emp_ko=['주 소득세 없음.', '유급휴가 보험(Paid Leave): 2026년 1.13% 중 직원 최대 71.43%, 2027년 1.2% 중 직원 최대 70.7%, Social Security 상한($184,500 / $192,300)까지.', 'WA Cares(장기요양): 0.58%, 상한 없음. 면제 승인을 받은 직원은 제외.'],
  emp_en=['No state income tax.', 'Paid Family & Medical Leave: of the 1.13% premium in 2026 the employee pays up to 71.43%; of 1.2% in 2027, up to 70.7%; up to the Social Security wage base ($184,500 / $192,300).', 'WA Cares (long-term care): 0.58% with no limit; employees with an approved exemption do not pay.'],
  er_ko=['주 실업보험(SUI): 과세 상한 직원 1명당 $78,200 (2026). 신규 요율은 업종 평균으로 정해져 회사마다 다릅니다.', '유급휴가 보험 회사 부담분은 직원 50명 이상일 때만 의무입니다.', '산재보험(L&I)은 근무시간당 요율입니다.'],
  er_en=['State unemployment (SUI): wage base $78,200 per employee (2026). New-employer rates follow the industry average and vary.', 'The employer share of the Paid Leave premium is required only with 50 or more employees.', "Workers' comp (L&I) is charged per hour worked."],
  src=[('WA ESD', 'https://esd.wa.gov/employer-requirements/unemployment-taxes/how-we-determine-tax-rates'), ('WA Paid Leave', 'https://paidleave.wa.gov/updates'), ('WA Cares Fund', 'https://wacaresfund.wa.gov/')]),
 'ga': dict(name='Georgia', ko='조지아',
  emp_ko=['주 소득세: 2026년 단일세율 4.99% (5.19%에서 인하, 회사는 2026년 5월 11일부터 새 세율 적용 가능).', '표준공제: 부부 합산·한 명 근무 $30,000, 그 외 $15,000 (맞벌이 부부 포함), 부양가족 1명당 $5,000. 직원은 G-4를 제출합니다.', '2027년 원천징수 안내는 아직 나오지 않았습니다 (2026년 12월 17일 기준).'],
  emp_en=['State income tax: flat 4.99% for 2026 (down from 5.19%; employers could start the new rate on May 11, 2026).', 'Standard deduction $30,000 for married filing jointly with one spouse working and $15,000 for other statuses, including married couples who both work; $5,000 per dependent. Employees file Form G-4.', 'The 2027 withholding guide has not been published yet (as of December 17, 2026).'],
  er_ko=['주 실업보험(SUI): 신규 고용주 2.70% (행정 부과금 0.06% 포함), 과세 상한 $9,500.', '초과근무: 주 40시간 초과분 1.5배 (연방 기준).'],
  er_en=['State unemployment (SUI): 2.70% for new employers (includes the 0.06% administrative assessment), on the first $9,500.', 'Overtime: 1.5x after 40 hours a week (federal rule).'],
  src=[("GA DOR Employer's Tax Guide", 'https://dor.georgia.gov/documents/employers-tax-guide'), ('GA DOL', 'https://dol.georgia.gov/')]),
}
FED_KO = ['연방 소득세: IRS Publication 15-T와 직원의 W-4로 원천징수.', 'Social Security 6.2% (2026년 연 $184,500, 2027년 $192,300까지), Medicare 1.45% + 연 $200,000 초과분 0.9% — 회사도 같은 금액(0.9% 제외)을 냅니다.', 'FUTA 0.6% (직원 1명당 첫 $7,000), 회사만 냅니다.']
FED_EN = ['Federal income tax: withheld with IRS Publication 15-T and the employee\'s Form W-4.', 'Social Security 6.2% up to $184,500 in 2026 ($192,300 in 2027) and Medicare 1.45% plus 0.9% over $200,000; the employer matches both (not the 0.9%).', 'FUTA 0.6% on the first $7,000 per employee, paid by the employer only.']

def ul(items): return '<ul>' + ''.join('<li>%s</li>' % html.escape(x) for x in items) + '</ul>'

def page(code):
    d = S[code]; up = code.upper()
    shell = open(os.path.join(R, 'terms.html'), encoding='utf-8').read()
    head = shell[:shell.index('<main>')]
    tail = shell[shell.index('</main>'):]
    title = '%s 급여세 안내 2026–2027 · %s Payroll Taxes 2026–2027 · BIZLEX' % (d['ko'], d['name'])
    url = 'https://taxnpaypro.com/payroll/%s' % code
    head = re.sub(r'<title>.*?</title>', '<title>%s</title>' % html.escape(title), head)
    head = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="%s">' % html.escape(
        '%s payroll taxes for 2026 and 2027: what is withheld from employees and what the employer pays, with free paycheck and employer cost calculators. %s 급여세 안내.' % (d['name'], d['ko'])), head)
    head = head.replace('https://taxnpaypro.com/terms.html', url)
    head = re.sub(r'content="이용약관·면책[^"]*"', 'content="%s"' % html.escape(title), head)
    head = head.replace('.sep{', '.cta{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 6px}.cta a{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:8px;background:#14202E;color:#fff;text-decoration:none;font-weight:700}.cta a+a{background:#fff;color:#14202E;border:1.5px solid #14202E}\n.sep{')
    others_ko = ' · '.join('<a href="/payroll/%s">%s</a>' % (k, S[k]['ko']) for k in S if k != code)
    others_en = ' · '.join('<a href="/payroll/%s">%s</a>' % (k, S[k]['name']) for k in S if k != code)
    src = ' · '.join('<a href="%s">%s</a>' % (u, html.escape(t)) for t, u in d['src'] + [('IRS Pub. 15-T', 'https://www.irs.gov/publications/p15t'), ('SSA', 'https://www.ssa.gov/oact/cola/cbb.html')])
    body = f'''<main>
<section id="ko">
<h1>{d['ko']}({up}) 급여세 안내 2026–2027</h1>
<p class="meta">직원 급여에서 떼는 세금과 회사가 내는 세금 · {CHECKED[0]} 확인</p>
<div class="cta"><a href="/paycheck?st={up}&amp;lang=ko">{up} 실수령액 계산</a><a href="/payroll-cost?st={up}&amp;lang=ko">{up} 인건비 계산</a></div>
<h2>직원 급여에서 떼는 것</h2>{ul(d['emp_ko'])}
<h2>회사가 내는 것</h2>{ul(d['er_ko'])}
<h2>연방 (모든 주 공통)</h2>{ul(FED_KO)}
<p class="meta">일반 정보이며 세무 자문이 아닙니다. 회사별 실업보험 요율은 주 정부 고지서를 확인하세요. 출처: {src}</p>
<p>다른 주: {others_ko}</p>
</section>
<section id="en" lang="en" class="sep">
<h2 style="font-weight:800;font-size:clamp(26px,4vw,34px);border:0;margin:0 0 6px;padding:0">{d['name']} ({up}) Payroll Taxes 2026–2027</h2>
<p class="meta">What comes out of the paycheck and what the employer pays · checked {CHECKED[1]}</p>
<div class="cta"><a href="/paycheck?st={up}&amp;lang=en">{up} paycheck calculator</a><a href="/payroll-cost?st={up}&amp;lang=en">{up} employer cost calculator</a></div>
<h2>Withheld from the employee</h2>{ul(d['emp_en'])}
<h2>Paid by the employer</h2>{ul(d['er_en'])}
<h2>Federal (every state)</h2>{ul(FED_EN)}
<p class="meta">General information, not tax advice. Use the unemployment rate on your own state rate notice. Sources: {src}</p>
<p>Other states: {others_en}</p>
</section>
'''
    os.makedirs(os.path.join(R, 'payroll'), exist_ok=True)
    open(os.path.join(R, 'payroll', code + '.html'), 'w', encoding='utf-8').write(head + body + tail)

if __name__ == '__main__':
    for c in S: page(c)
    print('built', len(S), 'state pages')
