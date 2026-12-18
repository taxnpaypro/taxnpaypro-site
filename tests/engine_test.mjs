// Engine tests: official examples, edge cases, and 60 random cases vs the independent Python version.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
await import('../js/paytax.js');
const P = globalThis.PayTax;
const results = [];
const t = (name, ok, info = '') => results.push({ name, ok: !!ok, info });
const pc = c => P.paycheck({ year: c.year, periods: c.n, grossPer: c.gross, pre401kPer: c.gross * (c.k401 || 0) / 100, pre125Per: c.h125 || 0,
  fed: { status: c.fst, step2: c.step2, step3: c.s3 || 0, step4a: c.s4a || 0, step4b: c.s4b || 0, step4c: c.s4c || 0 }, state: c.st,
  ca: { status: c.cast, allow: c.caal, est: c.caes }, ga: { status: c.gast === 'mfj2' ? 'mfs' : c.gast, deps: c.gadp } });
const base = { year: 2026, n: 26, gross: 2000, fst: 'single', st: 'NV', cast: 'single', caal: 1, caes: 0, gast: 'single', gadp: 0 };
// official examples
let r = pc({ ...base, gross: 1600, st: 'CA', cast: 'married', caal: 2, caes: 1 }); t('CA 2026 EDD Example B = $2.38', r.sit === 2.38, r.sit);
r = pc({ ...base, year: 2027, gross: 1600, st: 'CA', cast: 'married', caal: 2, caes: 1 }); t('CA 2027 EDD Example B ≈ $1.33 (±5¢, annualized)', Math.abs(r.sit - 1.33) <= .05, r.sit);
r = pc({ ...base, n: 24, st: 'GA', gast: 'mfj1', gadp: 1 }); t('GA guide Example 1 = $27.03', r.sit === 27.03, r.sit);
r = pc({ ...base, gross: 935, st: 'GA', gast: 'hoh', gadp: 2 }); t('GA guide Example 2 = $0.00', r.sit === 0, r.sit);
// edge cases
r = pc({ ...base, gross: 0 }); t('zero pay → all zero', r.net === 0 && r.taxes === 0, JSON.stringify(r));
r = pc({ ...base, gross: 300 }); t('low pay single → no federal tax', r.fit === 0, r.fit);
r = pc({ ...base, gross: 20000, n: 26 }); t('SS stops at 2026 wage base', Math.abs(r.ss * 26 - 184500 * .062) < .5, r.ss * 26);
r = pc({ ...base, year: 2027, gross: 20000, n: 26 }); t('SS stops at 2027 wage base', Math.abs(r.ss * 26 - 192300 * .062) < .5, r.ss * 26);
r = pc({ ...base, gross: 10000, n: 26 }); t('Additional Medicare 0.9% over $200k', Math.abs(r.med * 26 - (260000 * .0145 + 60000 * .009)) < .5 && r.addlMed, r.med);
r = pc({ ...base, gross: 7000, n: 26 }); t('No Additional Medicare at $182k', !r.addlMed && Math.abs(r.med - 7000 * .0145) < .01, r.med);
r = pc({ ...base, k401: 100 }); t('401(k) 100% → no income tax, FICA still due', r.fit === 0 && r.ss > 0, JSON.stringify(r));
r = pc({ ...base, h125: 5000 }); t('Section 125 larger than pay is capped', r.net === 0 && r.ss === 0, JSON.stringify(r));
r = pc({ ...base, s3: 100000 }); t('Step 3 credit cannot make tax negative', r.fit === 0, r.fit);
r = pc({ ...base, s4c: 50 }); const r0 = pc(base); t('Step 4(c) adds exactly per paycheck', Math.abs(r.fit - r0.fit - 50) < .011, r.fit - r0.fit);
r = pc({ ...base, s4a: 26000 }); t('Step 4(a) raises withholding', r.fit > r0.fit, r.fit);
r = pc({ ...base, s4b: 26000 }); t('Step 4(b) lowers withholding', r.fit < r0.fit, r.fit);
r = pc({ ...base, step2: true }); t('Step 2 box raises withholding', r.fit > r0.fit, r.fit);
r = pc({ ...base, st: 'CA', gross: 18896 / 26 }); t('CA at low-income limit → no CA tax', r.sit === 0, r.sit);
r = pc({ ...base, st: 'CA', gross: 18900 / 26, caal: 0 }); t('CA just over limit → $168.40/yr (cliff by EDD design)', r.sit > 0 && Math.abs(r.sit - 168.40/26) < .01, r.sit); // EDD: (18,900-5,706) -> 121.87+2.2%x2,115 = 168.40 a year
r = pc({ ...base, st: 'CA', cast: 'married', caal: 1, gross: 30000 / 26 }); const rs = pc({ ...base, st: 'CA', cast: 'married', caal: 1, gross: 30000 / 26 });
t('CA married 0-1 allowances uses low std deduction', (() => { const ti = 30000 - 5706; return Math.abs(r.sit * 26 - (243.74 + (ti - 22158) * .022 - 168.30)) < .5 })(), r.sit);
r = pc({ ...base, st: 'CA', gross: 5000 }); t('CA SDI 1.3% no cap (2026)', Math.abs(r.sdi - 65) < .01, r.sdi);
r = pc({ ...base, year: 2027, st: 'CA', gross: 5000 }); t('CA SDI 1.4% (2027)', Math.abs(r.sdi - 70) < .01, r.sdi);
r = pc({ ...base, st: 'CA', caal: 30, gross: 3000 }); t('CA many allowances → zero, not negative', r.sit === 0, r.sit);
r = pc({ ...base, st: 'GA', gast: 'mfj2' }); const g1 = pc({ ...base, st: 'GA', gast: 'single' }); t('GA married both working = $15,000 column', r.sit === g1.sit, r.sit + ' ' + g1.sit);
r = pc({ ...base, st: 'GA', gast: 'mfj1' }); t('GA MFJ one working lower than single', r.sit < g1.sit, r.sit);
r = pc({ ...base, st: 'GA', gadp: 20 }); t('GA many dependents → zero', r.sit === 0, r.sit);
r = pc({ ...base, year: 2027, st: 'GA' }); t('GA 2027 flagged as not official', r.gaOfficial === false && r.sit === g1.sit, r.gaOfficial);
r = pc({ ...base, st: 'WA', gross: 20000 }); t('WA Paid Leave capped at SS base', Math.abs(r.pfml * 26 - 184500 * .0113 * .7143) < .5, r.pfml);
r = pc({ ...base, st: 'WA', gross: 20000 }); t('WA Cares not capped', Math.abs(r.cares - 116) < .01, r.cares);
r = pc({ ...base, year: 2027, st: 'WA' }); t('WA 2027 Paid Leave 1.2% × 70.7%', Math.abs(r.pfml - 2000 * .012 * .707) < .011, r.pfml);
for (const s of ['NV', 'TX']) { r = pc({ ...base, st: s }); t(`${s} no state deductions`, r.sit === 0 && r.sdi === 0 && r.pfml === 0 && r.cares === 0, s) }
for (const n of [52, 26, 24, 12]) { r = pc({ ...base, n, gross: 52000 / n }); t(`annual federal tax same for ${n} pay periods (±$1)`, Math.abs(r.fit * n - r0.fit * 26) <= 1, r.fit * n) }
// random cases vs independent Python implementation
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = a => a[Math.floor(rnd() * a.length)];
const cases = [];
for (let i = 0; i < 60; i++) {
  const n = pick([52, 26, 24, 12]);
  cases.push({ year: pick([2026, 2027]), n, gross: Math.round((rnd() ** 2 * 400000 + 8000) / n * 100) / 100, fst: pick(['single', 'mfj', 'hoh']), step2: rnd() < .25,
    s3: rnd() < .3 ? pick([2200, 4400, 500]) : 0, s4a: rnd() < .15 ? 5000 : 0, s4b: rnd() < .15 ? 8000 : 0, s4c: rnd() < .1 ? 25 : 0,
    k401: rnd() < .3 ? pick([3, 5, 10]) : 0, h125: rnd() < .3 ? pick([50, 120]) : 0, st: pick(['NV', 'CA', 'TX', 'WA', 'GA']),
    cast: pick(['single', 'married', 'hoh']), caal: pick([0, 1, 2, 3]), caes: pick([0, 0, 1]), gast: pick(['single', 'mfj1', 'mfj2', 'mfs', 'hoh']), gadp: pick([0, 0, 1, 2]) });
}
writeFileSync('./tests/cases.json', JSON.stringify(cases));
const ref = JSON.parse(execFileSync('python3', ['-I', './tests/ref_calc.py', './tests/cases.json']).toString());
cases.forEach((c, i) => { const a = pc(c), b = ref[i]; const keys = ['fit', 'ss', 'med', 'sit', 'sdi', 'pfml', 'cares', 'net'];
  const bad = keys.filter(k => Math.abs(a[k] - b[k]) > 0.011);
  t(`random #${i + 1} ${c.st} ${c.year} ${c.fst}${c.step2 ? '+2' : ''} n=${c.n} $${c.gross}`, !bad.length, bad.map(k => `${k} js=${a[k]} py=${b[k]}`).join('; ')) });

