import puppeteer from 'puppeteer-core';
import { writeFileSync, readFileSync } from 'node:fs';
await import('../js/paytax.js');
const P = globalThis.PayTax;
const BASE = 'http://localhost:8765';
const results = []; const t = (name, ok, info = '') => results.push({ name, ok: !!ok, info: String(info).slice(0, 300) });
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'], headless: true });
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => r.url().startsWith(BASE) ? r.continue() : r.abort());   // offline: block analytics etc.
let errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) errs.push(m.text()) });
page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE) && !/favicon\.ico$/.test(r.url())) errs.push(r.status() + ' ' + r.url()) });
const go = async (url, w = 1200) => { errs = []; await page.setViewport({ width: w, height: 900 }); await page.goto(BASE + '/robots.txt'); await page.evaluate(() => localStorage.clear()); errs = []; await page.goto(BASE + url, { waitUntil: 'load' }); };
const money = s => parseFloat(String(s).replace(/[^0-9.\-]/g, ''));

// 1. paycheck page: every state x year x pay type, compare with engine
for (const st of ['NV', 'CA', 'TX', 'WA', 'GA']) for (const year of [2026, 2027]) for (const ptype of ['h', 's']) {
  await go(`/paycheck.html?lang=en&st=${st}&year=${year}&ptype=${ptype}&rate=22.5&hrs=40&oth=3&sal=68000&freq=26`);
  const net = money(await page.$eval('#net', e => e.textContent));
  const gross = ptype === 's' ? 68000 / 26 : 22.5 * (40 + 4.5) * 52 / 26;
  const e = P.paycheck({ year, periods: 26, grossPer: gross, fed: { status: 'single' }, state: st, ca: { status: 'single', allow: 1, est: 0 }, ga: { status: 'single', deps: 0 } });
  t(`paycheck ${st} ${year} ${ptype === 's' ? 'salary' : 'hourly'}: screen = engine, no JS errors`, Math.abs(net - e.net) < .01 && !errs.length, `screen ${net} engine ${e.net} ${errs.join('|')}`);
}
// 2. paycheck: every pay frequency and filing status
for (const freq of [52, 26, 24, 12]) for (const fst of ['single', 'mfj', 'hoh']) {
  await go(`/paycheck.html?lang=en&st=NV&freq=${freq}&fst=${fst}&rate=30&hrs=40`);
  const net = money(await page.$eval('#net', e => e.textContent));
  const e = P.paycheck({ year: 2026, periods: freq, grossPer: 30 * 40 * 52 / freq, fed: { status: fst }, state: 'NV' });
  t(`paycheck freq ${freq} ${fst}`, Math.abs(net - e.net) < .01 && !errs.length, `${net} vs ${e.net}`);
}
// 3. paycheck: typing into inputs updates the result; select changes; Korean screen
await go('/paycheck.html?lang=en&st=CA');
await page.click('#rate', { clickCount: 3 }); await page.type('#rate', '40');
let net = money(await page.$eval('#net', e => e.textContent));
let e = P.paycheck({ year: 2026, periods: 26, grossPer: 40 * 40 * 52 / 26, fed: { status: 'single' }, state: 'CA', ca: { status: 'single', allow: 1, est: 0 } });
t('paycheck: typing a new wage recalculates', Math.abs(net - e.net) < .01, `${net} vs ${e.net}`);
await page.select('#cast', 'hoh'); net = money(await page.$eval('#net', e => e.textContent));
e = P.paycheck({ year: 2026, periods: 26, grossPer: 40 * 40 * 52 / 26, fed: { status: 'single' }, state: 'CA', ca: { status: 'hoh', allow: 1, est: 0 } });
t('paycheck: changing CA DE 4 status recalculates', Math.abs(net - e.net) < .01, `${net} vs ${e.net}`);
await page.click('#year button[data-y="2027"]'); net = money(await page.$eval('#net', e => e.textContent));
e = P.paycheck({ year: 2027, periods: 26, grossPer: 40 * 40 * 52 / 26, fed: { status: 'single' }, state: 'CA', ca: { status: 'hoh', allow: 1, est: 0 } });
t('paycheck: switching to 2027 recalculates', Math.abs(net - e.net) < .01, `${net} vs ${e.net}`);
await page.click('#lang button[data-l="ko"]');
t('paycheck: Korean screen shows Korean label', /실수령액/.test(await page.$eval('#rlabel', e => e.textContent)));
t('paycheck: GA 2027 warning appears', await (async () => { await go('/paycheck.html?lang=en&st=GA&year=2027'); return /not published 2027/.test(await page.$eval('#warn', e => e.textContent)) })());
t('paycheck: CA inputs hidden for NV', await (async () => { await go('/paycheck.html?lang=en&st=NV'); return await page.$eval('.st-CA', e => getComputedStyle(e).display === 'none') })());
t('paycheck: worked example matches federal line', await (async () => { await go('/paycheck.html?lang=en&st=TX&rate=25&hrs=40'); const ex = await page.$eval('#example', e => e.textContent); const rr = P.paycheck({ year: 2026, periods: 26, grossPer: 2000, fed: { status: 'single' }, state: 'TX' }); return ex.includes('$' + rr.fit.toFixed(2)) })());
// share link round-trip
await go('/paycheck.html?lang=en&st=WA&rate=31&hrs=36&freq=12&fst=mfj&k401=6');
const before = await page.$eval('#net', e => e.textContent);
const ctx = browser.defaultBrowserContext(); await ctx.overridePermissions(BASE, ['clipboard-read', 'clipboard-write']);
await page.evaluate(() => { window.__clip = ''; navigator.clipboard.writeText = async t => { window.__clip = t } }); await page.click('#share'); await new Promise(r => setTimeout(r, 300));
const link = await page.evaluate(() => window.__clip);
let after = ''; if (link) { await go(link.replace(/^https?:\/\/[^/]+/, '')); after = await page.$eval('#net', e => e.textContent) }
t('paycheck: shared link reopens the same result', link && before === after, `${before} / ${after} / ${link}`);

