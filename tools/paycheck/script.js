{
let LANG='en';
const T=(en,ko)=>LANG==='ko'?ko:en;
const $=id=>document.getElementById(id);
const r2c=v=>Math.round(v*100)/100;
const f2=n=>(n<0?'-':'')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const f0=n=>'$'+Math.round(n).toLocaleString('en-US');
const pct=r=>(Math.round(r*1000)/10).toFixed(1)+'%';
const STATES={NV:'Nevada',CA:'California',TX:'Texas',WA:'Washington',GA:'Georgia'};
const FREQ=[[52,['Weekly','매주']],[26,['Every 2 weeks (biweekly)','2주마다']],[24,['Twice a month (semimonthly)','한 달 2번']],[12,['Monthly','매월']]];
const FST=[['single',['Single or Married filing separately','Single 또는 Married filing separately']],['mfj',['Married filing jointly','Married filing jointly (부부 합산)']],['hoh',['Head of household','Head of household (세대주)']]];
const CAST=[['single',['Single or dual-income married','Single 또는 맞벌이 기혼']],['married',['Married (one income)','기혼 (외벌이)']],['hoh',['Head of household','세대주']]];
const GAST=[['single',['Single','Single (독신)']],['mfj1',['Married filing jointly, one spouse working','부부 합산, 한 명만 근무']],['mfj2',['Married filing jointly, both spouses working','부부 합산, 둘 다 근무']],['mfs',['Married filing separately','Married filing separately (부부 별도)']],['hoh',['Head of household','세대주']]];
const L=a=>T(a[0],a[1]);
const D={mode:'p',st:(document.documentElement.dataset.st||'NV'),year:2026,ptype:'h',tips:0,target:2000,guhrs:40,bamt:1000,bnet:false,bmeth:'flat',sep:'fire',canotice:false,lastday:'',nextpay:'',fphrs:40,ptohrs:0,ptopay:false,tsales:100,tout:0,trate:'fsr',rate:18,hrs:40,oth:0,sal:52000,freq:26,fst:'single',step2:false,s3:0,s4a:0,s4b:0,s4c:0,k401:0,h125:0,cast:'single',caal:1,caes:0,gast:'single',gadp:0};
const KEY='bizlex-paycheck-v1';
let S={...D};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const Q=new URLSearchParams(location.search);
for(const k of Object.keys(D)){if(Q.has(k)){const v=Q.get(k);S[k]=typeof D[k]==='number'?parseFloat(v):typeof D[k]==='boolean'?v==='1':v}}
if(Q.has('state'))S.st=(Q.get('state')||'').toUpperCase();
if(document.documentElement.dataset.st&&!Q.has('st')&&!Q.has('state'))S.st=document.documentElement.dataset.st;
if(!STATES[S.st])S.st='NV'; if(![2026,2027].includes(+S.year))S.year=2026; S.year=+S.year;
const NUMS=['fphrs','ptohrs','tsales','tout','tips','target','guhrs','bamt','rate','hrs','oth','sal','s3','s4a','s4b','s4c','k401','h125','caal','caes','gadp'];
const LIM={fphrs:[0,500],ptohrs:[0,2000],tsales:[0,100000],tout:[0,100],tips:[0,100000],target:[0,1000000],guhrs:[1,80],bamt:[0,10000000],rate:[0,500],hrs:[0,80],oth:[0,60],sal:[0,2000000],s3:[0,100000],s4a:[0,2000000],s4b:[0,2000000],s4c:[0,10000],k401:[0,100],h125:[0,10000],caal:[0,30],caes:[0,30],gadp:[0,20]};
function fillSel(id,list,cur){$(id).innerHTML=list.map(([v,t])=>`<option value="${v}"${String(v)===String(cur)?' selected':''}>${L(t)}</option>`).join('')}
function staticUI(){
  $('states').innerHTML=Object.keys(STATES).map(k=>`<button type="button" data-s="${k}" aria-pressed="${k===S.st}">${k}</button>`).join('');
  $('year').innerHTML=[2026,2027].map(y=>`<button type="button" data-y="${y}" aria-pressed="${y===S.year}">${y}</button>`).join('');
  $('mode').innerHTML=[['p',T('Paycheck','실수령액')],['gu',T('Net → gross','실수령 → 세전')],['bo',T('Bonus','보너스')],['fp',T('Final paycheck','퇴사 정산')]].map(([k,t])=>`<button type="button" data-m="${k}" aria-pressed="${k===S.mode}">${t}</button>`).join('');
  $('sep').innerHTML=[['fire',T('Fired or laid off','해고·감원')],['quit',T('Quit','자진 퇴사')]].map(([k,t])=>`<button type="button" data-p="${k}" aria-pressed="${k===S.sep}">${t}</button>`).join('');
  $('tiprate').innerHTML=TIPR.map(([k,r,l])=>`<button type="button" data-r="${k}" aria-pressed="${k===S.trate}">${L(l)} ${(r*100).toFixed(1)}%</button>`).join('');
  $('tipapply').textContent=T('Use this estimate as tips per paycheck','이 추정치를 매 급여 팁으로 넣기');
  $('canotice').checked=!!S.canotice;$('ptopay').checked=!!S.ptopay;$('lastday').value=S.lastday||today(0);$('nextpay').value=S.nextpay||today(14);
  $('bmeth').innerHTML=[['flat',T('Separate check','별도 지급')],['aggregate',T('With a regular paycheck','정규 급여와 함께')]].map(([k,t])=>`<button type="button" data-b="${k}" aria-pressed="${k===S.bmeth}">${t}</button>`).join('');
  $('ptype').innerHTML=[['h',T('Hourly','시급')],['s',T('Salary','연봉')]].map(([k,t])=>`<button type="button" data-t="${k}" aria-pressed="${k===S.ptype}">${t}</button>`).join('');
  fillSel('freq',FREQ,S.freq);fillSel('fst',FST,S.fst);fillSel('cast',CAST,S.cast);fillSel('gast',GAST,S.gast);
  for(const k of NUMS)$(k).value=S[k];$('step2').checked=!!S.step2;$('bnet').checked=!!S.bnet;
  for(const b of document.querySelectorAll('.done'))b.textContent=T('Done','완료');
}
function read(){for(const k of NUMS){const v=parseFloat($(k).value);S[k]=isFinite(v)?Math.min(LIM[k][1],Math.max(LIM[k][0],v)):0}
  S.freq=+$('freq').value;S.fst=$('fst').value;S.cast=$('cast').value;S.gast=$('gast').value;S.step2=$('step2').checked;S.bnet=$('bnet').checked;S.canotice=$('canotice').checked;S.ptopay=$('ptopay').checked;S.lastday=$('lastday').value;S.nextpay=$('nextpay').value}
function base(){return {year:S.year,periods:S.freq,pre125Per:S.h125,fed:{status:S.fst,step2:S.step2,step3:S.s3,step4a:S.s4a,step4b:S.s4b,step4c:S.s4c},state:S.st,
  ca:{status:S.cast,allow:S.caal,est:S.caes},ga:{status:S.gast==='mfj2'?'mfs':S.gast,deps:S.gadp}}}
const COL={fit:'#14202E',ss:'#8A6512',med:'#B8903A',sit:'#D4A845',sdi:'#E6CF96',pfml:'#D4A845',cares:'#E6CF96'};
function taxLines(r){return [
    ['fit',T('Federal income tax','연방 소득세'),r.fit],['ss','Social Security 6.2%',r.ss],
    ['med',T('Medicare 1.45%','Medicare 1.45%')+(r.addlMed?T(' + 0.9% over $200,000',' + $200,000 초과분 0.9%'):''),r.med],
    ['sit',T(`${S.st} income tax`,`${S.st} 주 소득세`),r.sit],['sdi',`CA SDI ${S.year===2027?'1.4':'1.3'}%`,r.sdi],
    ['pfml',T('WA Paid Leave (employee share)','WA 유급휴가 보험 (직원 부담)'),r.pfml],['cares','WA Cares 0.58%',r.cares]
  ].filter(x=>x[0]==='fit'||x[0]==='ss'||x[0]==='med'||x[2]>0||(x[0]==='sit'&&(S.st==='CA'||S.st==='GA')))}
function paint(parts,tot){tot=Math.max(tot,0.01);parts=parts.filter(p=>p[2]>0);
  $('bar').innerHTML=parts.map(p=>`<i style="width:${p[2]/tot*100}%;background:${p[3]}" title="${p[1]}"></i>`).join('');
  $('legend').innerHTML=parts.map(p=>`<span style="--c:${p[3]}">${p[1]} ${f2(p[2])}</span>`).join('')}
function kp(a,b,c){$('kann').textContent=a[0];$('kannl').textContent=a[1];$('ktax').textContent=b[0];$('ktaxl').textContent=b[1];$('krate').textContent=c[0];$('kratel').textContent=c[1]}
// Toast platform data, Q2 2026 (card and digital tips only; cash tips are not in the data)
const TIPR=[['fsr',.191,['Full-service','풀서비스']],['qsr',.158,['Quick-service','퀵서비스']],['to',.138,['Takeout','포장']]];
function today(add){const d=new Date();d.setDate(d.getDate()+add);return d.toISOString().slice(0,10)}
function addDays(s,n){const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)}
function fmtD(s){const d=new Date(s+'T12:00:00');return d.toLocaleDateString(LANG==='ko'?'ko-KR':'en-US',{year:'numeric',month:'short',day:'numeric',weekday:'short'})}
/* Final-pay deadlines (checked Dec. 17, 2026): NV NRS 608.020/.030/.040; CA Labor Code 201, 202, 227.3 (DIR);
   TX Labor Code 61.014 (TWC); WA RCW 49.48.010; GA no state statute, next regular payday (U.S. DOL). */