// bonus (flat / aggregate), gross-up, tips
const B = (st, amount, method = 'flat', extra = {}) => P.bonus({ year: 2026, periods: 26, fed: { status: 'single' }, state: st, ca: { status: 'single', allow: 1, est: 0 }, ga: { status: 'single', deps: 0 }, amount, method, regPer: 2000, ...extra });
t('bonus GA $10,000 flat → $6,536 (22% + 4.99% + FICA)', B('GA', 10000).net === 6536, B('GA', 10000).net);
t('bonus CA $10,000 flat → $5,882 (22% + 10.23% + SDI 1.3% + FICA)', B('CA', 10000).net === 5882, B('CA', 10000).net);
t('bonus NV $10,000 flat → $7,035', B('NV', 10000).net === 7035, B('NV', 10000).net);
t('bonus TX same as NV', B('TX', 10000).net === 7035);
t('bonus WA adds Paid Leave and WA Cares', Math.abs(B('WA', 10000).net - (7035 - 10000 * .0113 * .7143 - 58)) < .02, B('WA', 10000).net);
t('bonus CA 2027 uses SDI 1.4%', B('CA', 10000, 'flat', { year: 2027 }).sdi === 140);
t('bonus $1.5M: federal 22% on first $1M + 37% on the rest', B('NV', 1500000).fit === 405000, B('NV', 1500000).fit);
t('bonus $1.5M: Additional Medicare 0.9% on yearly pay over $200k (regular $52k counted)', Math.abs(B('NV', 1500000).med - (1500000 * .0145 + (52000 + 1500000 - 200000) * .009)) < .01);
{ const a = B('CA', 5000, 'aggregate'); const p0 = { year: 2026, periods: 26, fed: { status: 'single' }, state: 'CA', ca: { status: 'single', allow: 1, est: 0 } };
  const d = P.paycheck({ ...p0, grossPer: 7000 }), b0 = P.paycheck({ ...p0, grossPer: 2000 });
  t('aggregate bonus = tax on (regular + bonus) − tax on regular', Math.abs(a.fit - (d.fit - b0.fit)) < .011 && Math.abs(a.sit - (d.sit - b0.sit)) < .011, `${a.fit} ${d.fit - b0.fit}`) }