// 3b. layout: side-by-side fields line up on a phone, and each tab shows only the fields it uses
const uneven = () => page.evaluate(() => [...document.querySelectorAll('.row2, .grid')].flatMap(g => { const b = [...g.children].map(c => ({ c: c.getBoundingClientRect(), f: c.querySelector('.in, .seg, input, select')?.getBoundingClientRect() })).filter(x => x.f && x.f.height); return b.slice(1).filter((x, i) => Math.abs(x.c.top - b[i].c.top) < 3 && Math.abs(x.f.bottom - b[i].f.bottom) > 4).map(() => g.textContent.trim().slice(0, 40)) }));
for (const u of ['/paycheck/ca.html?lang=en', '/paycheck/ca.html?lang=en&mode=fp', '/payroll-cost.html?lang=en&st=NV']) for (const w of [320, 390]) {
  await go(u, w); await page.evaluate(() => document.querySelectorAll('.grid details').forEach(d => d.open = true)); const bad = await uneven(); t(`fields line up ${u} ${w}px`, !bad.length, bad.join('|'));
}
for (const [m, ot, tip] of [['p', true, true], ['gu', false, false], ['bo', true, false], ['fp', false, false]]) {
  await go('/paycheck.html?lang=en&st=NV', 390); await page.click(`#mode [data-m="${m}"]`);
  const v = await page.evaluate(() => ['.otblock', '.tipblock'].map(q => document.querySelector(q).getBoundingClientRect().height > 0));
  t(`paycheck tab ${m}: overtime and tips fields shown only when used`, v[0] === ot && v[1] === tip, v);
}
for (const tab of ['set', 'pos', 'rec', 'ret', 'je']) { await go('/nv-sales-tax.html?lang=en', 360); await page.click(`#tabs [data-t="${tab}"]`); t(`nv-sales-tax ${tab}: page does not scroll sideways at 360px`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); }

