/* taxnpaypro.com paycheck tax engine (employee withholding estimates).
   Sources, checked 2026-12-17:
   - IRS Pub. 15-T (2026, 2027): Worksheet 1A and the annual percentage method tables for automated payroll.
   - SSA: wage base $184,500 (2026), $192,300 (2027). Additional Medicare 0.9% over $200,000.
   - CA EDD Method B 2026 and 2027 (annual tables), SDI 1.3% (2026) / 1.4% (2027), no wage limit.
   - GA DOR Employer's Withholding Tax Guide 2026 (revised): 4.99%, std. ded. $30,000 MFJ / $15,000 others, $5,000 per dependent.
     No 2027 GA guide yet: 2027 uses the 2026 GA figures and the page says so.
   - WA ESD Paid Leave: 2026 1.13% (employee up to 71.43%), 2027 1.2% (employee up to 70.7%), capped at the SS wage base.
     WA Cares 0.58%, no cap.
   Supplemental wages (bonus, flat method): IRS Pub. 15 (2026) 22%, 37% above $1 million of supplemental wages in the year;
     CA EDD DE 231PS / R&TC 18663: 10.23% for bonuses and stock options; GA DOR guide: bonuses use the rate in effect when paid (4.99%).
   Unused vacation paid at the end of employment, in addition to regular wages, is withheld as supplemental pay (IRS Pub. 15 sec. 7);
     CA uses 6.6% for supplemental pay other than bonuses (EDD DE 231PS).
   Tips: reported tips are wages for income tax, Social Security and Medicare withholding; WA Paid Leave and WA Cares exclude tips.
   Rows: [over, base tax, rate]. Each bracket applies above "over". */
