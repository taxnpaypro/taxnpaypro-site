/* Live paycheck calculator on the homepage. Taxes come from PayTax (js/paytax.js), the same engine as /paycheck.
   Fixed here: W-4 Single with nothing added (CA DE 4 with one allowance), hourly pay, no pre-tax deductions. */
(function(){
"use strict";
var $ = function(i){ return document.getElementById(i); }, lang = document.documentElement.lang === "en" ? "en" : "ko";
var S = { st: "CA", rate: 24, hrs: 40, freq: 26 }, MAX = { rate: 1000, hrs: 100 };
var ST = { NV: ["네바다", "Nevada"], CA: ["캘리포니아", "California"], TX: ["텍사스", "Texas"], WA: ["워싱턴", "Washington"], GA: ["조지아", "Georgia"] };
var FQ = { 52: ["주급", "weekly"], 26: ["2주 급여", "biweekly"], 24: ["월 2회 급여", "semimonthly"], 12: ["월급", "monthly"] };
var YEAR = Math.min(2027, Math.max(2026, new Date().getFullYear()));
function T(k, e){ return lang === "en" ? e : k; }
function f(n){ return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function put(id, ko, en){ var e = $(id); e.dataset.ko = ko; e.dataset.en = en; e.textContent = T(ko, en); }
function draw(){
  var ot = Math.max(0, S.hrs - 40), reg = Math.min(40, S.hrs), gross = S.rate * (reg + 1.5 * ot) * 52 / S.freq;
  var r = PayTax.paycheck({ year: YEAR, periods: S.freq, grossPer: gross, pre401kPer: 0, pre125Per: 0, tipsPer: 0, state: S.st,
    fed: { status: "single", step2: false, step3: 0, step4a: 0, step4b: 0, step4c: 0 }, ca: { status: "single", allow: 1, est: 0 }, ga: { status: "single", deps: 0 } });
  var parts = [
    [T("실수령액", "Take-home"), r.net, "#2A7F8F"],
    [T("연방 소득세", "Federal income tax"), r.fit, "light-dark(#14202E,#7C93AD)"], ["Social Security", r.ss, "#8A6512"], ["Medicare", r.med, "#B8903A"],
    [T(ST[S.st][0] + " 소득세", ST[S.st][1] + " income tax"), r.sit, "#5D7A99"], ["CA SDI", r.sdi, "#A9B8C8"],
    [T("WA 유급휴가 보험", "WA Paid Leave"), r.pfml, "#5D7A99"], ["WA Cares", r.cares, "#A9B8C8"]].filter(function(x, i){ return i < 4 || x[1] > 0; });
  var pc = gross > 0 ? " (" + (r.taxes / gross * 100).toFixed(1) + "%)" : "", y = S.st === "GA" && r.gaOfficial === false ? 1 : 0;
  put("hc-l", ST[S.st][0] + " · " + YEAR + "년 · " + FQ[S.freq][0] + " 실수령액" + (y ? " (주 세율은 2026년)" : ""), ST[S.st][1] + " · " + YEAR + " · take-home pay, " + FQ[S.freq][1] + (y ? " (2026 state rate)" : ""));
  $("hc-n").textContent = f(r.net);
  put("hc-s", "총급여 " + f(gross) + " − 세금 " + f(r.taxes) + pc, "Gross " + f(gross) + " − taxes " + f(r.taxes) + pc);
  var b = $("hc-b"), g = $("hc-g"); b.textContent = ""; g.textContent = "";
  parts.forEach(function(x){
    if (x[1] > 0) { var i = document.createElement("i"); i.style.width = x[1] / Math.max(gross, .01) * 100 + "%"; i.style.background = x[2]; b.appendChild(i); }
    var li = document.createElement("li"), v = document.createElement("b"); li.style.setProperty("--c", x[2]); v.textContent = f(x[1]);
    li.appendChild(document.createTextNode(x[0] + " ")); li.appendChild(v); g.appendChild(li);
  });
  document.querySelectorAll("#hc-st button").forEach(function(x){ x.setAttribute("aria-pressed", x.dataset.st === S.st ? "true" : "false"); });
  $("hc-st").setAttribute("aria-label", T("주 선택", "State"));
  $("hc-go").href = "/paycheck?st=" + S.st + "&rate=" + S.rate + "&hrs=" + reg + "&oth=" + ot + "&freq=" + S.freq + "&year=" + YEAR + "&ptype=h&mode=p&fst=single&cast=single&caal=1&gast=single";
}
$("hc-st").addEventListener("click", function(e){ var x = e.target.closest("button"); if (x) { S.st = x.dataset.st; draw(); } });
["rate", "hrs"].forEach(function(k){
  var i = $("hc-" + k);
  i.addEventListener("input", function(){ var v = parseFloat(i.value.replace(/[^\d.]/g, "")); S[k] = isFinite(v) ? Math.min(MAX[k], v) : 0; draw(); });
  i.addEventListener("focus", function(){ i.select(); });
  i.addEventListener("blur", function(){ i.value = S[k]; });
});
$("hc-freq").addEventListener("change", function(){ S.freq = +this.value; draw(); });
window.homeCalc = function(l){ lang = l; draw(); };
$("hc-rate").value = S.rate; $("hc-hrs").value = S.hrs; $("hc-freq").value = S.freq;
draw();
})();