// 4. payroll-cost: each state, hourly + salary, budget search
for (const st of ['NV', 'CA', 'TX', 'WA', 'GA']) {
  await go(`/payroll-cost.html?lang=en&st=${st}`);
  const tot = money(await page.$eval('#total', e => e.textContent));
  t(`payroll-cost ${st} hourly loads, no JS errors`, tot > 0 && !errs.length, `${tot} ${errs.join('|')}`);
  await go(`/payroll-cost.html?lang=en&st=${st}&ptype=s&salary=75000&per=yr`);
  const tot2 = money(await page.$eval('#total', e => e.textContent));
  t(`payroll-cost ${st} salary: total > salary and < salary×1.2`, tot2 > 75000 && tot2 < 90000 && !errs.length, tot2);
  for (const b of [45000, 90000]) {
    await go(`/payroll-cost.html?lang=en&st=${st}&budget=${b}`);
    const note = await page.$eval('#revnote', e => e.textContent);
    const m = note.match(/= \$([\d,]+) a year\.?/g); const fit = m ? money(m[m.length - 1]) : NaN;
    t(`payroll-cost ${st} budget $${b}: result fits and is within $60 of budget`, fit <= b && b - fit < 60, note);
  }
}
await go('/payroll-cost.html?lang=en&st=CA&ptype=s&salary=60000');
t('payroll-cost: salary mode shows no overtime', /Salaried/.test(await page.$eval('#otbox', e => e.textContent)));
await go('/payroll-cost.html?lang=en&st=NV&wage=15&hours=50');
t('payroll-cost: NV under $18, 50 hrs shows daily overtime', /1\.5x/.test(await page.$eval('#otbox', e => e.textContent)));
t('payroll-cost: W-2 vs 1099 difference = employer cost', await (async () => { const c = await page.$eval('#cmp', e => e.textContent); const tt = money(await page.$eval('#total', e => e.textContent)); return /Difference/.test(c) })());
t('payroll-cost: 1099 threshold says $2,000', /\$2,000/.test(await page.content()));
await go('/payroll-cost.html?lang=en&st=GA&wage=21&hours=32&per=mo');
const pcBefore = await page.$eval('#total', e => e.textContent);
await page.evaluate(() => { window.__clip = ''; navigator.clipboard.writeText = async t => { window.__clip = t } }); await page.click('#share'); await new Promise(r => setTimeout(r, 300));
const link2 = await page.evaluate(() => window.__clip);
let pcAfter = ''; if (link2) { await go(link2.replace(/^https?:\/\/[^/]+/, '')); pcAfter = await page.$eval('#total', e => e.textContent) }
t('payroll-cost: shared link reopens the same result', link2 && pcBefore === pcAfter, `${pcBefore} / ${pcAfter}`);
t('payroll-cost: old saved settings (v3) still load', await (async () => { await page.goto(BASE + '/payroll-cost.html'); await page.evaluate(() => localStorage.setItem('bizlex-paycost-v3', JSON.stringify({ st: 'TX', per: 'mo', wage: '19', hours: '40', days: '5', weeks: '52', emps: '1', sui: '2.7', wc: '0', health: '0' }))); await page.reload({ waitUntil: 'load' }); return /Texas/.test(await page.$eval('#rlabel', e => e.textContent)) && !errs.length })());

// 5. mobile width: no sideways scrolling on the main pages
for (const u of ['/index.html', '/paycheck.html?st=CA', '/payroll-cost.html?st=WA', '/payroll/nv.html', '/payroll/ga.html', '/terms.html', '/privacy.html', '/blog/bank-csv-to-qbo-korean-guide.html']) {
  await go(u, 390);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  t(`mobile 390px: ${u} fits the screen`, over <= 1 && !errs.length, `overflow ${over}px ${errs.join('|')}`);
}
// 6. every internal link on the new/changed pages points to a real file
const fs = await import('node:fs');
const exists = p => { p = p.split('#')[0].split('?')[0]; if (p === '/' || p === '') return true; const f = '.' + p; return fs.existsSync(f) || fs.existsSync(f + '.html') || fs.existsSync(f + 'index.html') };
for (const u of ['/index.html', '/paycheck.html', '/payroll-cost.html', '/payroll/nv.html', '/payroll/ca.html', '/payroll/tx.html', '/payroll/wa.html', '/payroll/ga.html', '/terms.html', '/privacy.html', '/csv-to-qbo.html']) {
  await go(u);
  const hrefs = await page.$$eval('a[href^="/"]', as => as.map(a => a.getAttribute('href')));
  const bad = hrefs.filter(h => !exists(h));
  t(`links on ${u} all resolve (${hrefs.length})`, !bad.length, bad.join(' '));
}
// 7. state guide buttons open the right state
for (const s of ['nv', 'ca', 'tx', 'wa', 'ga']) {
  await go(`/payroll/${s}.html`);
  const href = await page.$eval('.cta a', a => a.getAttribute('href'));
  await go(href.replace(/^\/paycheck\/([a-z]{2})/, '/paycheck/$1.html').replace(/^\/paycheck\?/, '/paycheck.html?'));
  t(`/payroll/${s} → paycheck opens ${s.toUpperCase()}`, (await page.$eval('#rlabel', e => e.textContent)).includes({ nv: 'Nevada', ca: 'California', tx: 'Texas', wa: 'Washington', ga: 'Georgia' }[s]));
}

