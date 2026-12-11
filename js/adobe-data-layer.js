/*!
 * adobe-data-layer.js
 * Adobe Client Data Layer (adobeDataLayer) for WonderLand / IntraBuy.
 *
 * Load this in <head> BEFORE the Adobe Launch script
 * (assets.adobedtm.com/.../launch-*.min.js) so the layer exists when Launch starts.
 * It coexists with the existing GTM dataLayer and legacy digitalData object.
 */
(function (w, d) {
  'use strict';

  // 1. Create the queue (safe if Launch/ACDL extension already created it)
  w.adobeDataLayer = w.adobeDataLayer || [];

  var SITE = 'Intrabuy'; // matches the existing digitalData pageName prefix

  // ---------- Page classification (by file name) ----------
  function currentPage() {
    var file = decodeURIComponent(w.location.pathname.split('/').pop() || 'index.html');
    return file.replace(/\.html?$/i, '') || 'index';
  }

  // First matching rule wins. Edit this table if a page is categorised wrongly.
  var RULES = [
    { re: /^index/,                          type: 'home page' },
    { re: /^home_tv$/,                       type: 'category page', category: 'Televisions' },
    { re: /^home_mobiles$/,                  type: 'category page', category: 'Mobiles' },
    { re: /^home_cameras$/,                  type: 'category page', category: 'Cameras' },
    { re: /^home_laptops$/,                  type: 'category page', category: 'Laptops' },
    { re: /^home_audio accessories$/,        type: 'category page', category: 'Audio Accessories' },
    { re: /^home_other accessories$/,        type: 'category page', category: 'Other Accessories' },
    { re: /^home_tv_(qled|led)\d+$/,         type: 'product page',  category: 'Televisions' },
    { re: /^home_mobile_/,                   type: 'product page',  category: 'Mobiles' },
    { re: /^home_camera_/,                   type: 'product page',  category: 'Cameras' },
    { re: /^home_laptop_/,                   type: 'product page',  category: 'Laptops' },
    { re: /^home_(audio|headphone)\d+$/,     type: 'product page',  category: 'Audio Accessories' },
    { re: /^home_(charger|hd)\d+$/,          type: 'product page',  category: 'Other Accessories' },
    { re: /^viewcart/,                       type: 'cart page' },
    { re: /^checkout/,                       type: 'checkout page' },
    { re: /^thankyou/,                       type: 'confirmation page' }
  ];

  function classify(file) {
    var key = file.toLowerCase();
    for (var i = 0; i < RULES.length; i++) {
      if (RULES[i].re.test(key)) return RULES[i];
    }
    return { type: 'other' };
  }

  // ---------- User state (same localStorage keys the site already uses) ----------
  function ls(key) {
    try { return w.localStorage.getItem(key); } catch (e) { return null; }
  }

  function userState() {
    var crm = ls('userCRMId');
    if (crm !== null) {
      return {
        loginStatus: ls('loginStatus'),
        userType: ls('userType'),
        crmID: crm
      };
    }
    return { loginStatus: 'Not Logged In', userType: 'Anonymous' };
  }

  // ---------- Public helper for custom events ----------
  // adlTrack('addToCart', { product: {...} })
  w.adlTrack = function (eventName, data) {
    var payload = { event: eventName };
    if (data) {
      for (var k in data) {
        if (Object.prototype.hasOwnProperty.call(data, k)) payload[k] = data[k];
      }
    }
    w.adobeDataLayer.push(payload);
  };

  // ---------- Page state: pushed immediately ----------
  var file = currentPage();
  var info = classify(file);
  var pageName = SITE + ':' + file.replace(/^home_/i, '').replace(/_/g, ':');

  w.adobeDataLayer.push({
    page: {
      pageName: pageName,
      siteSection: info.category ? SITE + ':' + info.category : pageName,
      pageType: info.type,
      url: w.location.href,
      title: d.title || ''
    },
    user: userState()
  });

  // ---------- Product state + pageView event: pushed once the DOM is ready ----------
  function onReady() {
    if (info.type === 'product page') {
      var h1 = d.querySelector('h1, h2');
      w.adobeDataLayer.push({
        product: {
          id: file,
          name: h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : d.title,
          category: info.category
        }
      });
    }

    if (info.type === 'confirmation page') {
      w.adobeDataLayer.push({ event: 'purchaseConfirmation' });
    }

    w.adobeDataLayer.push({
      event: 'pageView',
      eventInfo: { pageName: pageName, pageType: info.type }
    });
  }

  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }

  // ---------- Optional declarative click tracking ----------
  // <button data-adl-event="addToCart" data-adl-name="Samsung QLED 55">Add to cart</button>
  d.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-adl-event]') : null;
    if (!el) return;
    w.adlTrack(el.getAttribute('data-adl-event'), {
      eventInfo: { name: el.getAttribute('data-adl-name') || el.textContent.trim() }
    });
  });
})(window, document);