function dueDate(st,sep,notice,last,next){
  if(st==='NV')return sep==='fire'?[last,T('Due immediately (NRS 608.020); counted late after 3 days (NRS 608.040).','즉시 지급 (NRS 608.020). 3일이 지나면 지연으로 봅니다 (NRS 608.040).')]
    :[next<addDays(last,7)?next:addDays(last,7),T('Next regular payday or 7 days after quitting, whichever is earlier (NRS 608.030).','다음 정기 급여일과 퇴사 후 7일 중 빠른 날 (NRS 608.030).')];
  if(st==='CA')return sep==='fire'?[last,T('Due at the time of discharge, including unused vacation (Labor Code 201, 227.3).','해고 시점에 즉시, 미사용 휴가 포함 (노동법 201, 227.3조).')]
    :notice?[last,T('Quit with at least 72 hours\' notice: due on the last day (Labor Code 202).','72시간 이상 전에 알리고 퇴사: 마지막 근무일에 지급 (노동법 202조).')]
    :[addDays(last,3),T('Quit without 72 hours\' notice: due within 72 hours (Labor Code 202).','72시간 전 통보 없이 퇴사: 72시간 안에 지급 (노동법 202조).')];
  if(st==='TX')return sep==='fire'?[addDays(last,6),T('Discharged: within 6 calendar days (Texas Payday Law, 61.014).','해고: 6일(달력 기준) 안에 지급 (텍사스 Payday Law 61.014조).')]
    :[next,T('Quit: by the next regularly scheduled payday (61.014).','자진 퇴사: 다음 정기 급여일까지 (61.014조).')];
  if(st==='WA')return [next,T('At the end of the established pay period (RCW 49.48.010).','정해진 급여 기간이 끝날 때 (RCW 49.48.010).')];
  return [next,T('Georgia has no final-pay statute; the U.S. Department of Labor expects the next regular payday.','조지아는 퇴사 급여 기한 법이 없어, 연방 노동부 기준인 다음 정기 급여일을 따릅니다.')];
}
function calc(){
  read();
  document.body.dataset.st=S.st;document.body.dataset.pt=S.ptype;document.body.dataset.mode=S.mode;
  const n=S.freq,fname=L(FREQ.find(f=>f[0]===n)[1]),w=[];
  const row=(a,v,ann,cls='')=>`<tr${cls?` class="${cls}"`:''}><td>${a}</td><td class="n">${f2(v)}</td><td class="n">${ann==null?'':f2(ann)}</td></tr>`;
  $('th2').textContent=S.mode==='bo'?T('This bonus','이번 보너스'):T('Per paycheck','매 급여');$('th3').textContent=S.mode==='bo'?'':T('Per year','연간');
  let showEx=false;
  document.body.dataset.sep=S.sep;$('due').hidden=S.mode!=='fp';
  if(S.mode==='fp'){
    const hourly=S.ptype==='s'?S.sal/2080:S.rate,annual=S.ptype==='s'?S.sal:S.rate*(S.hrs+1.5*S.oth)*52,reg=annual/n;
    const wages=hourly*S.fphrs,payPto=S.st==='CA'||S.ptopay,pto=payPto?hourly*S.ptohrs:0;
    const r=PayTax.paycheck({...base(),grossPer:wages,pre401kPer:wages*S.k401/100});
    const b=PayTax.bonus({...base(),method:'flat',kind:'other',regPer:reg,amount:pto});
    const net=r2c(r.net+b.net),taxes=r2c(r.taxes+b.taxes),gross=wages+pto;
    $('rlabel').textContent=T(`${STATES[S.st]} · ${S.year} · final paycheck after withholding`,`${STATES[S.st]} · ${S.year}년 · 퇴사 정산 실수령액`);
    $('net').textContent=f2(net);
    $('rsub').innerHTML=`${T('Wages','임금')} ${f2(wages)}${pto?` + ${T('vacation payout','휴가 정산')} ${f2(pto)}`:''} − ${T('taxes','세금')} ${f2(taxes)}`;
    const [dd,why]=dueDate(S.st,S.sep,S.canotice,S.lastday||today(0),S.nextpay||today(14));
    $('due').innerHTML=`<b>${T('Pay by','지급 기한')}: ${fmtD(dd)}</b><br>${why}`;
    kp([f2(gross),T('Gross final pay','세전 정산액')],[f2(taxes),T('Withheld','원천징수')],[gross?pct(taxes/gross):'0%',T('Share of gross','세전 대비')]);
    const L1=taxLines(r),L2=taxLines(b),sum={};for(const [k,a,v] of [...L1,...L2]){sum[k]=sum[k]||[k,a,0];sum[k][2]+=v}
    $('rows').innerHTML=row(`<b>${T('Wages not yet paid','미지급 임금')}</b> <span class="hint">${f2(hourly)} × ${S.fphrs}${T(' hrs',' 시간')}</span>`,wages,null)+
      (pto?row(`<b>${T('Unused vacation payout','미사용 휴가 정산')}</b> <span class="hint">${f2(hourly)} × ${S.ptohrs}${T(' hrs',' 시간')} · ${T('withheld as supplemental pay','부가 급여로 원천징수')}</span>`,pto,null):'')+
      Object.values(sum).map(([,a,v])=>row(a,-v,null)).join('');
    $('tfoot').innerHTML=row(T('Final check','퇴사 정산 실수령액'),net,null);
    paint([['net',T('Take-home','실수령'),net,'#2A7F8F'],...Object.values(sum).map(x=>[x[0],x[1],x[2],COL[x[0]]])],gross);
    if(pto)w.push(T(`Vacation payout uses flat supplemental rates: federal 22%${S.st==='CA'?', California 6.6%':S.st==='GA'?', Georgia 4.99%':''}.`,`휴가 정산은 부가 급여 정액 세율: 연방 22%${S.st==='CA'?', 캘리포니아 6.6%':S.st==='GA'?', 조지아 4.99%':''}.`));
    if(S.st==='CA')w.push(T('California requires unused vacation to be paid out; accrued sick leave does not have to be.','캘리포니아는 미사용 휴가를 반드시 지급해야 하며, 병가는 지급 의무가 없습니다.'));
    else w.push(T('Outside California, vacation payout follows your written policy or agreement.','캘리포니아 외 주에서는 휴가 정산을 회사의 서면 규정·계약에 따릅니다.'));
    notes({});
  } else if(S.mode==='bo'){
    const annualGross=S.ptype==='s'?S.sal:S.rate*(S.hrs+1.5*S.oth)*52,reg=annualGross/n;
    const bp={...base(),method:S.bmeth,regPer:reg};
    const amt=S.bnet?PayTax.bonusGrossUp(bp,S.bamt):S.bamt,b=PayTax.bonus({...bp,amount:amt});
    $('bmhint').textContent=S.bmeth==='flat'?T(`Flat rates: federal 22% (37% above $1 million a year)${S.st==='CA'?', California 10.23% for bonuses':S.st==='GA'?', Georgia 4.99%':''}.`,`정액 세율: 연방 22% (연 $100만 초과분 37%)${S.st==='CA'?', 캘리포니아 보너스 10.23%':S.st==='GA'?', 조지아 4.99%':''}.`)
      :T(`Income tax is figured on the regular paycheck (${f2(reg)}) plus the bonus, minus the tax on the regular paycheck alone.`,`소득세는 정규 급여(${f2(reg)})에 보너스를 더한 금액의 세금에서 정규 급여만의 세금을 뺀 값입니다.`);
    $('rlabel').textContent=T(`${STATES[S.st]} · ${S.year} · bonus after withholding`,`${STATES[S.st]} · ${S.year}년 · 보너스 실수령액`);
    $('net').textContent=f2(b.net);
    $('rsub').innerHTML=`${T('Bonus','보너스')} ${f2(amt)}${S.bnet?T(' (grossed up)',' (역산한 세전 금액)'):''} − ${T('taxes','세금')} ${f2(b.taxes)}`;
    kp([f2(amt),T('Gross bonus','세전 보너스')],[f2(b.taxes),T('Withheld','원천징수')],[amt?pct(b.taxes/amt):'0%',T('Share of the bonus','보너스 대비')]);
    const L2=taxLines({...b,addlMed:amt>200000});
    $('rows').innerHTML=row(`<b>${T('Bonus','보너스')}</b>`,amt,null)+L2.map(([,a,v])=>row(a,-v,null)).join('');
    $('tfoot').innerHTML=row(T('Bonus after withholding','보너스 실수령액'),b.net,null);
    paint([['net',T('Take-home','실수령'),b.net,'#2A7F8F'],...L2.map(x=>[x[0],x[1],x[2],COL[x[0]]])],amt);
    w.push(T('Social Security and the 0.9% Medicare threshold count this year\'s regular pay as entered. Withholding is not the final tax; the annual return settles it.','Social Security 상한과 Medicare 0.9% 기준에는 입력한 연간 정규 급여를 함께 계산했습니다. 원천징수는 최종 세금이 아니며, 연말 신고에서 정산됩니다.'));
    if(S.st==='GA'&&b.gaOfficial===false)w.push(T('Georgia 2027 uses the 2026 rate until the state publishes 2027 tables.','조지아 2027년은 주 정부가 2027년 표를 내기 전까지 2026년 세율을 씁니다.'));
  } else {
    let gross,r;
    if(S.mode==='gu'){gross=PayTax.grossUp({...base(),pre401kPer:0},S.target);
      // with a 401(k) percentage the deduction scales with gross, so search directly
      if(S.k401){let lo=0,hi=Math.max(100,S.target*3);const f=g=>PayTax.paycheck({...base(),grossPer:g,pre401kPer:g*S.k401/100}).net;while(f(hi)<S.target&&hi<1e8)hi*=2;for(let i=0;i<80;i++){const m=(lo+hi)/2;if(f(m)>=S.target)hi=m;else lo=m}gross=Math.ceil(hi*100)/100;while(f(gross)<S.target)gross=Math.round((gross+.01)*100)/100;while(gross>=.01&&f(gross-.01)>=S.target)gross=Math.round((gross-.01)*100)/100}
      r=PayTax.paycheck({...base(),grossPer:gross,pre401kPer:gross*S.k401/100});
      $('rlabel').textContent=T(`${STATES[S.st]} · ${S.year} · gross pay needed per paycheck (${fname.toLowerCase()})`,`${STATES[S.st]} · ${S.year}년 · 필요한 매 급여 세전 금액 (${fname})`);
      $('net').textContent=f2(gross);
      $('rsub').innerHTML=`${T('Leaves','실수령')} ${f2(r.net)} ${T('after taxes of','· 세금')} ${f2(r.taxes)}`;
      kp([f0(gross*n),T('Gross per year','연간 세전')],[S.guhrs?f2(gross*n/52/S.guhrs):'$0',T('Hourly equivalent','시급 환산')],[gross?pct(r.taxes/gross):'0%',T('Share of gross pay','총급여 대비 세금')]);
    } else {
      const annualGross=S.ptype==='s'?S.sal:S.rate*(S.hrs+1.5*S.oth)*52;gross=annualGross/n;
      r=PayTax.paycheck({...base(),grossPer:gross,pre401kPer:gross*S.k401/100,tipsPer:S.ptype==='h'?S.tips:0});
      $('rlabel').textContent=T(`${STATES[S.st]} · ${S.year} · take-home per paycheck (${fname.toLowerCase()})`,`${STATES[S.st]} · ${S.year}년 · 매 급여 실수령액 (${fname})`);
      $('net').textContent=f2(r.net);
      $('rsub').innerHTML=`${T('Gross','총급여')} ${f2(gross)} − ${T('taxes','세금')} ${f2(r.taxes)}${r.pre>0?` − ${T('pre-tax deductions','세전 공제')} ${f2(r.pre)}`:''}${r.tips?`<br>${T('Plus tips already received','이미 받은 팁')} ${f2(r.tips)} → ${T('total take-home','총 실수령')} ${f2(r.takeHome)}`:''}`;
      kp([f0((r.tips?r.takeHome:r.net)*n),T('Take-home per year','연간 실수령액')],[f2(r.taxes),T('Taxes per paycheck','매 급여 세금')],[gross+r.tips?pct(r.taxes/(gross+r.tips)):'0%',T('Share of gross pay','총급여 대비 세금')]);
      if(r.net<0)w.push(T('Taxes on the tips are larger than the wages in this check. The employer collects the shortfall from later wages or the employee pays it with the return.','팁에 대한 세금이 이번 급여보다 큽니다. 모자란 금액은 다음 급여에서 떼거나 연말 신고 때 직원이 냅니다.'));
      showEx=true;
    }
    const pre=[];if(r.pre>0){const k=gross*S.k401/100;if(k>0)pre.push([T('401(k), pre-tax','401(k) 세전'),Math.min(k,gross)]);if(S.h125>0)pre.push([T('Health premium, pre-tax','건강보험료 세전'),Math.min(S.h125,gross)])}
    const L2=taxLines(r);
    $('rows').innerHTML=row(`<b>${T('Gross pay','총급여')}</b>`+(S.mode==='p'&&S.ptype==='h'?` <span class="hint">${f2(S.rate)} × ${S.hrs}${T(' hrs',' 시간')}${S.oth?` + ${S.oth}${T(' OT hrs × 1.5',' 초과 × 1.5')}`:''} × 52 ÷ ${n}</span>`:''),gross,gross*n)+
      (r.tips?row(T('Reported tips (taxed, not in the check)','신고 팁 (과세, 수표에는 없음)'),r.tips,r.tips*n):'')+
      pre.map(([a,v])=>row(a,-v,-v*n)).join('')+L2.map(([,a,v])=>row(a,-v,-v*n)).join('');
    $('tfoot').innerHTML=row(T('Check amount','수표 금액 (실수령)'),r.net,r.net*n);
    paint([['net',T('Take-home','실수령'),r.net,'#2A7F8F'],...pre.map(([a,v])=>['pre',a,v,'#9DA9B7']),...L2.map(x=>[x[0],x[1],x[2],COL[x[0]]])],gross+r.tips);
    if(S.st==='GA'&&S.year===2027)w.push(T('Georgia has not published 2027 withholding tables yet; 2027 uses the 2026 Georgia rate (4.99%) and deductions.','조지아는 아직 2027년 원천징수표를 발표하지 않아, 2027년도 2026년 조지아 세율(4.99%)과 공제로 계산합니다.'));
    if(S.st==='CA'&&S.cast==='married'&&S.caal<2)w.push(T('Married with 0 or 1 allowance uses the single standard deduction and low-income limit.','기혼이라도 공제 수가 0~1이면 Single과 같은 표준공제·저소득 면제 기준을 씁니다.'));
    if(S.mode==='p'&&S.ptype==='s')w.push(T('Salary assumed exempt from overtime.','연봉은 초과근무 수당 대상이 아니라고 가정했습니다.'));
    notes(r);
  }
  if(S.mode==='bo')notes({});
  if(S.mode==='fp')$('th2').textContent=T('Final paycheck','퇴사 정산'),$('th3').textContent='';
  {const r=TIPR.find(x=>x[0]===S.trate)[1];$('tiphint').textContent=T(`${f2(S.tsales)} × ${(r*100).toFixed(1)}% × (1 − ${S.tout}%) × ${S.hrs} hrs a week ≈ ${f2(tipEst())} per paycheck. Average card and digital tip rates on Toast, Q2 2026; cash tips are not included, and your restaurant's own numbers are better.`,`${f2(S.tsales)} × ${(r*100).toFixed(1)}% × (1 − ${S.tout}%) × 주 ${S.hrs}시간 ≈ 매 급여 ${f2(tipEst())}. Toast 2026년 2분기 카드·디지털 평균 팁 비율 기준이며 현금 팁은 빠져 있습니다. 실제 매장 자료가 있으면 그 숫자가 더 정확합니다.`)}
  $('warn').textContent=w.join(' ');
  if(S.mode==='fp'){$('example').innerHTML=`<p class="sub">${T('The step-by-step example is shown in the Paycheck tab.','단계별 예시는 실수령액 탭에서 보여 줍니다.')}</p>`}
  else if(showEx){const g=(S.ptype==='s'?S.sal:S.rate*(S.hrs+1.5*S.oth)*52)/n;example(PayTax.paycheck({...base(),grossPer:g,pre401kPer:g*S.k401/100,tipsPer:S.ptype==='h'?S.tips:0}),g,n)}
  else $('example').innerHTML=`<p class="sub">${T('The step-by-step example is shown in the Paycheck tab.','단계별 예시는 실수령액 탭에서 보여 줍니다.')}</p>`;
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
}
function notes(r){
  const y=S.year,ss=y===2027?'$192,300':'$184,500';
  $('refh').textContent=T(`${y} rules used: federal and ${STATES[S.st]}`,`${y}년 적용 기준: 연방 + ${STATES[S.st]}`);
  const fed=[T(`<b>Federal income tax</b>: IRS Publication 15-T (${y}), percentage method for automated payroll, Worksheet 1A. Form W-4 from 2020 or later.`,`<b>연방 소득세</b>: IRS Publication 15-T (${y}) 자동 급여 시스템용 퍼센티지 방식, Worksheet 1A. 2020년 이후 W-4 기준.`),
    T(`<b>Social Security</b> 6.2% up to ${ss} a year; <b>Medicare</b> 1.45% with no limit, plus 0.9% on wages over $200,000.`,`<b>Social Security</b> 6.2%, 연 ${ss}까지. <b>Medicare</b> 1.45% 상한 없음, 연 $200,000 초과분에 0.9% 추가.`)];
  const st={NV:[T('<b>Nevada</b>: no state income tax and no state payroll deduction from employees.','<b>네바다</b>: 주 소득세가 없고, 직원 급여에서 떼는 주 세금도 없습니다.')],
    TX:[T('<b>Texas</b>: no state income tax and no state payroll deduction from employees.','<b>텍사스</b>: 주 소득세가 없고, 직원 급여에서 떼는 주 세금도 없습니다.')],
    WA:[T(`<b>Washington</b>: no state income tax. Paid Leave premium ${y===2027?'1.2% (employee share up to 70.7%)':'1.13% (employee share up to 71.43%)'}, up to ${ss} a year. WA Cares 0.58% with no limit; some employees hold an exemption.`,`<b>워싱턴</b>: 주 소득세 없음. 유급휴가 보험료 ${y===2027?'1.2% (직원 부담 최대 70.7%)':'1.13% (직원 부담 최대 71.43%)'}, 연 ${ss}까지. WA Cares 0.58% 상한 없음, 면제 승인을 받은 직원은 제외.`),
        T('Employers may pay the employee share for them; then the paycheck is higher.','회사가 직원 부담분을 대신 내 주면 실수령액이 그만큼 늘어납니다.')],
    CA:[T(`<b>California</b>: EDD Method B (${y}), exact calculation on an annual basis with the DE 4 status and allowances. SDI ${y===2027?'1.4':'1.3'}% on all wages.`,`<b>캘리포니아</b>: EDD Method B (${y}) 정밀 계산을 연간 기준으로 적용, DE 4 신고 상태와 공제 수 사용. SDI ${y===2027?'1.4':'1.3'}%, 상한 없음.`),
        T('Payroll software applies the per-period tables, so results can differ by a few cents.','급여 프로그램은 급여 주기별 표를 쓰므로 몇 센트 차이가 날 수 있습니다.')],
    GA:[T('<b>Georgia</b>: flat 4.99% after the standard deduction ($30,000 married filing jointly with one spouse working; $15,000 for other statuses, including married couples who both work) and $5,000 per dependent (DOR Employer\'s Tax Guide 2026, revised).','<b>조지아</b>: 표준공제(부부 합산·한 명 근무 $30,000, 그 외 $15,000, 맞벌이 부부 포함)와 부양가족 1명당 $5,000을 뺀 뒤 4.99% 단일세율 (조지아 국세청 2026 원천징수 안내서 개정판).'),
        T('Georgia lowered the rate from 5.19% to 4.99% for 2026; employers could start the new rate from May 11, 2026.','조지아는 2026년 세율을 5.19%에서 4.99%로 낮췄고, 회사는 2026년 5월 11일부터 새 세율을 적용할 수 있었습니다.')]};
  const gen=[T('Estimates only. Local taxes, garnishments, after-tax deductions, tips, bonuses and supplemental wages are not included.','추정치입니다. 지역세, 압류, 세후 공제, 팁, 보너스 등 부가 급여는 반영하지 않습니다.')];
  $('notes').innerHTML=[...fed,...st[S.st],...gen].map(x=>`<li>${x}</li>`).join('');
  const SRC={NV:[],TX:[],WA:[['WA Paid Leave','https://paidleave.wa.gov/updates'],['WA Cares','https://wacaresfund.wa.gov/']],CA:[['CA EDD','https://edd.ca.gov/en/Payroll_taxes/Rates_and_withholding']],GA:[['GA DOR','https://dor.georgia.gov/documents/employers-tax-guide']]};
  const sl=[['IRS Pub. 15-T','https://www.irs.gov/publications/p15t'],['SSA','https://www.ssa.gov/oact/cola/cbb.html'],...SRC[S.st]];
  $('srcs').innerHTML=T('Sources','출처')+': '+sl.map(([t,u])=>`<a href="${u}">${t}</a>`).join(' · ')+'. '+T('Checked December 17, 2026.','2026년 12월 17일 확인.');
  $('stlinks').innerHTML=T('State paycheck calculators: ','주별 실수령액 계산기: ')+Object.keys(STATES).map(k=>`<a href="/paycheck/${k.toLowerCase()}">${k}</a>`).join(' · ')+'<br>'+T('State payroll guides: ','주별 급여 안내: ')+Object.keys(STATES).map(k=>`<a href="/payroll/${k.toLowerCase()}">${STATES[k]}</a>`).join(' · ');
}
function example(r,gross,n){
  if(S.fst!=='single'||S.step2||S.s3||S.s4a||S.s4b||S.k401||S.h125||(S.ptype==='h'&&S.tips)){
    $('example').innerHTML=`<p class="sub">${T('The step-by-step example follows the simple case: single, no Step 2 to 4 entries and no pre-tax deductions. Clear those entries to see it.','단계별 예시는 기본 조건(Single, W-4 2~4단계 없음, 세전 공제 없음)일 때 보여 줍니다. 해당 입력을 비우면 나타납니다.')}</p>`;return}
  const y=S.year,F=PayTax.FED[y],A=gross*n,adj=Math.max(0,A+0-F.line1g.other);
  const rows=F.std.single;let b=rows[0];for(const x of rows)if(adj>=x[0])b=x;
  const tent=b[1]+(adj-b[0])*b[2];
  $('example').innerHTML=`<ol class="steps">
<li>${T('Gross per paycheck','매 급여 총액')} ${f2(gross)} × ${n} = <b>${f2(A)}</b> ${T('a year','(연간)')}</li>
<li>${T(`Subtract the Worksheet 1A amount for single, $8,600`,`Worksheet 1A의 Single 금액 $8,600을 뺌`)} → <b>${f2(adj)}</b></li>
<li>${T(`Annual table (single, ${y}): ${f2(b[1])} + ${b[2]*100}% of the amount over ${f0(b[0])}`,`연간 표 (Single, ${y}년): ${f2(b[1])} + ${f0(b[0])} 초과분의 ${b[2]*100}%`)} = <b>${f2(tent)}</b></li>
<li>${f2(tent)} ÷ ${n} = <b>${f2(tent/n)}</b> ${T('federal income tax per paycheck','= 매 급여 연방 소득세')}</li>
<li>${T('Social Security','Social Security')} ${f2(gross)} × 6.2% = ${f2(r.ss)}, Medicare ${f2(gross)} × 1.45% = ${f2(r.med)}</li></ol>`;
}
function setLang(l){LANG=l==='ko'?'ko':'en';
  document.body.classList.toggle('ko',LANG==='ko');document.body.classList.toggle('en',LANG!=='ko');document.documentElement.lang=LANG;
  for(const b of document.querySelectorAll('#lang button')){b.classList.toggle('on',b.dataset.l===LANG);b.setAttribute('aria-pressed',b.dataset.l===LANG)}
  const HS=document.documentElement.dataset.st;document.title=HS?T(`${STATES[HS]} Paycheck Calculator 2026–2027 · taxnpaypro.com`,`${STATES[HS]} 급여 실수령액 계산기 2026–2027 · taxnpaypro.com`):T('Paycheck Calculator 2026–2027 (NV, CA, TX, WA, GA) · taxnpaypro.com','급여 실수령액 계산기 2026–2027 (NV·CA·TX·WA·GA) · taxnpaypro.com');
  try{localStorage.setItem('bizlex-lang',LANG)}catch(e){}
  staticUI();calc()}
