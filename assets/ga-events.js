(() => {
  const SHOPS = {
    brightcellplanstudio: 'BrightCellPlanStudio',
    spoonfulofcalmstudio: 'SpoonfulOfCalmStudio'
  };

  function hostOf(url) {
    return url.hostname.replace(/^www\./i, '').toLowerCase();
  }

  function isEtsy(url) {
    const host = hostOf(url);
    return host === 'etsy.com' || host.endsWith('.etsy.com') || host === 'etsy.me' || host.endsWith('.etsy.me');
  }

  function isStripe(url) {
    return hostOf(url) === 'buy.stripe.com';
  }

  // Buy Now links go through the site's own /go/<slug>/ hand-off page, which then opens Stripe checkout.
  function isGo(url) {
    return url.origin === location.origin && /\/go\/[^/]+\/?$/.test(url.pathname);
  }

  function shopFromLink(url) {
    const match = url.pathname.match(/\/shop\/([^/?#]+)/i);
    if (!match) return '';
    const key = decodeURIComponent(match[1]).toLowerCase();
    return SHOPS[key] || '';
  }

  function shopFromPage() {
    const nodes = document.querySelectorAll('script[type="application/ld+json"]');
    for (const node of nodes) {
      let data;
      try { data = JSON.parse(node.textContent); } catch (e) { continue; }
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        const name = item && item.brand && item.brand.name;
        if (name === 'BrightCellPlanStudio' || name === 'SpoonfulOfCalmStudio') return name;
      }
    }
    return '';
  }

  function slugFrom(el) {
    const marked = el.closest('[data-product-slug]');
    if (marked) return marked.getAttribute('data-product-slug') || '';
    const sources = [location.pathname];
    const card = el.closest('a.card[href], a[href*="/p/"]');
    if (card) sources.unshift(card.getAttribute('href') || '');
    for (const source of sources) {
      const match = String(source).match(/\/p\/([^/?#]+)\/?/);
      if (match) return decodeURIComponent(match[1]);
    }
    return '';
  }

  function priceValue(el) {
    const scope = el.closest('.pinfo, .card') || document;
    const node = scope.querySelector('.bigprice, .price');
    if (!node) return null;
    const dp = node.getAttribute && node.getAttribute('data-price');
    const tc = node.cloneNode(true); tc.querySelectorAll('s, .sale-tag').forEach((x) => x.remove());
    const match = (dp || tc.textContent).replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    if (!match) return null;
    const value = Number(match[1]);
    return Number.isFinite(value) ? value : null;
  }

  function cookie(name) {
    const m = document.cookie.match(new RegExp('(?:^|;\\s*)' + name.replace(/[.$?*|{}()[\]\\/+^]/g, '\\$&') + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }

  // GA browser id for the server-side purchase event: "ga-<rand>-<ts>[-s<sessionId>]" (Stripe allows letters,
  // digits, dashes, underscores). The delivery Worker turns it back into the GA client_id after payment.
  function gaRef() {
    const m = cookie('_ga').match(/^GA\d\.\d+\.(\d+)\.(\d+)$/);
    if (!m) return '';
    let ref = 'ga-' + m[1] + '-' + m[2];
    const g = cookie('_ga_0G337QF6YX');
    const sm = g.match(/^GS1\.\d+\.(\d+)\./) || g.match(/^GS2\.\d+\.s(\d+)/);
    if (sm) ref += '-s' + sm[1];
    return ref;
  }

  function tagStripeLink(link, url) {
    try {
      if (url.searchParams.has('client_reference_id')) return;
      const ref = gaRef();
      if (!ref) return;
      url.searchParams.set('client_reference_id', ref);
      link.href = url.href;
    } catch (e) {}
  }

  function send(name, params) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', name, params);
  }

  // Product facts for GA4 ecommerce items. Only values that are on the page are used; nothing is invented.
  function pageProduct() {
    const nodes = document.querySelectorAll('script[type="application/ld+json"]');
    for (const node of nodes) {
      let data;
      try { data = JSON.parse(node.textContent); } catch (e) { continue; }
      const list = Array.isArray(data) ? data : [data];
      for (const item of list) if (item && item['@type'] === 'Product') return item;
    }
    return null;
  }

  function checkoutItem(el, slug, value, shop) {
    const prod = pageProduct();
    // item_id is the product slug, the same id the server-side purchase event uses, so funnel reports line up.
    const item = { item_id: String(slug || ''), quantity: 1 };
    if (prod && prod.name) item.item_name = String(prod.name);
    if (shop) item.item_brand = shop;
    if (prod && prod.category) item.item_category = String(prod.category);
    if (value != null) item.price = value;
    return item;
  }

  document.addEventListener('click', (ev) => {
    const link = ev.target && ev.target.closest && ev.target.closest('a[href]');
    if (!link) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (e) { return; }
    const etsy = isEtsy(url);
    const stripe = isStripe(url) || isGo(url);
    if (!etsy && !stripe) return;
    const params = {
      product_slug: slugFrom(link),
      shop: shopFromLink(url) || shopFromPage(),
      page_path: location.pathname,
      link_url: url.href,
      transport_type: 'beacon'
    };
    if (stripe) {
      const value = priceValue(link);
      if (value != null) {
        params.value = value;
        params.currency = 'USD';
      }
      send('buy_click', params);
      // buy_now_click (was begin_checkout until Dec 15, 2026): a real person pressed Buy Now. It is a click, not a loaded
      // checkout page, so it no longer uses GA4's begin_checkout name. Skipped for scripted clicks and automated browsers.
      if (ev.isTrusted !== false && navigator.webdriver !== true && params.product_slug) {
        const co = { items: [checkoutItem(link, params.product_slug, value, params.shop)], transport_type: 'beacon' };
        if (value != null) { co.value = value; co.currency = 'USD'; }
        send('buy_now_click', co);
      }
      tagStripeLink(link, url);
    } else {
      send('etsy_click', params);
    }
  }, true);

  const reported = new WeakSet();
  function reportLead(form) {
    if (!form || reported.has(form) || !form.classList.contains('done')) return;
    reported.add(form);
    send('generate_lead', {
      form_location: form.closest('footer') ? 'footer' : (form.closest('#join') ? 'signup' : 'page'),
      page_path: location.pathname,
      transport_type: 'beacon'
    });
  }

  document.addEventListener('submit', (ev) => {
    const form = ev.target;
    if (!form || !form.classList || !form.classList.contains('su2-form')) return;
    const watch = new MutationObserver(() => {
      if (!form.classList.contains('done')) return;
      watch.disconnect();
      reportLead(form);
    });
    watch.observe(form, { attributes: true, attributeFilter: ['class'] });
  }, true);
})();