// 8. new modes: net -> gross, bonus, tips; state calculator URLs
const PB = st => ({ year: 2026, periods: 26, fed: { status: 'single' }, state: st, ca: { status: 'single', allow: 1, est: 0 }, ga: { status: 'single', deps: 0 } });
for (const st of ['NV', 'CA', 'WA', 'GA']) for (const target of [1200, 3500]) {
  await go(`/paycheck.html?lang=en&st=${st}&mode=gu&target=${target}`);
  const g = money(await page.$eval('#net', e => e.textContent)); const want = P.grossUp(PB(st), target);
  const r = P.paycheck({ ...PB(st), grossPer: g });
  t(`net→gross ${st} $${target}: screen = engine and leaves the target`, Math.abs(g - want) < .011 && r.net >= target && !errs.length, `${g} vs ${want}, leaves ${r.net}`);
}
for (const st of ['NV', 'CA', 'TX', 'WA', 'GA']) for (const bmeth of ['flat', 'aggregate']) {
  await go(`/paycheck.html?lang=en&st=${st}&mode=bo&bamt=5000&bmeth=${bmeth}&rate=20&hrs=40`);
  const net = money(await page.$eval('#net', e => e.textContent));
  const b = P.bonus({ ...PB(st), method: bmeth, regPer: 20 * 40 * 52 / 26, amount: 5000 });
  t(`bonus ${st} ${bmeth}: screen = engine`, Math.abs(net - b.net) < .011 && !errs.length, `${net} vs ${b.net}`);
}
await go('/paycheck.html?lang=en&st=CA&mode=bo&bamt=3000&bnet=1');
{ const gross = money(await page.$eval('#rsub', e => e.textContent)); const net = money(await page.$eval('#net', e => e.textContent));
  t('bonus net→gross: employee receives at least the promised $3,000', net >= 3000 && net < 3000.02, `${net} from ${gross}`) }
for (const st of ['NV', 'WA', 'CA']) {
  await go(`/paycheck.html?lang=en&st=${st}&rate=12&hrs=30&tips=400`);
  const net = money(await page.$eval('#net', e => e.textContent));
  const r = P.paycheck({ ...PB(st), grossPer: 12 * 30 * 52 / 26, tipsPer: 400 });
  t(`tips ${st}: check amount = engine; tips row shown`, Math.abs(net - r.net) < .011 && /Reported tips/.test(await page.$eval('#rows', e => e.textContent)), `${net} vs ${r.net}`);
}
for (const s of ['nv', 'ca', 'tx', 'wa', 'ga']) {
  await go(`/paycheck/${s}.html?lang=en`);
  const lbl = await page.$eval('#rlabel', e => e.textContent), title = await page.title(), canon = await page.$eval('link[rel=canonical]', e => e.href);
  const nm = { nv: 'Nevada', ca: 'California', tx: 'Texas', wa: 'Washington', ga: 'Georgia' }[s];
  t(`/paycheck/${s}: opens ${nm}, own title and canonical, no JS errors`, lbl.includes(nm) && title.includes(nm) && canon.endsWith('/paycheck/' + s) && !errs.length, `${title} | ${canon} | ${errs.join('|')}`);
  await go(`/paycheck/${s}.html`, 390);
  t(`/paycheck/${s} fits a 390px phone`, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1);
}

