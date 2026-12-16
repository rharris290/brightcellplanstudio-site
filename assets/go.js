/* Buy Now goes to /go/<slug>/ (kept out of search engines by robots.txt). A real click is remembered for 10 minutes
   so that page opens Stripe checkout right away; scripted clicks and automated browsers are ignored (they get a button). */
(function () {
  function mark(ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a.buynow[href]');
    if (!a || ev.isTrusted === false || navigator.webdriver === true) return;
    var m = (a.getAttribute('href') || '').match(/\/go\/([a-z0-9-]+)\/?/i);
    if (!m) return;
    try { localStorage.setItem('bc_go', m[1] + '|' + Date.now()); } catch (e) {}
  }
  document.addEventListener('click', mark, true);
  document.addEventListener('auxclick', mark, true);
})();