for (const st of ['NV', 'CA', 'WA', 'GA']) for (const target of [500, 3000, 25000]) {
  const bp = { year: 2026, periods: 26, fed: { status: 'single' }, state: st, ca: { status: 'single', allow: 1, est: 0 }, ga: { status: 'single', deps: 0 }, method: 'flat', regPer: 2000 };
  const g = P.bonusGrossUp(bp, target);
  t(`bonus gross-up ${st} net $${target}: smallest gross that reaches it`, P.bonus({ ...bp, amount: g }).net >= target && P.bonus({ ...bp, amount: g - 0.01 }).net < target, g) }
for (let i = 0; i < 20; i++) { const c = cases[i], target = Math.round(rnd() * 6000 + 300);
  const p0 = { year: c.year, periods: c.n, pre125Per: 0, fed: { status: c.fst, step2: c.step2, step3: c.s3 || 0, step4a: c.s4a || 0, step4b: c.s4b || 0, step4c: c.s4c || 0 }, state: c.st, ca: { status: c.cast, allow: c.caal, est: c.caes }, ga: { status: c.gast === 'mfj2' ? 'mfs' : c.gast, deps: c.gadp } };
  const g = P.grossUp(p0, target);
  t(`net→gross #${i + 1} ${c.st} target $${target}`, P.paycheck({ ...p0, grossPer: g }).net >= target && P.paycheck({ ...p0, grossPer: g - 0.01 }).net < target, g) }
{ const p0 = { year: 2026, periods: 26, fed: { status: 'single' }, state: 'NV' };
  const a = P.paycheck({ ...p0, grossPer: 500, tipsPer: 600 }), b = P.paycheck({ ...p0, grossPer: 1100 });
  t('tips are taxed like wages (federal, SS, Medicare)', a.fit === b.fit && a.ss === b.ss && a.med === b.med, `${a.fit}/${b.fit}`);
  t('tips are not in the check; take-home adds them back', a.net === Math.round((500 - a.taxes) * 100) / 100 && a.takeHome === Math.round((a.net + 600) * 100) / 100, `${a.net} ${a.takeHome}`);
  const w = P.paycheck({ ...p0, state: 'WA', grossPer: 500, tipsPer: 600 });
  t('WA Paid Leave and WA Cares exclude tips', Math.abs(w.pfml - 500 * .0113 * .7143) < .011 && Math.abs(w.cares - 500 * .0058) < .011, `${w.pfml} ${w.cares}`);
  const c = P.paycheck({ ...p0, state: 'CA', ca: { status: 'single', allow: 1, est: 0 }, grossPer: 500, tipsPer: 600 });
  t('CA SDI applies to reported tips', Math.abs(c.sdi - 1100 * .013) < .011, c.sdi);
  const big = P.paycheck({ ...p0, grossPer: 50, tipsPer: 3000 });
  t('tips larger than wages → negative check is shown, not hidden', big.net < 0, big.net) }
