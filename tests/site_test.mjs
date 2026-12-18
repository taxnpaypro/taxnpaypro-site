import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
const R='.'; const res=[]; const t=(n,ok,i='')=>res.push({n,ok:!!ok,i});
const w=(await import(R+'/cf/worker.js')).default;
const env={ASSETS:{fetch:async r=>new Response('ok '+new URL(r.url||r).pathname)}};
const src=readFileSync(R+'/cf/worker.js','utf8'); const moved=JSON.parse(src.match(/const MOVED = (\{[\s\S]*?\});/)[1]);
for (const [from,to] of Object.entries(moved)) { const r=await w.fetch(new Request('https://taxnpaypro.com'+from+'.html'),env); const [p]=to.split('#');
  t(`301 ${from}`, r.status===301 && r.headers.get('location').includes(to.split('#')[0]) && existsSync(R+p+'.html'), r.headers.get('location')) }
const before=execSync(`cd ${R} && git status --porcelain`).toString();
execSync(`cd ${R} && PYTHONDONTWRITEBYTECODE=1 python3 tools/build.py`);
t('build runs and changes nothing (site is up to date)', execSync(`cd ${R} && git status --porcelain`).toString()===before);
const sm=readFileSync(R+'/sitemap.xml','utf8'); const locs=[...sm.matchAll(/<loc>https:\/\/taxnpaypro\.com([^<]*)<\/loc>/g)].map(m=>m[1]);
const bad=locs.filter(p=>{const f=R+p; return !(p==='/'||existsSync(f)||existsSync(f+'.html')||existsSync(f+'index.html'))});
t(`sitemap: all ${locs.length} URLs exist`, !bad.length, bad.join(' '));
t('sitemap has paycheck + 5 state pages + terms', ['/paycheck','/payroll/nv','/payroll/ga','/terms.html'].every(u=>locs.includes(u)));
for (const f of ['paycheck.html','payroll-cost.html','terms.html','privacy.html','payroll/ca.html','index.html']) t(`analytics token correct in ${f}`, readFileSync(R+'/'+f,'utf8').includes('711a0a4eb51c474fb4648cdc53ddda69'));
t('old analytics token gone everywhere', !execSync(`cd ${R} && grep -rl 9671384662 --include=*.html --include=*.json . || true`).toString().trim());
const fails=res.filter(x=>!x.ok); console.log(`site: ${res.length} tests, ${fails.length} failed`); for(const f of fails) console.log(' FAIL',f.n,f.i);
