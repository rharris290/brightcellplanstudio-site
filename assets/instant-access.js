/* Instant Access on the thank-you page. The Worker only returns files for a Stripe-verified paid order. */
(function () {
  var API = 'https://brightcell-delivery.brightcellplanstudio.workers.dev/instant/';
  var box = document.getElementById('ia');
  if (!box) return;
  var sid = '';
  try { sid = sessionStorage.getItem('bc_cs') || ''; } catch (e) {}
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(sid)) return; // no session: keep the email message only
  var lead = document.getElementById('ia-lead');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function show(html) { box.innerHTML = html; box.hidden = false; }
  var help = 'Need a hand? Email <a href="mailto:brightcellplanners@gmail.com">brightcellplanners@gmail.com</a> and I&#39;ll help right away.';
  show('<div class="ia-card"><p class="ia-wait"><span class="ia-spin" aria-hidden="true"></span> Confirming your payment and getting your Instant Access files ready…</p></div>');
  if (lead) lead.hidden = true;
  var tries = 0, started = Date.now();
  function fallback(msg) {
    show('<div class="ia-card"><h2>Your private link is on its way</h2><p>' + msg + '</p><p>' + help + '</p></div>');
  }
  function render(j) {
    var until = '';
    try { until = new Date(j.expires_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); } catch (e) {}
    var rows = (j.files || []).map(function (f) {
      return '<li><span class="ia-f"><b>' + esc(f.name) + '</b><small>' + esc(f.size) + '</small></span><span class="ia-b"><a class="btn ia-sm ia-ghost" href="' + esc(f.open) + '" target="_blank" rel="noopener noreferrer">Open</a><a class="btn ia-sm" href="' + esc(f.save) + '" rel="noreferrer">Save file</a></span></li>';
    }).join('');
    show('<div class="ia-card"><span class="ia-tag">Instant Access</span><h2>' + esc(j.product) + '</h2>' +
      '<p>Your files are ready now. Save each one to your device or cloud storage so you always have it.</p>' +
      '<ul class="ia-list">' + rows + '</ul>' +
      '<p><a class="btn" href="' + esc(j.page) + '" target="_blank" rel="noopener noreferrer">Open your Instant Access page</a></p>' +
      '<p class="ia-note">We also emailed this private link to you from orders@brightcellplanstudio.com' + (until ? ', and it works until ' + esc(until) : '') + '. Please keep it to yourself; it is for your personal use.</p><p class="ia-note">Need it again later? Use <a href="https://brightcell-delivery.brightcellplanstudio.workers.dev/my-orders" rel="noopener">My orders</a> and we will email you a private sign-in link.</p></div>');
  }
  function poll() {
    tries++;
    fetch(API + encodeURIComponent(sid), { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.status === 'ready') return render(j);
        if (j.status === 'pending') {
          if (Date.now() - started < 90000) return setTimeout(poll, tries < 10 ? 2000 : 5000);
          return fallback('Your payment is still being confirmed. As soon as it is, your private link will arrive by email from orders@brightcellplanstudio.com. You can also refresh this page in a minute. Not there in 10 minutes? Check your spam folder.');
        }
        if (j.status === 'custom') { show('<div class="ia-card"><h2>Your custom order is confirmed</h2><p>Check your inbox for an email from orders@brightcellplanstudio.com, then reply to it with your project details so I can get started.</p><p>' + help + '</p></div>'); return; }
        if (j.status === 'preparing') return fallback('Your files for <b>' + esc(j.product) + '</b> are being prepared. I&#39;ll email your private link from orders@brightcellplanstudio.com as soon as they&#39;re ready.');
        if (j.status === 'closed') { show('<div class="ia-card"><h2>Access for this order is closed</h2><p>' + help + '</p></div>'); return; }
        return fallback('Check your inbox for an email from orders@brightcellplanstudio.com with a private link to your files. Not there in 10 minutes? Check your spam folder.');
      })
      .catch(function () {
        if (tries < 6) return setTimeout(poll, 3000);
        fallback('Check your inbox for an email from orders@brightcellplanstudio.com with a private link to your files. Not there in 10 minutes? Check your spam folder.');
      });
  }
  poll();
})();