writeFileSync('./tests/engine_results.json', JSON.stringify(results, null, 1));
const fails = results.filter(x => !x.ok);
console.log(`engine: ${results.length} tests, ${fails.length} failed`); for (const f of fails) console.log(' FAIL', f.name, f.info);
{ const bp = { year: 2026, periods: 26, fed: { status: 'single' }, state: 'NV', method: 'flat' };
  const hi = P.bonus({ ...bp, regPer: 7500, amount: 10000 });           // regular $195,000 a year
  const r2 = v => Math.round(v * 100) / 100;
  const ok = hi.ss === r2((184500 - 195000 > 0 ? 0 : 0) * .062) && hi.med === r2(10000 * .0145 + 5000 * .009);
  console.log(ok ? 'extra: bonus respects SS wage base and $200k Medicare line — ok' : 'extra: FAIL bonus caps ' + JSON.stringify(hi)); if (!ok) process.exitCode = 1 }
{ const bp = { year: 2026, periods: 26, fed: { status: 'single' }, method: 'flat', regPer: 2000, amount: 1000 };
  const ca = P.bonus({ ...bp, state: 'CA', kind: 'other' }), cab = P.bonus({ ...bp, state: 'CA' }), ga = P.bonus({ ...bp, state: 'GA', kind: 'other' });
  const ok = ca.sit === 66 && cab.sit === 102.3 && ga.sit === 49.9 && ca.fit === 220;
  console.log(ok ? 'extra: vacation payout CA 6.6% / bonus 10.23% / GA 4.99% — ok' : 'extra: FAIL supplemental kinds ' + JSON.stringify({ ca, cab, ga })); if (!ok) process.exitCode = 1 }
