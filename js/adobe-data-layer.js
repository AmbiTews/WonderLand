/*!
 * adobe-data-layer.js
 * Adobe Client Data Layer (adobeDataLayer) for WonderLand / IntraBuy.
 *
 * Pushes ONE "page load" event per page, shaped like:
 *   {
 *     event: "page load",
 *     event_detail: "homepage",
 *     page: { info: { page_name, page_type, section, sub_section, ... } },
 *     user: { attributes: { is_logged_in, ... } },
 *     product: { info: { ... } }      // product pages only
 *     cart:    { info: { ... } }      // cart / checkout / thank-you pages only
 *   }
 *
 * Load this in <head> BEFORE the Adobe Launch script so the layer exists
 * when Launch starts. Coexists with the GTM dataLayer and legacy digitalData.
 */
(function (w, d) {
  'use strict';

  // ---------- Site settings (edit as needed) ----------
  var CONFIG = {
    prefix: 'ib',        // page_name prefix, e.g. "ib:tv:qled2"
    legacyPrefix: 'Intrabuy', // matches the existing digitalData pageName style
    country: 'in',
    experience: 'web'
  };

  // 1. Create the queue (safe if Launch already created it)
  w.adobeDataLayer = w.adobeDataLayer || [];

  // ---------- Helpers ----------
  function ls(key) {
    try { return w.localStorage.getItem(key); } catch (e) { return null; }
  }
  function ss(key, val) {
    try {
      if (typeof val === 'undefined') return w.sessionStorage.getItem(key);
      w.sessionStorage.setItem(key, val);
    } catch (e) { /* storage blocked */ }
    return null;
  }
  function text(el) {
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function priceNumber(str) {
    var m = String(str || '').match(/[\d,]+(?:\.\d+)?/);
    return m ? parseFloat(m[0].replace(/,/g, '')) : 0;
  }

  // ---------- Page classification (by file name) ----------
  function fileName() {
    var p = decodeURIComponent(w.location.pathname.split('/').pop() || 'index.html');
    return p.replace(/\.html?$/i, '') || 'index';
  }

  function cat(section, slug) {
    return { type: 'category', section: section, sub: 'no-subsection', slug: slug || section };
  }
  function prod(section, sub, slug) {
    return { type: 'product', section: section, sub: sub || 'no-subsection', slug: slug };
  }

  function classify(file) {
    var k = file.toLowerCase(), m;

    if (/^index/.test(k))     return { type: 'homepage', section: 'home', sub: 'no-subsection', slug: 'homepage' };
    if (/^viewcart/.test(k))  return { type: 'cart', section: 'cart', sub: 'no-subsection', slug: 'cart' };
    if (/^checkout/.test(k))  return { type: 'checkout', section: 'checkout', sub: 'no-subsection', slug: 'checkout' };
    if (/^thankyou/.test(k))  return { type: 'confirmation', section: 'checkout', sub: 'confirmation', slug: 'confirmation' };

    // Category pages
    if ((m = k.match(/^home_(tv|mobiles|cameras|laptops)$/))) return cat(m[1]);
    if (k === 'home_audio accessories') return cat('audio-accessories');
    if (k === 'home_other accessories') return cat('other-accessories');

    // Product pages
    if ((m = k.match(/^home_tv_(qled|led)(\d+)$/)))            return prod('tv', m[1], 'tv:' + m[1] + m[2]);
    if ((m = k.match(/^home_mobile_mobile(\d+)$/)))            return prod('mobiles', 'mobile', 'mobiles:mobile' + m[1]);
    if ((m = k.match(/^home_camera_(camera|lens)(\d+)$/)))     return prod('cameras', m[1], 'cameras:' + m[1] + m[2]);
    if ((m = k.match(/^home_laptop_laptop(\d+)$/)))            return prod('laptops', 'laptop', 'laptops:laptop' + m[1]);
    if ((m = k.match(/^home_(audio|headphone)(\d+)$/)))        return prod('audio-accessories', m[1], 'audio:' + m[1] + m[2]);
    if ((m = k.match(/^home_(charger|hd)(\d+)$/)))             return prod('other-accessories', m[1], 'other:' + m[1] + m[2]);

    return { type: 'other', section: 'other', sub: 'no-subsection', slug: k };
  }

  // ---------- Pieces of the payload ----------
  function sysEnv() {
    var width = w.innerWidth || d.documentElement.clientWidth || 1024;
    return width < 768 ? 'mobile' : (width < 1024 ? 'tablet' : 'desktop');
  }

  function userAttributes() {
    var crm = ls('userCRMId');
    var loggedIn = crm !== null;
    var attrs = { is_logged_in: loggedIn ? 'authenticated' : 'unauthenticated' };
    if (loggedIn) {
      attrs.user_type = ls('userType') || 'Member';
      if (crm !== 'null' && crm !== '') attrs.crm_id = crm;
    }
    return attrs;
  }

  function productInfo(info) {
    // Existing inline digitalData (set a moment after page start) has id & brand.
    var pd = (w.digitalData && w.digitalData.productData) || {};
    var priceEl = d.getElementById('price');
    var img = d.getElementById('imgContainer');
    var name = text(d.getElementById('title')) || pd.productName || d.title;
    var out = {
      product_name: name,
      product_category: info.section,
      product_sub_category: info.sub,
      product_price: priceEl ? priceNumber(priceEl.textContent) : priceNumber(pd.price),
      currency: 'USD'
    };
    if (pd.id)    out.product_id = pd.id;
    if (pd.brand) out.product_brand = pd.brand;
    if (img && img.getAttribute('src')) out.product_image = img.getAttribute('src');
    return out;
  }

  function cartInfo() {
    var names = ls('cartItemName') || '';
    return {
      cart_total: priceNumber(ls('cartTotal')),
      cart_items: names,
      cart_item_count: names ? names.split(',').length : 0,
      currency: 'USD'
    };
  }

  // ---------- Public helper for custom events ----------
  // adlTrack('add to cart', { event_detail: 'TV', product: { info: {...} } })
  w.adlTrack = function (eventName, data) {
    var payload = { event: eventName };
    if (data) {
      for (var k in data) {
        if (Object.prototype.hasOwnProperty.call(data, k)) payload[k] = data[k];
      }
    }
    w.adobeDataLayer.push(payload);
  };

  // ---------- The "page load" push ----------
  var pushed = false;
  function pushPageLoad() {
    if (pushed) return;
    pushed = true;

    var file = fileName();
    var info = classify(file);
    var pageName = CONFIG.prefix + ':' + info.slug;

    // previous page (kept for the browsing session)
    var prev = {};
    try { prev = JSON.parse(ss('adl_prev') || '{}'); } catch (e) { prev = {}; }
    var prevName = prev.name || '';
    var prevUrl  = prev.url  || '';
    if (!prevUrl && d.referrer) {
      try { prevUrl = new URL(d.referrer).pathname; } catch (e) { prevUrl = ''; }
    }
    ss('adl_prev', JSON.stringify({ name: pageName, url: w.location.pathname }));

    var payload = {
      event: 'page load',
      event_detail: info.slug,
      page: {
        info: {
          page_name: pageName,
          page_url: w.location.pathname,
          page_type: info.type,
          previous_page_name: prevName,
          previous_page_url: prevUrl,
          section: info.section,
          sub_section: info.sub,
          country: CONFIG.country,
          language: (d.documentElement.lang || 'en').toLowerCase().split('-')[0],
          sys_env: sysEnv(),
          legacy_page_name: CONFIG.legacyPrefix + ':' + file,
          page_load_time: Math.round((w.performance ? w.performance.now() : 0) / 10) / 100,
          experience: CONFIG.experience
        }
      },
      user: { attributes: userAttributes() }
    };

    if (info.type === 'product') {
      payload.product = { info: productInfo(info) };
    }
    if (info.type === 'cart' || info.type === 'checkout' || info.type === 'confirmation') {
      payload.cart = { info: cartInfo() };
    }

    w.adobeDataLayer.push(payload);
  }

  // Wait for the full load so page_load_time and DOM values are real.
  if (d.readyState === 'complete') {
    pushPageLoad();
  } else {
    w.addEventListener('load', pushPageLoad);
  }

  // ---------- Optional declarative click tracking ----------
  // <button data-adl-event="add to cart" data-adl-detail="Samsung QLED 55">…</button>
  d.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-adl-event]') : null;
    if (!el) return;
    w.adlTrack(el.getAttribute('data-adl-event'), {
      event_detail: el.getAttribute('data-adl-detail') || text(el)
    });
  });
})(window, document);