(function (g) {
  'use strict';
  var FED = {
    2026: {
      ss: 184500, line1g: { mfj: 12900, other: 8600 },
      std: {
        mfj: [[0, 0, 0], [19300, 0, .10], [44100, 2480, .12], [120100, 11600, .22], [230700, 35932, .24], [422850, 82048, .32], [531750, 116896, .35], [788000, 206583.5, .37]],
        single: [[0, 0, 0], [7500, 0, .10], [19900, 1240, .12], [57900, 5800, .22], [113200, 17966, .24], [209275, 41024, .32], [263725, 58448, .35], [648100, 192979.25, .37]],
        hoh: [[0, 0, 0], [15550, 0, .10], [33250, 1770, .12], [83000, 7740, .22], [121250, 16155, .24], [217300, 39207, .32], [271750, 56631, .35], [656150, 191171, .37]]
      },
      step2: {
        mfj: [[0, 0, 0], [16100, 0, .10], [28500, 1240, .12], [66500, 5800, .22], [121800, 17966, .24], [217875, 41024, .32], [272325, 58448, .35], [400450, 103291.75, .37]],
        single: [[0, 0, 0], [8050, 0, .10], [14250, 620, .12], [33250, 2900, .22], [60900, 8983, .24], [108938, 20512, .32], [136163, 29224, .35], [328350, 96489.63, .37]],
        hoh: [[0, 0, 0], [12075, 0, .10], [20925, 885, .12], [45800, 3870, .22], [64925, 8077.5, .24], [112950, 19603.5, .32], [140175, 28315.5, .35], [332375, 95585.5, .37]]
      }
    },
    2027: {
      ss: 192300, line1g: { mfj: 12900, other: 8600 },
      std: {
        mfj: [[0, 0, 0], [20300, 0, .10], [45900, 2560, .12], [124350, 11974, .22], [238550, 37098, .24], [436950, 84714, .32], [549400, 120698, .35], [813950, 213290.5, .37]],
        single: [[0, 0, 0], [8000, 0, .10], [20800, 1280, .12], [60025, 5987, .22], [117125, 18549, .24], [216325, 42357, .32], [272550, 60349, .35], [669375, 199237.75, .37]],
        hoh: [[0, 0, 0], [16325, 0, .10], [34575, 1825, .12], [85975, 7993, .22], [125425, 16672, .24], [224625, 40480, .32], [280875, 58480, .35], [677675, 197360, .37]]
      },
      step2: {
        mfj: [[0, 0, 0], [16600, 0, .10], [29400, 1280, .12], [68625, 5987, .22], [125725, 18549, .24], [224925, 42357, .32], [281150, 60349, .35], [413425, 106645.25, .37]],
        single: [[0, 0, 0], [8300, 0, .10], [14700, 640, .12], [34313, 2993.5, .22], [62863, 9274.5, .24], [112463, 21178.5, .32], [140575, 30174.5, .35], [338988, 99618.88, .37]],
        hoh: [[0, 0, 0], [12463, 0, .10], [21588, 912.5, .12], [47288, 3996.5, .22], [67013, 8336, .24], [116613, 20240, .32], [144738, 29240, .35], [343138, 98680, .37]]
      }
    }
  };
  // CA Method B annual: [over, plus, rate]
  var CA = {
    2026: {
      lie: { low: 18896, high: 37791 }, std: { low: 5706, high: 11412 }, est: 1000, credit: 168.30, sdi: .013,
      single: [[0, 0, .011], [11079, 121.87, .022], [26264, 455.94, .044], [41452, 1124.21, .066], [57542, 2186.15, .088], [72724, 3522.17, .1023], [371479, 34084.81, .1133], [445771, 42502.09, .1243], [742953, 79441.81, .1353], [1000000, 114220.27, .1463]],
      married: [[0, 0, .011], [22158, 243.74, .022], [52528, 911.88, .044], [82904, 2248.42, .066], [115084, 4372.30, .088], [145448, 7044.33, .1023], [742958, 68169.60, .1133], [891542, 85004.17, .1243], [1000000, 98485.50, .1353], [1485906, 164228.58, .1463]],
      hoh: [[0, 0, .011], [22173, 243.90, .022], [52530, 911.75, .044], [67716, 1579.93, .066], [83805, 2641.80, .088], [98990, 3978.08, .1023], [505208, 45534.18, .1133], [606251, 56982.35, .1243], [1000000, 105925.35, .1353], [1010417, 107334.77, .1463]]
    },
    2027: {
      lie: { low: 19528, high: 39056 }, std: { low: 5900, high: 11800 }, est: 1000, credit: 173.80, sdi: .014,
      single: [[0, 0, .011], [11456, 126.02, .022], [27157, 471.44, .044], [42861, 1162.42, .066], [59498, 2260.46, .088], [75197, 3641.97, .1023], [384109, 35243.67, .1133], [460927, 43947.15, .1243], [768213, 82142.80, .1353], [1000000, 113503.58, .1463]],
      married: [[0, 0, .011], [22912, 252.03, .022], [54314, 942.87, .044], [85722, 2324.82, .066], [118996, 4520.90, .088], [150394, 7283.92, .1023], [768218, 70487.32, .1133], [921854, 87894.28, .1243], [1000000, 97607.83, .1353], [1536426, 170186.27, .1463]],
      hoh: [[0, 0, .011], [22927, 252.20, .022], [54316, 942.76, .044], [70018, 1633.65, .066], [86654, 2731.63, .088], [102356, 4113.41, .1023], [522385, 47082.38, .1133], [626864, 58919.85, .1243], [1000000, 105300.65, .1353], [1034000, 109900.85, .1463]]
    }
  };
  var GA = { 2026: { rate: .0499, std: { mfj1: 30000, other: 15000 }, dep: 5000, official: true } };
  GA[2027] = { rate: GA[2026].rate, std: GA[2026].std, dep: GA[2026].dep, official: false };
  var WA = { 2026: { pfml: .0113, eeShare: .7143, cares: .0058 }, 2027: { pfml: .012, eeShare: .707, cares: .0058 } };

  function bracketFed(rows, x) { var r = rows[0]; for (var i = 0; i < rows.length; i++) if (x >= rows[i][0]) r = rows[i]; return r[1] + (x - r[0]) * r[2]; }
  function bracketCA(rows, x) { var r = rows[0]; for (var i = 0; i < rows.length; i++) if (x > rows[i][0]) r = rows[i]; return r[1] + (x - r[0]) * r[2]; }
  var r2 = function (v) { return Math.round(v * 100) / 100; };

  /* p: {year, periods, grossPer, pre401kPer, pre125Per, fed:{status:'single'|'mfj'|'hoh', step2, step3, step4a, step4b, step4c},
         state:'NV'|'CA'|'TX'|'WA'|'GA', ca:{status:'single'|'married'|'hoh', allow, est}, ga:{status:'single'|'mfj1'|'mfj2'|'mfs'|'hoh', deps}} */
  function paycheck(p) {
    var y = FED[p.year] ? p.year : 2026, F = FED[y], n = p.periods;
    var tips = Math.max(0, +p.tipsPer || 0);
    var gross = Math.max(0, p.grossPer), k401 = Math.min(gross, Math.max(0, p.pre401kPer || 0));
    var s125 = Math.min(gross - k401, Math.max(0, p.pre125Per || 0));
    var fitWages = gross - k401 - s125 + tips, ficaWages = gross - s125 + tips;
    var out = { year: y, lines: [], gross: gross, pre: k401 + s125, tips: tips };
    // Federal income tax: Pub 15-T Worksheet 1A
    var fd = p.fed || {}, st = fd.status || 'single';
    var line1e = fitWages * n + (+fd.step4a || 0);
    var line1g = fd.step2 ? 0 : (st === 'mfj' ? F.line1g.mfj : F.line1g.other);
    var adj = Math.max(0, line1e - ((+fd.step4b || 0) + line1g));
    var tent = bracketFed((fd.step2 ? F.step2 : F.std)[st], adj) / n;
    var fit = Math.max(0, tent - (+fd.step3 || 0) / n) + (+fd.step4c || 0);
    out.fit = r2(fit);
    // FICA, assuming the same pay every period
    var annual = ficaWages * n;
    out.ss = r2(Math.min(annual, F.ss) * .062 / n);
    out.med = r2((annual * .0145 + Math.max(0, annual - 200000) * .009) / n);
    out.addlMed = annual > 200000;
    // State
    out.sit = 0; out.sdi = 0; out.pfml = 0; out.cares = 0; out.stateNote = '';
    if (p.state === 'CA') {
      var C = CA[y], c = p.ca || {}, cs = c.status || 'single', allow = Math.max(0, Math.round(+c.allow || 0)), est = Math.max(0, Math.round(+c.est || 0));
      var high = cs === 'hoh' || (cs === 'married' && allow >= 2);
      var aw = fitWages * n, tax = 0;
      if (aw > (high ? C.lie.high : C.lie.low)) {
        var ti = Math.max(0, aw - est * C.est - (high ? C.std.high : C.std.low));
        tax = Math.max(0, bracketCA(C[cs], ti) - allow * C.credit);
      }
      out.sit = r2(tax / n); out.sdi = r2(ficaWages * C.sdi);
    } else if (p.state === 'GA') {
      var G = GA[y], ga = p.ga || {}, gs = ga.status || 'single';
      var gstd = gs === 'mfj1' ? G.std.mfj1 : G.std.other;
      var gti = Math.max(0, fitWages * n - gstd - Math.max(0, Math.round(+ga.deps || 0)) * G.dep);
      out.sit = r2(gti * G.rate / n); out.gaOfficial = G.official;
    } else if (p.state === 'WA') {
      var Wd = WA[y];
      out.pfml = r2(Math.min(gross * n, F.ss) * Wd.pfml * Wd.eeShare / n);  // tips excluded
      out.cares = r2(gross * Wd.cares);
    }
    out.taxes = r2(out.fit + out.ss + out.med + out.sit + out.sdi + out.pfml + out.cares);
    out.net = r2(gross - k401 - s125 - out.taxes);      // amount of the check (tips already in hand are not in it)
    out.takeHome = r2(out.net + tips);
    return out;
  }
  // smallest gross pay per period whose check (net) reaches the target
  function grossUp(p, targetNet) {
    if (targetNet <= 0) return 0;
    var lo = 0, hi = Math.max(100, targetNet * 3);
    while (paycheck(Object.assign({}, p, { grossPer: hi })).net < targetNet && hi < 1e8) hi *= 2;
    for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (paycheck(Object.assign({}, p, { grossPer: m })).net >= targetNet) hi = m; else lo = m; }
    var g = Math.ceil(hi * 100) / 100;
    while (paycheck(Object.assign({}, p, { grossPer: g })).net < targetNet) g = Math.round((g + 0.01) * 100) / 100;
    while (g >= 0.01 && paycheck(Object.assign({}, p, { grossPer: g - 0.01 })).net >= targetNet) g = Math.round((g - 0.01) * 100) / 100;  // per-line rounding can leave a cent of slack
    return g;
  }
  var SUPP = { fed: .22, fedOver1m: .37, CA: .1023, CAother: .066, GA: .0499 };  // CA: 10.23% bonuses, 6.6% other supplemental (DE 231PS)
  /* bonus paid in its own check (flat) or added to a regular check (aggregate). p as paycheck() plus regPer and amount. */
  function bonus(p) {
    var y = FED[p.year] ? p.year : 2026, F = FED[y], A = Math.max(0, p.amount), out = { year: y, amount: A, method: p.method };
    if (p.method === 'aggregate') {
      var base = paycheck(Object.assign({}, p, { grossPer: p.regPer, tipsPer: 0 })), all = paycheck(Object.assign({}, p, { grossPer: p.regPer + A, tipsPer: 0 }));
      out.fit = r2(Math.max(0, all.fit - base.fit)); out.sit = r2(Math.max(0, all.sit - base.sit));
    } else {
      out.fit = r2(Math.min(A, 1e6) * SUPP.fed + Math.max(0, A - 1e6) * SUPP.fedOver1m);
      out.sit = r2(A * ((p.kind === 'other' && p.state === 'CA') ? SUPP.CAother : (SUPP[p.state] || 0)));
    }
    // Social Security stops at the wage base and Additional Medicare starts at $200,000, counting this year's regular pay
    var reg = Math.max(0, (+p.regPer || 0) * (+p.periods || 0));
    out.ss = r2(Math.max(0, Math.min(reg + A, F.ss) - Math.min(reg, F.ss)) * .062);
    out.med = r2(A * .0145 + (Math.max(0, reg + A - 200000) - Math.max(0, reg - 200000)) * .009);
    out.sdi = p.state === 'CA' ? r2(A * CA[y].sdi) : 0;
    out.pfml = p.state === 'WA' ? r2(Math.max(0, Math.min(reg + A, F.ss) - Math.min(reg, F.ss)) * WA[y].pfml * WA[y].eeShare) : 0;
    out.cares = p.state === 'WA' ? r2(A * WA[y].cares) : 0;
    out.taxes = r2(out.fit + out.sit + out.ss + out.med + out.sdi + out.pfml + out.cares);
    out.net = r2(A - out.taxes);
    if (p.state === 'GA') out.gaOfficial = GA[y].official;
    return out;
  }
  function bonusGrossUp(p, targetNet) {
    if (targetNet <= 0) return 0;
    var lo = 0, hi = targetNet * 3;
    while (bonus(Object.assign({}, p, { amount: hi })).net < targetNet && hi < 1e9) hi *= 2;
    for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (bonus(Object.assign({}, p, { amount: m })).net >= targetNet) hi = m; else lo = m; }
    var g = Math.ceil(hi * 100) / 100;
    while (bonus(Object.assign({}, p, { amount: g })).net < targetNet) g = Math.round((g + 0.01) * 100) / 100;
    while (g >= 0.01 && bonus(Object.assign({}, p, { amount: g - 0.01 })).net >= targetNet) g = Math.round((g - 0.01) * 100) / 100;
    return g;
  }
  g.PayTax = { paycheck: paycheck, grossUp: grossUp, bonus: bonus, bonusGrossUp: bonusGrossUp, SUPP: SUPP, FED: FED, CA: CA, GA: GA, WA: WA, years: [2026, 2027] };
})(typeof window !== 'undefined' ? window : globalThis);
