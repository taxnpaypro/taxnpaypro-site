/* Keep short tokens on one line: dates (2026-12-31, 12/31/2026), form numbers (W-4, 1099-NEC, G-4)
   and Korean "word(...)" / ")particle" pairs such as 원천징수(G-4) or 15)로.
   Only adds <span class="nw"> around text; the text itself (and what people copy) does not change.
   Runs again when the language toggle or a calculator rewrites text. */
(function () {
  var RE = /\b(?:SEP|SIMPLE)-IRA\b|\b[CS]-[Cc]orp(?:oration)?s?\b|[\uac00-\ud7a3]{1,10}\([^\s()<]{1,10}\)?[\uac00-\ud7a3]{0,8}|[^\s(>]{1,12}\)[\uac00-\ud7a3]{1,8}|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b(?=[A-Z0-9-]*\d)(?=[A-Z0-9-]*[A-Z0-9]-[A-Z0-9])[A-Z0-9]+(?:-[A-Z0-9]+)+(?![A-Za-z0-9])/g;
  var SKIP = 'script,style,code,pre,textarea,input,select,option,.code,.mono,.nw,.nb,svg';
  function wrap(root) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = tw.nextNode())) {
      var p = n.parentElement;
      if (!p || p.closest(SKIP)) continue;
      RE.lastIndex = 0;
      if (RE.test(n.nodeValue)) list.push(n);
    }
    list.forEach(function (node) {
      var t = node.nodeValue, frag = document.createDocumentFragment(), last = 0, m;
      RE.lastIndex = 0;
      while ((m = RE.exec(t))) {
        if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
        var s = document.createElement('span'); s.className = 'nw'; s.textContent = m[0];
        frag.appendChild(s); last = m.index + m[0].length;
      }
      if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  var busy = false, queued = false;
  function run() {
    queued = false; busy = true;
    try { wrap(document.body); } finally { busy = false; }
  }
  function start() {
    run();
    new MutationObserver(function () {
      if (busy || queued) return;
      queued = true; (window.requestAnimationFrame || setTimeout)(run);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