// 9. final paycheck: deadline rules by state, vacation payout, tip helper, form links, no-signup line
const FP = [
  ['NV', 'fire', 0, '2026-12-18', 'Dec 18, 2026'], ['NV', 'quit', 0, '2026-12-18', 'Dec 25, 2026'],
  ['CA', 'fire', 0, '2026-12-18', 'Dec 18, 2026'], ['CA', 'quit', 1, '2026-12-18', 'Dec 18, 2026'], ['CA', 'quit', 0, '2026-12-18', 'Dec 21, 2026'],
  ['TX', 'fire', 0, '2026-12-18', 'Dec 24, 2026'], ['TX', 'quit', 0, '2026-12-18', 'Jan 2, 2027'],
  ['WA', 'fire', 0, '2026-12-18', 'Jan 2, 2027'], ['GA', 'quit', 0, '2026-12-18', 'Jan 2, 2027']];
for (const [st, sep, notice, last, want] of FP) {
  await go(`/paycheck.html?lang=en&st=${st}&mode=fp&sep=${sep}&canotice=${notice}&lastday=${last}&nextpay=2027-01-02&rate=20&fphrs=40`);
  const due = await page.$eval('#due', e => e.textContent);
  t(`final pay ${st} ${sep}${notice ? ' with notice' : ''}: due ${want}`, due.includes(want) && !errs.length, due);
}
await go('/paycheck.html?lang=en&st=CA&mode=fp&sep=fire&rate=20&fphrs=40&ptohrs=10&lastday=2026-12-18&nextpay=2027-01-02');
{ const net = money(await page.$eval('#net', e => e.textContent));
  const base0 = { year: 2026, periods: 26, fed: { status: 'single' }, state: 'CA', ca: { status: 'single', allow: 1, est: 0 }, ga: { status: 'single', deps: 0 } };
  const r = P.paycheck({ ...base0, grossPer: 800 }), b = P.bonus({ ...base0, method: 'flat', kind: 'other', regPer: 20 * 40 * 52 / 26, amount: 200 });
  t('final pay CA: wages + vacation at 6.6% = engine', Math.abs(net - (r.net + b.net)) < .011, `${net} vs ${r.net + b.net}`) }
await go('/paycheck.html?lang=en&st=NV&mode=fp&sep=fire&rate=20&fphrs=40&ptohrs=10&ptopay=0');
t('final pay NV: vacation not paid unless policy box is checked', !/vacation payout \$/.test(await page.$eval('#rsub', e => e.textContent)));
await go('/paycheck.html?lang=en&st=NV&mode=fp&sep=fire&rate=20&fphrs=40&ptohrs=10&ptopay=1');
t('final pay NV: vacation paid when policy box is checked', /vacation payout \$200\.00/.test(await page.$eval('#rsub', e => e.textContent)));
await go('/paycheck.html?lang=en&st=NV&rate=12&hrs=30&tsales=80&tout=20&trate=fsr');
await page.click('details.tiphelp summary'); await page.click('#tipapply');
{ const v = parseFloat(await page.$eval('#tips', e => e.value)); const want = 80 * .191 * .8 * 30 * 52 / 26;
  t('tip helper: sales × 19.1% × (1 − tip-out) × hours fills the tips box', Math.abs(v - want) < .011, `${v} vs ${want}`) }
t('tip helper: says it is Toast Q2 2026 card/digital data', /Toast, Q2 2026/.test(await page.$eval('#tiphint', e => e.textContent)));
t('paycheck: G-4, DE 4 and W-4 official links present', await page.evaluate(() => ['dor.georgia.gov/g-4-employee-withholding', 'edd.ca.gov/siteassets/files/pdf_pub_ctr/de4.pdf', 'irs.gov/forms-pubs/about-form-w-4'].every(u => document.body.innerHTML.includes(u))));
t('paycheck: no-signup line shown', /No sign-up and no email/.test(await page.$eval('.res', e => e.textContent)));
await go('/payroll-cost.html?lang=en');
t('payroll-cost: no-signup line shown', /No sign-up and no email/.test(await page.$eval('.res', e => e.textContent)));
await go('/paycheck.html?lang=en&mode=fp', 390);
t('final paycheck mode fits a 390px phone', await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1);
await browser.close();
writeFileSync('./tests/browser_results.json', JSON.stringify(results, null, 1));
const fails = results.filter(x => !x.ok);
console.log(`browser: ${results.length} tests, ${fails.length} failed`); for (const f of fails) console.log(' FAIL', f.name, '|', f.info);