const press=(box,attr,set)=>$(box).addEventListener('click',e=>{const b=e.target.closest(`button[${attr}]`);if(!b)return;set(b.getAttribute(attr));for(const x of $(box).children)x.setAttribute('aria-pressed',x===b);calc()});
press('states','data-s',v=>S.st=v);press('mode','data-m',v=>S.mode=v);press('sep','data-p',v=>S.sep=v);press('tiprate','data-r',v=>S.trate=v);press('bmeth','data-b',v=>S.bmeth=v);press('year','data-y',v=>S.year=+v);press('ptype','data-t',v=>S.ptype=v);
for(const k of NUMS){$(k).addEventListener('input',calc);$(k).addEventListener('change',()=>{read();$(k).value=S[k];calc()})}
for(const k of ['freq','fst','cast','gast','step2','bnet','canotice','ptopay','lastday','nextpay'])$(k).addEventListener('change',calc);
$('tipapply').addEventListener('click',()=>{read();$('tips').value=tipEst().toFixed(2);calc()});
function tipEst(){const r=TIPR.find(x=>x[0]===S.trate)[1];return S.tsales*r*(1-S.tout/100)*S.hrs*52/S.freq}
$('reset').addEventListener('click',()=>{S={...D};staticUI();calc()});
$('print').addEventListener('click',()=>window.print());
$('share').addEventListener('click',async()=>{read();const p=new URLSearchParams();for(const k of Object.keys(D))if(String(S[k])!==String(D[k]))p.set(k,typeof S[k]==='boolean'?(S[k]?'1':'0'):S[k]);
  p.set('st',S.st);p.set('lang',LANG);const url=location.origin+location.pathname+'?'+p.toString();
  try{await navigator.clipboard.writeText(url);$('sharemsg').textContent=T('Link copied. Anyone with it sees these inputs (nothing is stored on our server).','링크를 복사했습니다. 링크를 받은 사람은 같은 입력값을 보게 됩니다 (서버에는 저장되지 않음).')}catch(e){$('sharemsg').textContent=url}});
$('lang').addEventListener('click',e=>{const b=e.target.closest('button[data-l]');if(b)setLang(b.dataset.l)});
const sink=document.createElement('div');sink.tabIndex=-1;sink.setAttribute('aria-hidden','true');sink.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;outline:none';document.body.appendChild(sink);
function closeKb(){const a=document.activeElement;if(!a||!a.matches('.in input'))return;a.readOnly=true;a.blur();sink.focus({preventScroll:true});a.dispatchEvent(new Event('change'));setTimeout(()=>{a.readOnly=false;sink.blur()},150)}
for(const box of document.querySelectorAll('.in')){if(box.querySelector('select'))continue;const b=document.createElement('button');b.type='button';b.className='done';
  b.addEventListener('touchend',e=>{e.preventDefault();closeKb()});b.addEventListener('click',closeKb);box.appendChild(b)}
for(const i of document.querySelectorAll('.in input'))i.addEventListener('keydown',e=>{if(e.key==='Enter')closeKb()});
let l0='';try{l0=localStorage.getItem('bizlex-lang')||''}catch(e){}
if(Q.get('lang'))l0=Q.get('lang');
setLang(l0||((navigator.language||'').toLowerCase().startsWith('ko')?'ko':'en'));
}
