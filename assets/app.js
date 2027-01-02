(function(){
  'use strict';

  var K_LANG = 'sgt.lang';
  var K_ADD = 'sgt.addons';
  var K_PKG = 'sgt.pkg';
  var K_DIST = 'sgt.district';
  var K_PC = 'sgt.pc';
  var LANGS = ['en', 'zh', 'zhtw', 'ja', 'ko'];
  var LANG_LABEL = { en: ['EN', 'EN'], zh: ['简中', '簡'], zhtw: ['繁中', '繁'], ja: ['日本語', '日'], ko: ['한국어', '한'] };
  var LANG_NAME = { en: 'English', zh: '简体中文', zhtw: '繁體中文', ja: '日本語', ko: '한국어' };
  var LANG_TAG = { en: 'en', zh: 'zh-Hans', zhtw: 'zh-Hant', ja: 'ja', ko: 'ko' };
  /* language pages: / (EN) · /zh/ · /zh-hant/ · /ja/ · /ko/ — each loads its own dictionary; the others load on demand */
  var LANG_PATH = { en: '/', zh: '/zh/', zhtw: '/zh-hant/', ja: '/ja/', ko: '/ko/' };
  var LANG_FILE = { en: '/assets/i18n-en.js', zh: '/assets/i18n-zh.js', zhtw: '/assets/i18n-zhtw.js', ja: '/assets/i18n-ja.js', ko: '/assets/i18n-ko.js' };
  /* footer sitemap · one guide link per language (SEO guide pages published 2027-01-01) */
  var FTR_GUIDES = { en: ['/guides/', 'Guides'], ko: ['/guides/', '가이드'], ja: ['/ja/guides/seoul-personal-color-hairmake-studio-1day/', 'ガイド'], zhtw: ['/zh-hant/guides/seoul-personal-color-makeup-shoot-1day-booking/', '指南'], zh: ['/zh-hant/guides/seoul-personal-color-makeup-shoot-1day-booking/', '指南'] };
  var langPending = {};
  var K_REF = 'sgt.ref';
  var K_REF_EXP = 'sgt.ref.exp';
  var REF_TTL_MS = 30 * 24 * 60 * 60 * 1000; /* 30 days */
  var K_UTM = 'sgt.utm';

  /* ---------- Chinese / Japanese contact messengers · WeChat · LINE (2026-12-31) ----------
     One place to switch them on: put the confirmed ID inside the quotes and the matching button appears by itself.
       wechatId → Chinese visitors (zh / zh-Hant): WeChat button + ID copy pop-up
       lineId   → Japanese visitors (ja): LINE button (opens https://line.me/ti/p/~<id>)
     While a value is empty nothing is rendered anywhere — no dead or placeholder button on the live site. */
  var CONTACT_MESSENGERS = { wechatId: "Seoulglowtrip", lineId: "abcabcassd" };
  function cleanId(v){ return String(v == null ? '' : v).trim().replace(/^@/, ''); }
  function messengerFor(lang){
    var c = CONTACT_MESSENGERS || {};
    if (lang === 'zh' || lang === 'zhtw') { var wx = cleanId(c.wechatId); if (wx) return { kind: 'wechat', id: wx }; }
    if (lang === 'ja') { var ln = cleanId(c.lineId); if (ln) return { kind: 'line', id: ln }; }
    return null;
  }
  function lineUrlFor(id){ return 'https://line.me/ti/p/~' + encodeURIComponent(id); }
  function messengerLabel(m){ return m.kind === 'wechat' ? (ui('wechatCta') || 'WeChat') : (ui('lineCta') || 'LINE'); }
  var MSG_BUBBLE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2.2-5.4A8.5 8.5 0 1 1 21 11.5z"/><path d="M8.7 9.8c.5 2.2 2.3 4 4.5 4.5"/></svg>';
  function messengerBtnHTML(cls){
    var m = messengerFor(state.lang);
    if (!m) return '';
    var label = esc(messengerLabel(m));
    if (m.kind === 'line') return '<a class="' + cls + ' msg-line" href="' + esc(lineUrlFor(m.id)) + '" target="_blank" rel="noopener"><span>' + label + '</span><span aria-hidden="true">→</span></a>';
    return '<button type="button" class="' + cls + ' msg-wechat" data-act="msg-open"><span>' + label + '</span><span aria-hidden="true">→</span></button>';
  }
  function messengerRowHTML(){
    var m = messengerFor(state.lang);
    if (!m) return '';
    return '<p>' + (m.kind === 'wechat' ? 'WeChat' : 'LINE') + ' · <button type="button" class="qp-link" data-act="msg-open"><span class="mono">' + esc(m.id) + '</span></button></p>';
  }
  function messengerFooterHTML(){
    var m = messengerFor(state.lang);
    if (!m) return '';
    if (m.kind === 'line') return '<a class="ftr-link" href="' + esc(lineUrlFor(m.id)) + '" target="_blank" rel="noopener">LINE · ' + esc(m.id) + '</a>';
    return '<button type="button" class="ftr-link" data-act="msg-open">WeChat · ' + esc(m.id) + '</button>';
  }
  function langFromTag(tag){
    var t = String(tag || '').toLowerCase().replace(/_/g, '-');
    if (!t) return '';
    if (t === 'en' || t.indexOf('en-') === 0) return 'en';
    if (t === 'ko' || t === 'kr' || t.indexOf('ko-') === 0) return 'ko';
    if (t === 'ja' || t === 'jp' || t.indexOf('ja-') === 0) return 'ja';
    if (t === 'tw' || t === 'zhtw' || t === 'zh-hant' || t.indexOf('zh-hant') === 0 || t === 'zh-tw' || t === 'zh-hk' || t === 'zh-mo' || t.indexOf('zh-tw') === 0 || t.indexOf('zh-hk') === 0 || t.indexOf('zh-mo') === 0) return 'zhtw';
    if (t === 'cn' || t === 'zh' || t === 'zh-hans' || t.indexOf('zh-hans') === 0 || t.indexOf('zh-cn') === 0 || t.indexOf('zh-sg') === 0 || t.indexOf('zh-') === 0) return 'zh';
    return '';
  }
  function langFromPath(path){
    var p = String(path || '');
    if (/^\/zh\/?(index\.html)?$/i.test(p)) return 'zh';
    if (/^\/zh-hant\/?(index\.html)?$/i.test(p)) return 'zhtw';
    if (/^\/ja\/?(index\.html)?$/i.test(p)) return 'ja';
    if (/^\/ko\/?(index\.html)?$/i.test(p)) return 'ko';
    return '';
  }
  function qsParam(name){
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(window.location.search || '');
    if (!m) return '';
    try { return decodeURIComponent(m[1].replace(/\+/g, ' ')).trim(); } catch (e) { return ''; }
  }

  var PRICE = { essential: 289000, signature: 429000, vip: 599000, prewedding: 2390000, bridalshower: 2090000 };
  var GANGNAM_PKGS = { prewedding: true, bridalshower: true };
  var PKG_GUESTS = { prewedding: '2', bridalshower: '2' };
  var ADDON_PRICE = { shopping: 60000, lookbook: 29000, reel15: 49000, airport: 110000, premium: 90000, leesle: 30000, manolab: 70000, skinspa: 132000, skinlounge: 350000, eorayeon: 30000, dress2: 250000, guest1: 550000 };
  var ADDON_INCLUDED = { shopping: 'vip', premium: 'vip' };
  /* Charged once per booking (flat vehicle rate / once-only option), not multiplied by guests. */
  var ADDON_FLAT = { airport: true, dress2: true, guest1: true };
  /* Creator codes — case-insensitive, recorded with the booking as the creator attribution.
     2026-12-31 · eight creator codes confirmed as tracking-only (discount: 0 → no discount wording, PayPal official NCP link stays).
     2027-01-02 · CHERRY (Chxrry.glowy, TikTok · Instagram) added as the ninth creator code — tracking-only, ₩40,000 per booking settled separately.
     2027-01-02 · IRENE (Irene Azartash, @irekofitness) added as the tenth creator code — tracking-only, ₩40,000 per booking settled separately.
     A code with discount > 0 would work as a normal flat discount; discount 0 only records the referral. */
  var PROMO_CODES = {
    KAO: { code: 'KAO', discount: 0 },
    CINDY: { code: 'CINDY', discount: 0 },
    TAM: { code: 'TAM', discount: 0 },
    OMOCHI: { code: 'OMOCHI', discount: 0 },
    MIKA: { code: 'MIKA', discount: 0 },
    NORA: { code: 'NORA', discount: 0 },
    BLACK: { code: 'BLACK', discount: 0 },
    XINXIN: { code: 'XINXIN', discount: 0 },
    CHERRY: { code: 'CHERRY', discount: 0 },
    IRENE: { code: 'IRENE', discount: 0 }
  };
  function normCode(v){ return String(v == null ? '' : v).trim().toUpperCase(); }
  function promoFor(v){ var c = normCode(v); return (c && PROMO_CODES[c]) ? PROMO_CODES[c] : null; }
  /* Creator link ?ref=CODE / ?code=CODE — case-insensitive, letters / digits / _ / - only.
     Kept for the tab session (sessionStorage) and 30 days (localStorage) so a language switch, a detour through
     the guide pages or a return visit on the same device still carries the code into the booking and WhatsApp message. */
  function cleanRef(v){ return String(v == null ? '' : v).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32); }
  function saveRef(v){
    var c = cleanRef(v);
    try { if (c) sessionStorage.setItem(K_REF, c); else sessionStorage.removeItem(K_REF); } catch (e) {}
    try {
      if (c) { localStorage.setItem(K_REF, c); localStorage.setItem(K_REF_EXP, String(Date.now() + REF_TTL_MS)); }
      else { localStorage.removeItem(K_REF); localStorage.removeItem(K_REF_EXP); }
    } catch (e) {}
    return c;
  }
  function loadRef(){
    try { var s = cleanRef(sessionStorage.getItem(K_REF)); if (s) return s; } catch (e) {}
    try {
      var c = cleanRef(localStorage.getItem(K_REF));
      var exp = parseInt(localStorage.getItem(K_REF_EXP), 10) || 0;
      if (c && exp > Date.now()) return c;
      if (c || exp) { localStorage.removeItem(K_REF); localStorage.removeItem(K_REF_EXP); }
    } catch (e) {}
    return '';
  }
  /* Discount in the display currency = displayed pre-discount total (unit price × guests + flat) minus displayed total,
     so the discount shown always equals the drop in the total. */
  function fmtCurUnits(units, code){
    return CUR_SYM[code] + String(Math.round(Number(units) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function dispDiscountFor(x){
    var c = curCode();
    var d = Math.max(0, Math.round(Number(x && x.discount) || 0));
    if (!c || c === 'KRW' || !x) return d;
    var g = Math.max(1, parseInt(x.guests, 10) || 1);
    var perD = curConvert(x.perPerson || 0, c);
    var baseD = curConvert(x.base || x.perPerson || 0, c);
    var flatD = x.flat ? curConvert(x.flat, c) : 0;
    var subD = x.flatPkg ? baseD + (perD - baseD) * g + flatD : perD * g + flatD;
    return Math.max(0, subD - curConvert(x.total || 0, c));
  }
  function fmtDiscount(n, ctx){
    var v = Math.round(Number(n) || 0);
    var s = '-₩' + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var c = curCode();
    if (c && c !== 'KRW') s += ' (≈ -' + fmtCurUnits(dispDiscountFor(ctx), c) + ')';
    return s;
  }
  function fmtDiscountShort(n, ctx){
    var v = Math.round(Number(n) || 0);
    var c = curCode();
    return (c && c !== 'KRW') ? ('-' + fmtCurUnits(dispDiscountFor(ctx), c)) : fmtDiscount(v, ctx);
  }
  function promoLineText(p, ctx){ return '[Promo Code: ' + p.code + ' · ' + fmtDiscount(p.discount, ctx) + ']'; }
  function promoStatusText(){
    var u = L().ui;
    if (!state.ref) return u.refCodeHint || '';
    var p = promoFor(state.ref);
    var tt = totalFor(draft.guests);
    if (!p) return u.promoInvalid || '';
    if (!((Number(p.discount) || 0) > 0)) return fill(u.promoReferral || 'Referral code {code} recorded', { code: p.code });
    return fill(u.promoApplied || '', { code: p.code, amt: fmtDiscount(p.discount, tt) });
  }
  function promoStatusClass(){
    if (!state.ref) return 'field-hint promo-status';
    return 'field-hint promo-status ' + (promoFor(state.ref) ? 'is-ok' : 'is-err');
  }
  var PKG_SHORT = { essential: 'Essential', signature: 'Signature', vip: 'VIP' };
  var MARQUEE_TEXT = 'MYEONGDONG · SEONGSU · JONGNO · PERSONAL COLOUR · HAIR &amp; MAKEUP · EDITORIAL PORTRAIT · 100% PRE-BOOKED ·&nbsp;';
  var MARQUEE_KO = '명동 · 성수 · 종로 · 퍼스널컬러 · 헤어 &amp; 메이크업 · 에디토리얼 화보 · 100% 사전 예약 ·&nbsp;';

  /* ---------- ambient music · Gyeonggi Arirang (Slow Piano) · CC BY 4.0 ----------
     One shared <audio id="sgtBgm" preload="none"> — 0 bytes until SOUND ON is tapped, then the full piano track
     (trimmed to start at 1.5s, 0.15s fade-in, 1.2s fade-out) loops softly (~0.5 volume) and keeps playing after
     the opening curtain lifts. The curtain button (#sgcSnd) and the header icon (#hdrSnd) share one state. */
  var sgtAudio = (function(){
    var au = document.getElementById('sgtBgm');
    if (!au) return { toggle: function(){}, isOn: function(){ return false; } };
    var VOL = 0.5;
    var sgcBtn = document.getElementById('sgcSnd');
    var hdrBtn = document.getElementById('hdrSnd');
    var want = false;
    try { want = sessionStorage.getItem('sgt.bgm') === 'on'; } catch (e) {}
    var fadeIv = null;
    function isOn(){ return !au.paused && !au.ended; }
    function clearFade(){ if (fadeIv) { window.clearInterval(fadeIv); fadeIv = null; } }
    function fadeTo(v, ms, done){
      clearFade();
      v = Math.max(0, Math.min(1, v));
      var from = au.volume, steps = Math.max(1, Math.round(ms / 40)), i = 0;
      if (Math.abs(from - v) < 0.004) { try { au.volume = v; } catch (e) {} if (done) done(); return; }
      fadeIv = window.setInterval(function(){
        i++;
        var k = Math.min(1, i / steps);
        try { au.volume = Math.max(0, Math.min(1, from + (v - from) * k)); } catch (e) {}
        if (k >= 1) { clearFade(); if (done) done(); }
      }, 40);
    }
    function paint(){
      var on = isOn();
      if (sgcBtn) {
        sgcBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        sgcBtn.setAttribute('aria-label', on ? 'Turn background music off' : 'Play background music');
        var t = sgcBtn.querySelector('.sgc-snd-txt');
        if (t) t.textContent = on ? 'Sound Off' : 'Sound On';
      }
      if (hdrBtn) {
        hdrBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        hdrBtn.setAttribute('aria-label', on ? 'Turn background music off' : 'Play background music');
      }
    }
    function persist(){ try { sessionStorage.setItem('sgt.bgm', want ? 'on' : 'off'); } catch (e) {} }
    function start(){
      if (isOn()) { fadeTo(VOL, 400); paint(); return; }
      au.volume = 0;
      var p = null;
      try { p = au.play(); } catch (e) {}
      if (p && typeof p.then === 'function') {
        p.then(function(){ fadeTo(VOL, 900); paint(); }).catch(function(){
          /* autoplay blocked: stay silent (SOUND ON) until a real tap */
          try { au.volume = 0; } catch (e) {}
          want = false; persist(); paint();
        });
      } else { fadeTo(VOL, 900); paint(); }
    }
    function stop(){
      want = false; persist(); paint();
      if (au.paused) return;
      fadeTo(0, 300, function(){ try { au.pause(); } catch (e) {} try { au.volume = 0; } catch (e) {} paint(); });
    }
    function toggle(){
      if (isOn()) { stop(); }
      else { want = true; persist(); start(); }
    }
    if (sgcBtn) sgcBtn.addEventListener('click', function(e){
      if (e && e.stopPropagation) e.stopPropagation();
      if (e && e.preventDefault) e.preventDefault();
      toggle();
    });
    if (hdrBtn) hdrBtn.addEventListener('click', function(e){
      if (e && e.stopPropagation) e.stopPropagation();
      toggle();
    });
    ['play', 'playing', 'pause', 'ended'].forEach(function(n){ au.addEventListener(n, paint); });
    au.addEventListener('error', function(){ want = false; persist(); paint(); });
    try { au.volume = 0; } catch (e) {}
    paint();
    /* resume a session where music was already turned ON: try at once, else start on the first tap/key */
    if (want) {
      start();
      var GEST = ['pointerdown', 'touchstart', 'keydown'];
      var onFirst = function(ev){
        var t = ev && ev.target;
        if (t && t.closest && t.closest('#sgcSnd, #hdrSnd')) return;
        if (isOn() || !want) { disarm(); return; }
        start(); disarm();
      };
      var disarm = function(){ GEST.forEach(function(n){ document.removeEventListener(n, onFirst, true); }); };
      GEST.forEach(function(n){ document.addEventListener(n, onFirst, true); });
    }
    return { toggle: toggle, isOn: isOn };
  })();

  var C = window.SGT_I18N || {};

  /* ---------- state ---------- */
  var state = {
    lang: 'en',
    cur: null,
    qa: { q: '', id: '' },
    view: 'home',
    filter: 'all',
    pfilter: 'all',
    rfilter: 'all',
    rvOrig: {},
    rvOpen: {},
    open: {},
    pkg: 'signature',
    chosen: false,
    pcChoice: 'lroom',
    gangbukPkg: 'signature',
    gangbukDist: 'Jongno',
    addons: [],
    lb: -1,
    lbPartner: false,
    lbSingle: null,
    confirm: null,
    paid: false,
    dayTab: 'Jongno',
    dayAcc: 0,
    jumpVenue: false,
    jumpPolicy: false,
    jumpPkg: false,
    sheet: false,
    addonDetail: null,
    reel: false,
    legal: null,
    ref: '',
    reqMore: false,
    rsvMore: false,
    reqNoteMore: false,
    rsvNoteMore: false,
    msg: null,
    utm: { source: '', campaign: '' }
  };
  var draft = { name: '', date: '', time1: '', time2: '', guests: '1', district: 'Jongno', channel: 'WhatsApp', contact: '', note: '', photoOk: false };
  var TIME_SLOTS = ['09:30', '10:00', '10:30', '11:00', '13:00', '14:00', '15:00'];
  function timeOptionsHTML(selected, blankLabel){
    var h = '<option value=""' + (!selected ? ' selected' : '') + '>' + esc(blankLabel) + '</option>';
    for (var i = 0; i < TIME_SLOTS.length; i++) {
      var v = TIME_SLOTS[i];
      h += '<option value="' + v + '"' + (v === selected ? ' selected' : '') + '>' + v + '</option>';
    }
    return h;
  }
  var lastFocus = null;

  /* ---------- helpers ---------- */
  function $(sel, root){ return (root || document).querySelector(sel); }
  function $$(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v){
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  /* ---------- GA4 · Google tag G-T7E960H315 (2026-12-31) ----------
     Every event carries the site language and, when present, the creator code (?ref= / promo field) and UTM.
     page_view is sent manually once language/ref/UTM are resolved (head config: send_page_view:false) and
     again when the SPA changes view. payment_click fires on any PayPal link (official NCP button or paypal.me). */
  var GA_ID = 'G-T7E960H315';
  var gaSent = { view: '', ref: '' };
  function gaParams(extra){
    var p = {};
    p.language = LANG_TAG[state.lang] || state.lang || 'en';
    if (state.ref) p.creator_code = String(state.ref).toUpperCase();
    if (state.utm && state.utm.source) p.utm_source = state.utm.source;
    if (state.utm && state.utm.campaign) p.utm_campaign = state.utm.campaign;
    if (extra) { for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k) && extra[k] !== null && extra[k] !== undefined) p[k] = extra[k]; } }
    return p;
  }
  function gaEvent(name, extra){
    try {
      if (typeof window.gtag !== 'function') return;
      window.gtag('event', name, gaParams(extra));
    } catch (e) {}
  }
  function gaSetUserProps(){
    try {
      if (typeof window.gtag !== 'function') return;
      var props = { language: LANG_TAG[state.lang] || state.lang || 'en' };
      if (state.ref) props.creator_code = String(state.ref).toUpperCase();
      window.gtag('set', 'user_properties', props);
    } catch (e) {}
  }
  function gaPageView(view, force){
    var v = view || state.view || 'home';
    if (!force && v === gaSent.view) return;
    gaSent.view = v;
    gaEvent('page_view', {
      page_title: document.title,
      page_location: window.location.href,
      page_path: window.location.pathname,
      site_view: v
    });
  }
  function gaRefCode(validOnly){
    /* once per creator code — from the ?ref= / ?code= link param or the promo-code field */
    var c = state.ref ? String(state.ref).toUpperCase() : '';
    if (!c) return;
    var known = !!promoFor(c);
    if (validOnly && !known) return;
    if (c === gaSent.ref) return;
    gaSent.ref = c;
    gaEvent('creator_code', { creator_code: c, creator_known: known ? 'yes' : 'no' });
  }
  function gaPaymentClick(a){
    var href = (a && a.getAttribute && a.getAttribute('href')) || '';
    if (!/paypal\.(com|me)\//i.test(href)) return false;
    var t = null;
    try { t = totalFor(draft.guests); } catch (e) {}
    gaEvent('payment_click', {
      payment_type: /paypal\.com\/ncp\/payment/i.test(href) ? 'paypal_ncp' : 'paypal_me',
      link_url: href,
      package_id: state.pkg,
      package_name: (pkgById(state.pkg) || {}).name || state.pkg,
      guests: parseInt(draft.guests, 10) || 1,
      currency: 'KRW',
      value: t ? t.total : null,
      discount: t ? t.discount : null,
      addons: (checkedAddons() || []).join(',') || null
    });
    return true;
  }
  function gaClosest(el, test){
    while (el && el !== document) {
      if (el.getAttribute && test(el)) return el;
      el = el.parentNode;
    }
    return null;
  }
  /* one capture listener for outbound payment / contact clicks */
  document.addEventListener('click', function(e){
    var a = gaClosest(e.target, function(x){ return x.tagName === 'A'; });
    if (a) {
      var href = a.getAttribute('href') || '';
      if (/paypal\.(com|me)\//i.test(href)) { gaPaymentClick(a); return; }
      if (/wa\.me\//i.test(href)) { gaEvent('contact_click', { contact_method: 'whatsapp' }); return; }
      if (/line\.me\//i.test(href)) { gaEvent('contact_click', { contact_method: 'line' }); return; }
      if (/^mailto:/i.test(href) && /hello@seoulglowtrip\.com/i.test(href)) { gaEvent('contact_click', { contact_method: 'email' }); return; }
      return;
    }
    var mb = gaClosest(e.target, function(x){ return x.getAttribute('data-act') === 'msg-open'; });
    if (mb) { var mm = messengerFor(state.lang); gaEvent('contact_click', { contact_method: (mm && mm.kind === 'line') ? 'line' : 'wechat' }); }
  }, true);
  function L(){ return C[state.lang] || C.en || C[Object.keys(C)[0]] || {}; }
  function ui(k){
    var pack = L().ui;
    if (pack && pack[k] != null) return pack[k];
    if (C.en && C.en.ui && C.en.ui[k] != null) return C.en.ui[k];
    return k;
  }
  function pkgList(){ return L().packages; }
  function gpkgList(){ return (L().upcoming && L().upcoming.packages) || []; }
  function isGangnamPkg(id){ return !!GANGNAM_PKGS[id == null ? state.pkg : id]; }
  function pkgById(id){
    var list = pkgList().concat(gpkgList());
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return list[1] || list[0];
  }
  function currentPkg(){ return pkgById(state.pkg); }
  /* Options flagged hidden:true stay in the data (price/included map intact) so they can be re-enabled by removing the flag. */
  function addonList(){ return (L().addons || []).filter(function(a){ return !a.hidden; }); }
  function addonById(id){
    var list = addonList();
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return null;
  }
  function addonName(id){
    var a = addonById(id);
    return a ? a.t : id;
  }
  function isIncluded(id){ return ADDON_INCLUDED[id] === state.pkg; }
  function fmtMoney(n){
    var s = String(Math.round(Number(n) || 0));
    return '₩' + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function fmtMoneyHTML(n){
    return '<span class="won">₩</span>' + fmtMoney(n).slice(1);
  }
  var USD_RATE = 1400;
  function usdFor(krw){
    var v = Math.round((Number(krw) || 0) / USD_RATE);
    v = Math.round(v / 5) * 5;
    return 'US$' + v.toLocaleString('en-US');
  }
  /* ---------- reference currency switcher (KRW / USD / JPY / TWD / CNY) ----------
     After the date is confirmed the PayPal invoice is issued in USD; KRW and the other currencies are
     reference estimates rounded to a clean step: USD → $5 (₩1,400 = US$1) · JPY → ¥100 (₩9.3) · TWD → NT$50 (₩43) · CNY → ¥10 (₩195). */
  var K_CUR = 'sgt.cur';
  var CURRENCIES = ['KRW', 'USD', 'JPY', 'TWD', 'CNY'];
  var CUR_SYM = { KRW: '₩', USD: 'US$', JPY: '¥', TWD: 'NT$', CNY: '¥' };
  var CUR_RATE = { KRW: 1, USD: 1400, JPY: 9.3, TWD: 43, CNY: 195 };
  var CUR_STEP = { KRW: 1, USD: 5, JPY: 100, TWD: 50, CNY: 10 };
  var CUR_DEFAULT = { en: 'USD', zh: 'CNY', zhtw: 'TWD', ja: 'JPY', ko: 'KRW' };
  function curCode(){ return state.cur || CUR_DEFAULT[state.lang] || 'KRW'; }
  function curConvert(krw, code){
    var k = Math.round(Number(krw) || 0);
    if (!code || code === 'KRW') return k;
    var st = CUR_STEP[code] || 1;
    return Math.round(Math.round(k / CUR_RATE[code]) / st) * st;
  }
  function curNum(krw, code){
    return String(curConvert(krw, code)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function fmtCur(krw, code){ code = code || curCode(); return CUR_SYM[code] + curNum(krw, code); }
  function fmtCurHTML(krw, code){ code = code || curCode(); return '<span class="won">' + CUR_SYM[code] + '</span>' + curNum(krw, code); }
  /* the other currency shown as the small secondary figure (KRW → ≈ US$ · USD → ≈ ₩) */
  function altMoney(krw){
    var c = curCode();
    if (c === 'KRW') return fmtCur(krw, 'USD');
    /* ALWAYS the exact KRW price (never back-converted from the rounded foreign figure):
       US$305 ≈ ₩429,000 — not ₩427,000; US$280 (promo) ≈ ₩389,000 — not ₩392,000; NT$10,000 ≈ ₩429,000. */
    return fmtMoney(krw);
  }
  function refSub(krw, usdLabel){ return curCode() === 'KRW' ? (usdLabel || ('≈ ' + fmtCur(krw, 'USD'))) : '≈ ' + fmtMoney(krw); }
  function moneyText(krw){ return fmtCur(krw); }
  function moneyDualText(krw){ return curCode() === 'KRW' ? (fmtMoney(krw) + ' (≈ ' + fmtCur(krw, 'USD') + ')') : (fmtCur(krw) + ' (≈ ' + fmtMoney(krw) + ')'); }
  /* PayPal.Me amount prefill (A): USD figure is the same rounded USD the currency switcher shows */
  function paypalUsdNum(krw){ return curConvert(krw, 'USD'); }
  function paypalLinkHref(krw){
    var usd = paypalUsdNum(krw);
    return usd > 0 ? ('https://paypal.me/seoulglowtrip/' + usd + 'USD') : 'https://paypal.me/seoulglowtrip';
  }
  function paypalAmtLabel(krw){ return fmtCur(krw, 'USD'); }
  /* PayPal official payment links (NCP: Essential/Signature/VIP created 2026-12-30 · Pre-Wedding added 2027-01-02) — fixed price in USD,
     quantity 1–10, Note field required. Essential/Signature/VIP are per person (price × guests); Pre-Wedding is one flat price per couple
     (flat: true → charged once, quantity 1). Used for every package when there is no add-on and no promo discount; everything else keeps
     the paypal.me amount prefill. */
  var PAYPAL_OFFICIAL = {
    essential: { url: 'https://www.paypal.com/ncp/payment/8W4G372GMQHJE', usd: 205 },
    signature: { url: 'https://www.paypal.com/ncp/payment/BAKS4XBWFD3D8', usd: 305 },
    vip: { url: 'https://www.paypal.com/ncp/payment/ZN52T7U2Z996W', usd: 430 },
    prewedding: { url: 'https://www.paypal.com/ncp/payment/AZQ6EG33DYDX6', usd: 1705, flat: true },
    bridalshower: { url: 'https://www.paypal.com/ncp/payment/LLDQZ5GYQQMLE', usd: 1495, flat: true }
  };
  function paypalOfficialFor(pkgId, addons, promo, discount){
    var o = PAYPAL_OFFICIAL[pkgId];
    if (!o) return null;
    if (addons && addons.length) return null;
    if (promo && (Number(discount) || 0) > 0) return null;
    if ((Number(discount) || 0) > 0) return null;
    return o;
  }
  function paypalOfficialAmt(o, guests){
    /* flat packages (Pre-Wedding, one couple) are charged once — never × guests */
    var g = o.flat ? 1 : Math.max(1, parseInt(guests, 10) || 1);
    return CUR_SYM.USD + String(o.usd * g).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  /* one source of truth for the PayPal link + label: official NCP link for a standard package booking, paypal.me prefill otherwise */
  function paypalCheckoutInfo(pkgId, krwTotal, guests, addons, promo, discount){
    var o = paypalOfficialFor(pkgId, addons, promo, discount);
    if (o) return { official: true, href: o.url, amt: paypalOfficialAmt(o, guests) };
    return { official: false, href: paypalLinkHref(krwTotal), amt: paypalAmtLabel(krwTotal) };
  }
  function paypalCheckoutLabel(info){
    var u = L().ui;
    var fmt = info.official ? (u.paypalPayOfficialFmt || 'Pay {amt} (PayPal · Card · Apple Pay)') : (u.paypalPayFmt || 'Pay {amt} with PayPal');
    return fill(fmt, { amt: info.amt });
  }
  /* PayPal checkout note under the official link: per-person packages ask for the guest count as quantity,
     Pre-Wedding is one couple at a fixed price so the quantity stays 1. */
  function paypalOfficialNoteText(pkgId){
    var u = L().ui;
    if (pkgId === 'bridalshower') return (u.paypalOfficialNoteBs || u.paypalOfficialNotePre || u.paypalOfficialNote || '');
    return isGangnamPkg(pkgId) ? (u.paypalOfficialNotePre || u.paypalOfficialNote || '') : (u.paypalOfficialNote || '');
  }
  /* Gangnam · Cheongdam district note: package-specific for the booking flow (Pre-Wedding vs Bridal Shower),
     combined `gnDistrictNote` on the home section. */
  function gnNoteFor(pkgId){
    return (pkgId === 'bridalshower') ? (ui('bsDistrictNote') || ui('gnDistrictNote')) : ui('gnDistrictNote');
  }
  function priceTplText(tpl, krw){
    var t = String(tpl || '{p}').split('{p}');
    return t[0] + fmtCur(krw) + (t[1] || '');
  }
  function priceTplHTML(tpl, krw){
    var t = String(tpl || '{p}').split('{p}');
    return esc(t[0]) + fmtCurHTML(krw) + esc(t[1] || '');
  }
  function pkgPriceText(id){
    var pk = pkgById(id);
    return (isGangnamPkg(id) && pk.priceTpl) ? priceTplText(pk.priceTpl, PRICE[id]) : moneyText(PRICE[id]);
  }
  function pkgPriceHTML(id){
    var pk = pkgById(id);
    return (isGangnamPkg(id) && pk.priceTpl) ? priceTplHTML(pk.priceTpl, PRICE[id]) : fmtCurHTML(PRICE[id]);
  }
  function curSwHTML(extra){
    return '<div class="cur-sw' + (extra ? ' ' + extra : '') + '" role="group" aria-label="' + esc(ui('curLabel')) + '">' +
      '<span class="cur-sw-lab" aria-hidden="true">' + esc(ui('curLabel')) + '</span>' +
      CURRENCIES.map(function(c){
        var on = c === curCode();
        return '<button type="button" class="cur-btn' + (on ? ' is-on' : '') + '" data-act="cur" data-cur="' + c + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + c + '</button>';
      }).join('') + '</div>';
  }
  function curNoteHTML(){
    return '<p class="cur-note">' + esc(ui('curNote')) + '</p>';
  }
  /* switcher + crisp hairline note right under it (reference conversion date · USD PayPal invoice after confirmation) */
  function curSwBlockHTML(){
    return '<div class="cur-block">' + curSwHTML() + '<p class="cur-note">' + esc(ui('curNote')) + '</p></div>';
  }
  function fill(str, obj){
    return String(str).replace(/\{(\w+)\}/g, function(m, k){
      return (obj && obj[k] != null) ? obj[k] : m;
    });
  }
  function clockAdd(hhmm, mins){
    var p = String(hhmm || '10:00').split(':');
    var total = (parseInt(p[0], 10) * 60) + parseInt(p[1] || '0', 10) + (mins || 0);
    total = ((total % 1440) + 1440) % 1440;
    var h = Math.floor(total / 60);
    var m = total % 60;
    return ('0' + h).slice(-2) + ':' + ('0' + m).slice(-2);
  }
  function districtLabel(v){
    if (v === 'Seongsu') return ui('locSeongsu');
    if (v === 'Jongno') return ui('locJongno');
    if (v === 'Myeongdong') return ui('locMyeongdong');
    if (v === 'Gangnam') return ui('locGangnam');
    return v;
  }
  function guestLabel(n){
    var s = String(n);
    if (state.lang === 'zh' || state.lang === 'zhtw') return s + ' 位';
    if (state.lang === 'ja') return s + ' 名';
    if (state.lang === 'ko') return s + '명';
    return s + (s === '1' ? ' guest' : ' guests');
  }
  function fmtDate(v){
    if (!v) return '—';
    var locale = state.lang === 'zh' ? 'zh-CN' : (state.lang === 'zhtw' ? 'zh-TW' : (state.lang === 'ja' ? 'ja-JP' : (state.lang === 'ko' ? 'ko-KR' : 'en-GB')));
    var d = new Date(v + 'T00:00:00');
    if (isNaN(d.getTime())) return v;
    try {
      return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' }).format(d);
    } catch (e) { return v; }
  }
  function todayIso(){
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) {
      var now = new Date(new Date().getTime() + 9 * 3600 * 1000);
      return now.toISOString().slice(0, 10);
    }
  }
  /* 2027-01-02 · payment-first booking: the guest pays online at checkout.
     Bookings need at least 2 days' notice (Asia/Seoul / KST) — today (D+0) and tomorrow (D+1) cannot be checked out.
     Earliest bookable date is D+2; the window runs 14 days ahead. */
  var LEAD_DAYS = 2;
  var BOOK_WINDOW_DAYS = 14;
  function isoAdd(iso, days){
    var d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function earliestIso(){ return isoAdd(todayIso(), LEAD_DAYS); }
  function latestIso(){ return isoAdd(todayIso(), BOOK_WINDOW_DAYS); }
  function daysAhead(iso){
    if (!iso) return null;
    var t = todayIso();
    var a = Date.UTC(+t.slice(0,4), +t.slice(5,7) - 1, +t.slice(8,10));
    var b = Date.UTC(+iso.slice(0,4), +iso.slice(5,7) - 1, +iso.slice(8,10));
    if (isNaN(b)) return null;
    return Math.round((b - a) / 86400000);
  }
  function isNearDate(iso){
    var d = daysAhead(iso);
    return d !== null && d >= 0 && d < 14;
  }
  /* one test for the date picker, the inline warning and the checkout gate: '' = bookable, otherwise the reason. */
  function dateLeadState(iso){
    if (!iso) return 'empty';
    var d = daysAhead(iso);
    if (d === null || isNaN(d)) return 'empty';
    if (d < 0) return 'past';
    if (d < LEAD_DAYS) return 'lead';
    if (d > BOOK_WINDOW_DAYS) return 'far';
    return '';
  }
  function dateWarnText(iso){
    var st = dateLeadState(iso);
    if (st === 'past') return L().ui.pastDateWarn || '';
    if (st === 'lead') return fill(L().ui.leadDateWarn || '', { date: fmtDate(earliestIso()) });
    if (st === 'far') return L().ui.farDateWarn || '';
    return '';
  }
  function leadNoteText(){ return fill(L().ui.leadNote || '', { date: fmtDate(earliestIso()) }); }
  function latestNotice(){
    var items = L().notices.items;
    return items.length ? items[0] : null;
  }
  function addonAllowed(a){
    /* 2026-12-31 · unified add-ons: every visible add-on can be picked in every district (the card carries its district badge).
       2027-01-02 · package-specific add-ons: 2nd dress (Pre-Wedding) and +1 guest (Bridal Shower) show only with their package. */
    if (!a) return false;
    return !a.pkg || a.pkg === state.pkg;
  }
  function checkedAddons(){
    return state.addons.filter(function(id){
      var a = addonById(id);
      return !!a && !isIncluded(id) && addonAllowed(a);
    });
  }
  function flatUnitsFor(id, guests){
    /* airport pickup: 1 car per up to 3 guests — 4 guests = 2 cars */
    if (id === 'airport') return Math.max(1, Math.ceil((parseInt(guests, 10) || 1) / 3));
    return 1;
  }
  function totalFor(guests){
    var g = Math.max(1, parseInt(guests, 10) || 1);
    var base = (PRICE[state.pkg] || 0);
    var per = base;
    var flat = 0;
    checkedAddons().forEach(function(id){
      if (ADDON_FLAT[id]) flat += (ADDON_PRICE[id] || 0) * flatUnitsFor(id, g);
      else per += (ADDON_PRICE[id] || 0);
    });
    var gn = isGangnamPkg(state.pkg);
    /* Gangnam · Cheongdam courses are charged per package (not per person): base + per-person add-ons × guests + flat add-ons */
    var subtotal = gn ? base + (per - base) * g + flat : per * g + flat;
    var promo = promoFor(state.ref);
    var discount = promo ? Math.min(promo.discount, subtotal) : 0;
    var total = Math.max(0, subtotal - discount);
    return { pkg: state.pkg, perPerson: per, base: base, flat: flat, guests: g, subtotal: subtotal, discount: discount, promo: promo, total: total, flatPkg: gn };
  }

  /* ---------- chrome ---------- */
  function renderChrome(){
    var u = L().ui;
    document.title = L().seoTitle || u.brand;
    document.documentElement.lang = LANG_TAG[state.lang] || 'en';
    $('#hdrLang').setAttribute('aria-label', u.language);
    $('#nav').setAttribute('aria-label', u.mainMenu);
    $('#lbClose').setAttribute('aria-label', u.close);
    $('#lbPrev').setAttribute('aria-label', u.prev);
    $('#lbNext').setAttribute('aria-label', u.next);
    renderLang();
    renderNav();
    renderFooter();
    renderBar();
    updateFab();
  }

  function updateFab(){
    var a = document.getElementById('fabWa');
    if (!a) return;
    var u = L().ui;
    var msg = u.waFabMsg || '';
    a.setAttribute('href', 'https://wa.me/' + RSV_WA + (msg ? '?text=' + encodeURIComponent(msg) : ''));
    a.setAttribute('aria-label', (u.waCta || 'Chat on WhatsApp') + ' · +82 10-4851-0451');
    updateFabMsg();
  }

  /* WeChat / LINE floating button — exists in the DOM only while the matching ID is set (see CONTACT_MESSENGERS). */
  function updateFabMsg(){
    var old = document.getElementById('fabMsg');
    var m = messengerFor(state.lang);
    if (!m) { if (old && old.parentNode) old.parentNode.removeChild(old); return; }
    var wa = document.getElementById('fabWa');
    if (!wa || !wa.parentNode) return;
    var wantTag = (m.kind === 'line') ? 'A' : 'BUTTON';
    if (old && old.tagName !== wantTag) { if (old.parentNode) old.parentNode.removeChild(old); old = null; }
    var el = old;
    if (!el) {
      el = document.createElement(m.kind === 'line' ? 'a' : 'button');
      el.id = 'fabMsg';
      el.className = 'fab-wa fab-msg';
      wa.parentNode.insertBefore(el, wa.nextSibling);
    }
    el.removeAttribute('href'); el.removeAttribute('target'); el.removeAttribute('rel'); el.removeAttribute('data-act'); el.removeAttribute('type');
    if (m.kind === 'line') {
      el.setAttribute('href', lineUrlFor(m.id));
      el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener');
    } else {
      el.setAttribute('type', 'button');
      el.setAttribute('data-act', 'msg-open');
    }
    el.setAttribute('aria-label', messengerLabel(m) + ' · ' + m.id);
    el.innerHTML = MSG_BUBBLE_SVG + '<span class="fab-wa-t">' + esc(messengerLabel(m)) + '</span>';
  }

  function renderLang(){
    var html = LANGS.map(function(code){
      var on = code === state.lang;
      return '<button type="button" class="lang-btn' + (on ? ' is-on' : '') + '" data-act="lang" data-lang="' + code + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + LANG_NAME[code] + '"><span class="lang-long">' + LANG_LABEL[code][0] + '</span><span class="lang-short">' + LANG_LABEL[code][1] + '</span></button>';
    }).join('<span class="lang-sep" aria-hidden="true">/</span>');
    $$('.lang-set').forEach(function(box){ box.innerHTML = html; });
  }

  function renderNav(){
    /* 2026-12-31 · five core items + one CTA — Partners moved into the top nav (Notice stays in the footer). */
    var items = [['booking', 'navBooking'], ['locations', 'navLocations'], ['gallery', 'navGallery'], ['reviews', 'navReviews'], ['partners', 'navPartners']];
    var html = items.map(function(it){
      var on = state.view === it[0];
      return '<button type="button" class="nav-btn' + (on ? ' is-on' : '') + '" data-act="nav" data-view="' + it[0] + '"' + (on ? ' aria-current="page"' : '') + '><span>' + esc(ui(it[1])) + '</span></button>';
    }).join('') + '<button type="button" class="nav-cta" data-act="book-start">' + esc(ui('navCta')) + '</button>';
    $('#nav').innerHTML = html;
  }

  function renderFooter(){
    var u = L().ui;
    function setText(sel, v){ var el = $(sel); if (el) el.textContent = v == null ? '' : v; }
    setText('#ftrDesc', u.footerDesc);
    setText('#ftrContactTitle', u.contactTitle);
    setText('#ftrHoursTitle', u.hoursTitle);
    setText('#ftrHours', u.hours);
    setText('#ftrHoursNote', u.hoursNote);
    setText('#ftrDistrictsTitle', u.districtsTitle);
    setText('#ftrDistricts', u.districtsLine);
    setText('#ftrBottom', u.rights);
    /* CC BY 4.0 music credit — one quiet line under the copyright */
    var fm = document.getElementById('ftrMusic');
    if (fm) {
      var gonguUrl = 'https://gongu.copyright.or.kr/gongu/wrt/wrt/view.do?menuNo=200020&amp;wrtSn=13263027';
      var ccUrl = 'https://creativecommons.org/licenses/by/4.0/';
      fm.innerHTML = state.lang === 'ko'
        ? '음악: <a href="' + gonguUrl + '" target="_blank" rel="noopener">국악연주곡_경기아리랑_느린피아노ver.</a> · 한국저작권위원회, <a href="' + ccUrl + '" target="_blank" rel="noopener">CC BY 4.0</a>'
        : 'Music: <a href="' + gonguUrl + '" target="_blank" rel="noopener">Gyeonggi Arirang (Slow Piano)</a> · Korea Copyright Commission, <a href="' + ccUrl + '" target="_blank" rel="noopener">CC BY 4.0</a>';
    }
    setText('#ftrBizTitle', u.bizTitle);
    setText('#ftrBizNameL', u.bizNameL);
    setText('#ftrBizName', u.bizName);
    setText('#ftrBizRepL', u.bizRepL);
    setText('#ftrBizRep', u.bizRep);
    setText('#ftrBizRegL', u.bizRegL);
    setText('#ftrBizReg', u.bizReg);
    setText('#ftrBizAddrL', u.bizAddrL);
    setText('#ftrBizAddr', u.bizAddr);
    setText('#ftrBizEmailL', u.bizEmailL);
    var be = $('#ftrBizEmail');
    if (be) be.innerHTML = '<a class="ftr-link ftr-mail" href="mailto:' + esc(u.bizEmail) + '">' + esc(u.bizEmail) + '</a>';
    setText('#ftrBizTelL', u.bizTelL);
    setText('#ftrBizTel', u.bizTel);
    setText('#ftrPolicy', (L().policy || {}).linkLabel || '');
    setText('#ftrPrivacy', u.privacyLink || 'Privacy Policy');
    setText('#ftrTerms', u.termsLink || 'Terms of Service');
    var fn = document.getElementById('ftrNav');
    if (fn) {
      fn.setAttribute('aria-label', u.mainMenu || 'Main menu');
      var fg = FTR_GUIDES[state.lang] || FTR_GUIDES.en;
      fn.innerHTML = [['home', 'navHome'], ['booking', 'navBooking'], ['locations', 'navLocations'], ['gallery', 'navGallery'], ['reviews', 'navReviews'], ['partners', 'navPartners'], ['notice', 'navNotice']].map(function(it){
        return '<button type="button" class="ftr-nav-btn" data-act="nav" data-view="' + it[0] + '">' + esc(ui(it[1])) + '</button>';
      }).join('') + '<a class="ftr-nav-btn ftr-nav-guides" href="' + esc(fg[0]) + '">' + esc(fg[1]) + '</a>';
    }
    var fmsg = document.getElementById('ftrMsg');
    if (fmsg) fmsg.innerHTML = messengerFooterHTML();
    renderTrust();
  }

  /* ---------- views ---------- */
  function splitTitle(s){
    var m = String(s == null ? '' : s).match(/^([^,\uFF0C\u3001]*[,\uFF0C\u3001])\s*([\s\S]+)$/);
    if (!m) return esc(s);
    var space = m[1].charAt(m[1].length - 1) === ',' ? ' ' : '';
    return esc(m[1]) + space + '<em>' + esc(m[2]) + '</em>';
  }
  function roman(n){
    var map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    var s = '';
    while (n > 0) {
      for (var i = 0; i < map.length; i++) {
        if (n >= map[i][0]) { s += map[i][1]; n -= map[i][0]; break; }
      }
    }
    return s;
  }
  function pageHead(label, title, lede){
    return '<div class="wrap page-head">' +
      '<p class="eyebrow">' + esc(label) + '</p>' +
      '<h1 class="page-title">' + splitTitle(title) + '</h1>' +
      (lede ? '<p class="lede">' + esc(lede) + '</p>' : '') +
    '</div>';
  }

  /* ---------- views ---------- */
  function splitTitle(s){
    var m = String(s == null ? '' : s).match(/^([^,\uFF0C\u3001]*[,\uFF0C\u3001])\s*([\s\S]+)$/);
    if (!m) return esc(s);
    var space = m[1].charAt(m[1].length - 1) === ',' ? ' ' : '';
    return esc(m[1]) + space + '<em>' + esc(m[2]) + '</em>';
  }
  function roman(n){
    var map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    var s = '';
    while (n > 0) {
      for (var i = 0; i < map.length; i++) {
        if (n >= map[i][0]) { s += map[i][1]; n -= map[i][0]; break; }
      }
    }
    return s;
  }
  function pageHead(label, title, lede){
    return '<div class="wrap page-head">' +
      '<p class="kicker">' + esc(label) + '</p>' +
      '<h1 class="page-title">' + splitTitle(title) + '</h1>' +
      (lede ? '<p class="lede">' + esc(lede) + '</p>' : '') +
    '</div>';
  }

  var HOME_POS = {
    'parkjun-wedding-makeup.jpg': '50% 10%',
    'chung-studio-portrait-4.jpg': '50% 8%',
    'chung-studio-portrait-2.jpg': '50% 3%',
    'sam-studio-portrait-3.jpg': '50% 3%',
    'sam-studio-portrait-6.jpg': '50% 3%',
    'can-beauty-drape-coral.jpg': '54% 42%',
    'chung-studio-portrait-1.jpg': '50% 2%',
    'parkjun-balayage.jpg': '50% 1%',
    'daseebom-exclusive-hanbok.jpg': '50% 4%',
    'parkjun-nana-perm.jpg': '50% 22%',
    'chung-studio-portrait-5.jpg': '50% 4%',
    'sam-studio-portrait-4.jpg': '50% 20%',
    'can-beauty-drape-teal.jpg': '54% 42%',
    'chung-studio-portrait-3.jpg': '50% 4%',
    'parkjun-layered-perm.jpg': '50% 1%',
    'eyesu-portrait-pearl.jpg': '50% 2%',
    'sam-studio-portrait-2.jpg': '50% 2%',
    'daseebom-exclusive-group.jpg': '50% 0%',
    'daseebom-portraits.jpg': '50% 20%',
    'daseebom-hero.jpg': '50% 30%',
    'stickaround-hero.jpg': '55% 30%',
    'stickaround-grid-1.jpg': '45% 3%',
    'chung-studio-room-2.jpg': '50% 50%',
    'can-beauty-seasons.jpg': '50% 50%',
    'sam-studio-portrait-7.jpg': '50% 4%',
    'leesle-norigae.jpg': '50% 40%',
    'branme-draping.jpg': '58% 46%'
  };

  function partnerList(){
    var list = L().partners;
    return Array.isArray(list) ? list : [];
  }

  function altFor(img, fallback){
    var g = L().gallery || [];
    for (var i = 0; i < g.length; i++) { if (g[i].img === img) return g[i].cap || g[i].t || fallback || ''; }
    var pl = partnerList();
    for (var j = 0; j < pl.length; j++) {
      var p = pl[j];
      var all = [p.hero].concat(p.grid || [], p.work || []);
      for (var k = 0; k < all.length; k++) { if (all[k] && all[k].img === img) return all[k].cap || all[k].t || fallback || ''; }
    }
    return fallback || '';
  }

  function splitMedia(img, alt, eager){
    var pos = HOME_POS[img] || '50% 20%';
    return '<figure class="split-media">' +
      '<img src="' + esc(imgSrc(img)) + '" alt="' + esc(alt) + '" style="object-position:' + pos + '"' +
      (eager ? ' fetchpriority="high"' : ' loading="lazy"') + '>' +
    '</figure>';
  }

  function openerHTML(kicker, title, lede, after){
    return '<section class="opener">' +
      '<p class="kicker">' + esc(kicker) + '</p>' +
      '<h2 class="opener-title">' + splitTitle(title) + '</h2>' +
      (lede ? '<p class="opener-lede">' + esc(lede) + '</p>' : '') +
      (after || '') +
    '</section>';
  }

  function dayLoc(){
    var list = L().locations;
    for (var i = 0; i < list.length; i++) { if (list[i].id === state.dayTab) return list[i]; }
    return list[0];
  }
  function dayTabsHTML(){
    return L().locations.map(function(l){
      var on = l.id === state.dayTab;
      return '<button type="button" class="day-tab' + (on ? ' is-on' : '') + '" data-act="daytab" data-id="' + esc(l.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(districtLabel(l.id)) + '</button>';
    }).join('');
  }
  /* ---------- 2027-01-01 · #dayPlan image accordion · 01 personal colour → 02 hair & makeup → 03 studio ----------
     Approved partner photos only: BRANME Gwanghwamun draping consultation · PARKJUN BEAUTYLAB hair & makeup ·
     STICKAROUND studio portrait (STICKAROUND credit kept bottom-left while the panel is open).
     --po = open object-position (face-safe) · --pc = collapsed mobile strip position (below the chin, so no cut face). */
  var DAY_ACC_PHOTOS = [
    { img: 'branme-draping.jpg', po: '62% 32%', pc: '50% 100%', credit: '' },
    { img: 'parkjun-wedding-makeup.jpg', po: '50% 26%', pc: '50% 80%', credit: '' },
    { img: 'stickaround-hero.jpg', po: '56% 0%', pc: '50% 72%', credit: 'STICKAROUND' }
  ];
  function dayAccHTML(course){
    var steps = course.length >= 3 ? [course[0], course[1], course[course.length - 1]] : course.slice(0, 3);
    var act = Math.max(0, Math.min(steps.length - 1, state.dayAcc || 0));
    var html = '<div class="day-acc" role="group" aria-label="' + esc(L().ui.dayTitle) + '">';
    steps.forEach(function(c, i){
      var ph = DAY_ACC_PHOTOS[i] || DAY_ACC_PHOTOS[0];
      var on = i === act;
      var num = '0' + (i + 1);
      html += '<button type="button" class="da-panel' + (on ? ' is-open' : '') + '" data-act="dayacc" data-i="' + i + '" aria-expanded="' + (on ? 'true' : 'false') + '" style="--po:' + ph.po + ';--pc:' + ph.pc + '">' +
        '<img class="da-img" src="' + esc(imgSrc(ph.img)) + '" alt="' + esc(altFor(ph.img, c.t)) + '" loading="lazy" decoding="async" data-keep-pos="1">' +
        '<span class="da-scrim" aria-hidden="true"></span>' +
        '<span class="da-rail" aria-hidden="true"><span class="da-num">' + num + '</span><span class="da-rail-t">' + esc(c.t) + '</span></span>' +
        '<span class="da-body">' +
          '<span class="da-meta"><span class="da-step">' + num + '</span><span class="da-sep" aria-hidden="true"></span><time class="da-time">' + esc(c.time) + '</time></span>' +
          '<span class="da-title">' + esc(c.t) + '</span>' +
          '<span class="da-desc">' + esc(c.d) + '</span>' +
        '</span>' +
        (ph.credit ? '<span class="da-credit">' + esc(ph.credit) + '</span>' : '') +
      '</button>';
    });
    return html + '</div>';
  }
  function setDayAcc(i){
    var host = document.querySelector('#dayPlan .day-acc');
    if (!host) return;
    var panels = host.querySelectorAll('.da-panel');
    if (i < 0 || i >= panels.length) return;
    state.dayAcc = i;
    for (var k = 0; k < panels.length; k++) {
      var on = k === i;
      if (on) panels[k].classList.add('is-open'); else panels[k].classList.remove('is-open');
      panels[k].setAttribute('aria-expanded', on ? 'true' : 'false');
    }
  }
  function dayHTML(){
    var u = L().ui;
    var loc = dayLoc();
    var course = loc.course || [];
    var first = course.length ? course[0].time : '10:00';
    var last = course.length ? course[course.length - 1].time : '14:30';
    /* arrival + any in-between stop (café & lunch) stay as a quiet row list below the accordion */
    var mid = course.length >= 3 ? course.slice(2, course.length - 1) : [];
    var extra = '<li class="de-row">' +
        '<span class="de-time"><time>' + esc(clockAdd(first, -10)) + '</time></span>' +
        '<span class="de-main"><span class="de-t">' + esc(u.dayArriveT) + '</span><span class="de-d">' + esc(u.dayArriveD) + '</span></span>' +
      '</li>';
    mid.forEach(function(c){
      extra += '<li class="de-row">' +
        '<span class="de-time"><time>' + esc(c.time) + '</time></span>' +
        '<span class="de-main"><span class="de-t">' + esc(c.t) + '</span><span class="de-d">' + esc(c.d) + '</span></span>' +
      '</li>';
    });
    return '<section class="sec day" id="dayPlan">' +
      '<div class="sec-head">' +
        '<div><p class="eyebrow">' + esc(u.dayLabel) + '</p><h2 class="sec-title">' + splitTitle(u.dayTitle) + '</h2></div>' +
        '<div class="day-tabs" role="group" aria-label="' + esc(u.districtsTitle) + '">' + dayTabsHTML() + '</div>' +
      '</div>' +
      '<p class="lede" style="margin-top:14px">' + esc(u.dayLede) + '</p>' +
      dayAccHTML(course) +
      '<ul class="day-extra">' + extra + '</ul>' +
      '<div class="day-foot">' +
        '<span>' + esc(fill(u.dayAfter, { time: clockAdd(last, 60) })) + '</span>' +
      '</div>' +
      '<p class="hint">' + esc(loc.note) + '</p>' +
    '</section>';
  }

  function leaveHTML(){
    var lv = L().leave;
    var pk = pkgList();
    var head = '<tr><th scope="col">' + esc(lv.firstCol) + '</th>' + pk.map(function(p){
      return '<th scope="col"><span class="spec-h">' + esc(PKG_SHORT[p.id] || p.name) + '</span><span class="spec-p">≈ ' + esc(altMoney(PRICE[p.id])) + '</span></th>';
    }).join('') + '</tr>';
    var body = lv.rows.map(function(r){
      return '<tr><th scope="row">' + esc(r.k) + '</th>' + r.v.map(function(v){
        if (!v) return '<td class="is-none">—</td>';
        return '<td' + (v === '✓' ? ' class="is-yes"' : '') + '>' + esc(v) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<section class="sec" id="homeLeave">' +
      '<div class="sec-head"><div><p class="eyebrow">' + esc(lv.label) + '</p><h2 class="sec-title">' + splitTitle(lv.title) + '</h2></div></div>' +
      '<p class="lede" style="margin-top:14px">' + esc(lv.lede) + '</p>' +
      '<div class="spec-wrap"><table class="spec"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="hint">' + esc(lv.note) + '</p>' +
    '</section>';
  }

  function partnerPhotos(){
    var out = [];
    partnerList().forEach(function(p){
      out = out.concat([p.hero], p.grid || [], p.work || []);
    });
    return out;
  }

  function partnerBlockHTML(p, offset, n){
    var grid = p.grid || [];
    var work = p.work || [];
    var cells = grid.map(function(ph, j){
      return '<figure class="cb-cell">' +
        '<button type="button" data-act="album-open" data-id="' + esc(p.id) + '" data-i="' + (1 + j) + '" aria-label="' + esc(ph.t) + '">' +
          '<img src="' + esc(imgSrc(ph.img)) + '" alt="' + esc(ph.t) + '" loading="lazy">' +
          '<span class="n" aria-hidden="true">' + ('0' + (j + 1)) + '</span>' +
        '</button>' +
      '</figure>';
    }).join('');
    var workCells = work.map(function(ph, j){
      var wn = grid.length + j + 1;
      return '<figure class="cb-cell is-portrait">' +
        '<button type="button" data-act="album-open" data-id="' + esc(p.id) + '" data-i="' + (1 + grid.length + j) + '" aria-label="' + esc(ph.t) + '">' +
          '<img src="' + esc(imgSrc(ph.img)) + '" alt="' + esc(ph.t) + '" loading="lazy">' +
          '<span class="n" aria-hidden="true">' + ('0' + wn) + '</span>' +
        '</button>' +
      '</figure>';
    }).join('');
    var workBlock = work.length ?
      '<div class="cb-sub"><p class="label">' + esc(p.workLabel || '') + '</p>' +
        (p.workTitle ? '<h3>' + esc(p.workTitle) + '</h3>' : '') + '</div>' +
      '<div class="cb-grid work' + (work.length === 4 ? ' quad' : work.length === 3 ? ' tri' : '') + '">' + workCells + '</div>' : '';
    return '<article class="cb" id="partner-' + esc(p.id || ('p' + n)) + '">' +
      '<div class="sec-head">' +
        '<div><p class="eyebrow">' + esc(p.label) + ' · ' + ('0' + ((n || 0) + 1)) + '</p>' +
        '<h2 class="sec-title cb-name">' + esc(p.name) + '<span class="cb-place">' + esc(p.place) + '</span></h2></div>' +
        '<p class="cb-plate" aria-hidden="true">' + esc(p.plate) + '</p>' +
      '</div>' +
      '<p class="lede" style="margin-top:14px">' + esc(p.lede) + '</p>' +
      (p.collab ? '<div class="cb-collab" role="note">' + p.collab.map(function(c){ return '<p>' + esc(c) + '</p>'; }).join('') + '</div>' : '') +
      '<p class="cb-look"><button type="button" class="cb-look-btn" data-act="album-open" data-id="' + esc(p.id) + '">' + esc(fill(ui('albumLookbook'), { n: albumCount(p.id) })) + ' <span aria-hidden="true">→</span></button></p>' +
      '<figure class="cb-hero' + (p.heroNatural ? ' is-natural' : '') + (p.hero.frame ? ' ' + p.hero.frame : '') + '">' +
        '<button type="button" data-act="album-open" data-id="' + esc(p.id) + '" data-i="0" aria-label="' + esc(p.hero.t) + '">' +
          '<img src="' + esc(imgSrc(p.hero.img)) + '" alt="' + esc(p.hero.t) + '">' +
        '</button>' +
        '<figcaption class="cb-cap">' + esc(p.hero.cap) + '</figcaption>' +
      '</figure>' +
      '<dl class="cb-facts">' + (p.facts || []).map(function(f){
        return '<div class="cb-fact"><dt>' + esc(f.k) + '</dt><dd>' + esc(f.v) + '</dd></div>';
      }).join('') + '</dl>' +
      (cells ? '<div class="cb-grid' + (grid.length === 2 ? ' duo' : '') + (p.gridSquare ? ' square' : '') + '">' + cells + '</div>' : '') +
      workBlock +
      '<p class="hint">' + esc(p.note) + '</p>' +
    '</article>';
  }

  var PARTNER_CHAPTER = { 'can-beauty': 'color', 'branme': 'color', 'lroom-seongsu': 'color', 'bunchilcat': 'color', 'chung-studio': 'photo', 'parkjun-seongsu-perfume': 'hair', 'eyesu-studio': 'photo', 'stickaround': 'photo', 'sam-studio': 'photo', 'daseebom': 'hair', 'la-bonheur-nana': 'photo' };
  var PARTNER_CHAPTERS = [
    { id: 'color', cat: 'pnCatColor', desc: 'pnColorDesc' },
    { id: 'hair', cat: 'pnCatHair', desc: 'pnHairDesc' },
    { id: 'photo', cat: 'pnCatPhoto', desc: 'pnPhotoDesc' },
    { id: 'addons', cat: 'pnCatAddons', desc: 'pnAddonsDesc' }
  ];

  function partnerPhotoOffsets(){
    var map = {}, off = 0;
    partnerList().forEach(function(p){
      map[p.id] = off;
      off += 1 + (p.grid || []).length + (p.work || []).length;
    });
    return map;
  }

  function partnerChapterOf(p){
    return PARTNER_CHAPTER[p.id] || 'photo';
  }

  function partnerCountText(n, isAddon){
    var u = L().ui;
    if (isAddon) return fill(u.pnAddonN || '{n}', { n: n });
    return fill(n === 1 ? (u.pnStudio1 || '{n}') : (u.pnStudioN || '{n}'), { n: n });
  }

  function chapterHeadHTML(no, title, desc, count){
    return '<header class="pch-head">' +
      '<p class="pch-no" aria-hidden="true">' + esc(no) + '</p>' +
      '<h2 class="pch-title">' + esc(title) + '</h2>' +
      '<p class="pch-count">' + esc(count) + '</p>' +
      '<p class="pch-desc">' + esc(desc) + '</p>' +
    '</header>';
  }

  function renderPartners(){
    var pg = L().pages.partners;
    var u = L().ui;
    var cur = state.pfilter || 'all';
    var offsets = partnerPhotoOffsets();
    var details = L().addonDetails || [];
    var html = tabHeroHTML('partners') + pageHead(pg.label, pg.title, pg.lede) + '<div class="wrap">';
    html += '<div class="pch-bar" role="group" aria-label="' + esc(u.pnBarLabel || '') + '">' +
      [['all', u.pnBarAll], ['color', u.pnCatColor], ['hair', u.pnCatHair], ['photo', u.pnCatPhoto], ['addons', u.pnCatAddons]].map(function(c){
        var on = cur === c[0];
        return '<button type="button" class="pch-chip' + (on ? ' is-on' : '') + '" data-act="pfilter" data-cat="' + c[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c[1]) + '</button>';
      }).join('') +
    '</div>';
    PARTNER_CHAPTERS.forEach(function(ch, ci){
      var no = '0' + (ci + 1);
      var hidden = cur !== 'all' && cur !== ch.id;
      var body = '';
      var countLabel = '';
      if (ch.id === 'addons') {
        countLabel = partnerCountText(details.length, true);
        body = '<div class="apx-grid">' + details.map(addonCardHTML).join('') + '</div>';
      } else {
        var list = partnerList().filter(function(p){ return partnerChapterOf(p) === ch.id; });
        countLabel = partnerCountText(list.length, false);
        body = list.map(function(p, i){ return partnerBlockHTML(p, offsets[p.id] || 0, i); }).join('');
      }
      html += '<section class="pch pch-' + ch.id + '" id="chapter-' + ch.id + '" data-chapter="' + ch.id + '"' + (hidden ? ' hidden' : '') + '>' +
        chapterHeadHTML(no, ui(ch.cat), ui(ch.desc), countLabel) + body +
      '</section>';
    });
    html += '</div>';
    $('#view-partners').innerHTML = html;
    armImages($('#view-partners'));
    armTabHero($('#view-partners'));
    applyFaceFrames($('#view-partners'));
  }

  function leaveDetailHTML(p){
    var lv = L().leave;
    var items = (lv.detail && lv.detail[p.id]) || [];
    if (!items.length) return '';
    return '<p class="label">' + esc(lv.detailTitle) + '</p>' +
      '<ul class="pkg-inc pkg-leave-list">' + items.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<p class="leave-hint">' + esc(lv.noteShort) + '</p>';
  }

  /* ---------- Your day timeline (How it works) + natural-dyeing add-on preview ----------
     Five generic steps, one district; copy lives in L().timeline (4 languages). The rail fill is
     driven by syncTimeline() and the steps reveal with [data-reveal] (staggered via --rd). */
  /* five step photos (real partner photos already in the folder, none on the rest of the home page) */
  var TL_STEP_IMG = [
    ['chung-studio-room-2.jpg', 'The sunlit white studio room with sofas and plants at Chung Studio.'],
    ['can-beauty-seasons.jpg', 'Four seasons of colour swatches on the wall at CAN BEAUTY.'],
    ['parkjun-wedding-makeup.jpg', 'Wedding and photo-session hair and makeup at PARKJUN BEAUTYLAB.'],
    ['sam-studio-portrait-7.jpg', 'A profile portrait in a navy blazer on a soft grey backdrop at SAM STUDIO.'],
    ['leesle-norigae.jpg', 'A finished hand-made norigae in a hanok courtyard at LEESLE Insadong.']
  ];
  function timelineHTML(){
    var tl = L().timeline;
    if (!tl) return '';
    var steps = tl.steps || [];
    var pv = tl.preview || {};
    var rows = steps.map(function(s, i){
      var im = TL_STEP_IMG[i] || [];
      var img = im[0] || '';
      var alt = img ? altFor(img, '') : '';
      if (img && !alt) {
        var adList = L().addons || [];
        for (var ai = 0; ai < adList.length; ai++) { if (adList[ai].img === img && adList[ai].alt) { alt = adList[ai].alt; break; } }
      }
      if (img && !alt) alt = im[1] || '';
      /* Steps 02–04: a compact muted location line — district pills jump to that district's venue details */
      var locLine = '';
      if (i >= 1 && i <= 3) {
        var vdV = L().venueDetail;
        if (vdV) {
          locLine = '<p class="tl-loc"><span class="tl-loc-k">' + esc(vdV.tlWhere) + '</span>' +
            '<span class="tl-loc-pills">' + (L().locations || []).map(function(loc, li){
              var nm = (vdV.short && vdV.short[loc.id]) || districtLabel(loc.id);
              return (li ? '<span class="tl-loc-sep" aria-hidden="true">·</span>' : '') +
                '<button type="button" class="tl-pill" data-act="venue-go" data-district="' + esc(loc.id) + '" aria-label="' + esc(fill(vdV.pillAria, { d: districtLabel(loc.id) })) + '">' + esc(nm) + '</button>';
            }).join('') + '<span class="tl-loc-go" aria-hidden="true">→</span></span></p>';
        }
      }
      return '<li class="tl-item" data-reveal style="--rd:' + (i * 80) + 'ms">' +
        '<span class="tl-no" aria-hidden="true">' + ('0' + (i + 1)) + '</span>' +
        '<div class="tl-copy">' +
          '<p class="tl-meta">' + esc(s.m) + '</p>' +
          '<h3 class="tl-title">' + esc(s.t) + '</h3>' +
          '<p class="tl-desc">' + esc(s.d) + '</p>' +
          locLine +
        '</div>' +
        (img ? '<figure class="tl-shot"><img src="' + esc(img) + '" alt="' + esc(alt) + '" style="object-position:' + (HOME_POS[img] || '50% 50%') + '" loading="lazy"></figure>' : '') +
      '</li>';
    }).join('');
    var pvHTML = pv.img ?
      '<aside class="tl-pv" id="homePreview" data-reveal>' +
        '<div class="tl-pv-copy">' +
          '<p class="kicker">' + esc(pv.kicker) + '</p>' +
          '<h3 class="tl-pv-title">' + splitTitle(pv.title) + '</h3>' +
          '<p class="tl-pv-text">' + esc(pv.d) + '</p>' +
          '<span class="tl-pv-status">' + esc(pv.status) + '</span>' +
          '<p class="tl-pv-cap">' + esc(pv.cap) + '</p>' +
        '</div>' +
        '<figure class="tl-pv-media">' +
          '<img src="' + esc(pv.img) + '" alt="' + esc(pv.alt) + '" loading="lazy">' +
        '</figure>' +
      '</aside>' : '';
    return '<section class="tl-sec" id="homeTimeline">' +
      '<div class="tl-wrap">' +
        '<div class="tl-grid">' +
          '<header class="tl-head">' +
            '<p class="kicker">' + esc(tl.kicker) + '</p>' +
            '<h2 class="s-title">' + splitTitle(tl.title) + '</h2>' +
            '<p class="s-lede">' + esc(tl.lede) + '</p>' +
            '<p class="tl-foot">' + esc(tl.foot) + '</p>' +
          '</header>' +
          '<div class="tl-body">' +
            '<div class="tl-rail" aria-hidden="true"><i id="tlFill"></i></div>' +
            '<ol class="tl-list">' + rows + '</ol>' +
          '</div>' +
        '</div>' +
        pvHTML +
      '</div>' +
    '</section>';
  }

  /* ---------- compact 3-tier package comparison (home, before FAQ) ----------
     Values are read from the current package data only: time = packages[].hours,
     rows = L().leave.rows (the same rows as the booking page 'what you leave with' table).
     Nothing is added here that the packages do not already include. */
  function compareHTML(){
    var cmp = L().compare;
    if (!cmp) return '';
    var pk = pkgList();
    var lv = L().leave;
    var rows = [{ k: cmp.time, v: pk.map(function(p){ return p.hours; }) }].concat((lv && lv.rows) || []);
    var shortK = cmp.rows || [];
    var head = '<tr>' +
      '<th scope="col"><span class="cmp-corner">' + esc(cmp.col) + '</span></th>' +
      pk.map(function(p){
        var sig = p.id === 'signature';
        var on = state.pkg === p.id;
        return '<th scope="col" class="cmp-col' + (sig ? ' is-sig' : '') + '">' +
          '<span class="cmp-tag-slot">' + (sig ? '<span class="cmp-tag">' + esc(cmp.tag) + '</span>' : '') + '</span>' +
          '<span class="cmp-name">' + esc(p.name) + '</span>' +
          '<span class="cmp-price">' + fmtCurHTML(PRICE[p.id]) + '</span>' +
          '<span class="cmp-usd">' + esc(refSub(PRICE[p.id], p.usd)) + '</span>' +
          '<button type="button" class="cmp-pick' + (on ? ' is-on' : '') + '" data-act="pick-pkg" data-pkg="' + esc(p.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span class="cmp-pick-k">' + esc(on ? cmp.picked : cmp.pick) + '</span></button>' +
        '</th>';
      }).join('') + '</tr>';
    var body = rows.map(function(r, ri){
      var label = (ri > 0 && shortK[ri - 1]) ? shortK[ri - 1] : r.k;
      return '<tr><th scope="row">' + esc(label) + '</th>' + pk.map(function(p, i){
        var v = r.v && r.v[i];
        var sigCls = p.id === 'signature' ? ' is-sig' : '';
        if (!v) return '<td class="is-none' + sigCls + '">—</td>';
        if (v === '✓') return '<td class="is-yes' + sigCls + '">✓</td>';
        return '<td' + (sigCls ? ' class="' + sigCls.trim() + '"' : '') + '>' + esc(v) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<section class="cmp-sec" id="homeCompare">' +
      '<div class="cmp-wrap">' +
        '<header class="cmp-head">' +
          '<div class="cmp-tool"><p class="kicker">' + esc(cmp.kicker) + '</p>' + curSwBlockHTML() + '</div>' +
          '<h2 class="s-title">' + splitTitle(cmp.title) + '</h2>' +
          '<p class="s-lede">' + esc(cmp.lede) + '</p>' +
        '</header>' +
        '<div class="cmp-scroll"><table class="cmp"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
        '<p class="cmp-note">' + esc(cmp.note) + '</p>' +
      '</div>' +
    '</section>';
  }

  function faqHTML(){
    var u = L().ui;
    var items = L().faq || [];
    return '<section class="faq-sec" id="homeFaq">' +
      '<div class="faq-wrap">' +
        '<div class="faq-head">' +
          '<p class="kicker">FAQ</p>' +
          '<h2 class="s-title">' + splitTitle(u.faqTitle) + '</h2>' +
          '<p class="s-lede">' + esc(u.faqLede) + '</p>' +
        '</div>' +
        '<div class="faq">' + items.map(function(it, i){
          var id = 'q' + i;
          var open = !!state.open[id];
          return '<article class="faq-item' + (open ? ' is-open' : '') + '" data-reveal style="--rd:' + (i * 45) + 'ms">' +
            '<button type="button" class="faq-q" data-act="acc" data-id="' + id + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="faq-a-' + i + '">' +
              '<span class="faq-no">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
              '<span class="faq-t">' + esc(it.q) + '</span>' +
              '<span class="ntc-ico" aria-hidden="true"></span>' +
            '</button>' +
            '<div class="faq-a" id="faq-a-' + i + '" aria-hidden="' + (open ? 'false' : 'true') + '"><div class="faq-a-in"><p>' + esc(it.a) + '</p></div></div>' +
          '</article>';
        }).join('') + '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- Home · photo delivery timeline (slim 1px hairline card, right below What to bring) ----------
     Facts only: all original unedited photos within 24 h (same day – next day); retouched portraits are
     delivered by studio timeline (same/next day STICKAROUND & EYES'U · 3 days SAM STUDIO · 7–14 days others);
     both via Google Drive / Email. No express fee is stated here — prints or express
     retouching are asked on WhatsApp. Copy lives in L().delivery (5 languages). */
  function deliveryHTML(){
    var dl = L().delivery;
    if (!dl) return '';
    var rows = (dl.rows || []).map(function(r){
      return '<div class="dlv-row">' +
        '<span class="dlv-k">' + esc(r.k) + '</span>' +
        '<span class="dlv-v">' + esc(r.v) + (r.sub ? '<em>' + esc(r.sub) + '</em>' : '') + '</span>' +
        '<span class="dlv-h">' + esc(r.how || '') + '</span>' +
      '</div>';
    }).join('');
    return '<div class="dlv" id="homeDelivery">' +
      '<div class="dlv-head"><p class="kicker">' + esc(dl.kicker) + '</p><h3 class="dlv-title">' + splitTitle(dl.title) + '</h3></div>' +
      '<div class="dlv-card">' +
        '<div class="dlv-row dlv-th"><span class="dlv-k">' + esc(dl.colItem) + '</span><span class="dlv-v">' + esc(dl.colWhen) + '</span><span class="dlv-h">' + esc(dl.colHow) + '</span></div>' +
        rows +
      '</div>' +
      (dl.note ? '<p class="dlv-note">' + esc(dl.note) + '</p>' : '') +
    '</div>';
  }

  function prepHTML(){
    var pr = L().prep;
    if (!pr) return '';
    return '<section class="prep-sec" id="homePrep">' +
      '<div class="prep-wrap">' +
        '<div class="prep-head">' +
          '<p class="kicker">' + esc(pr.kicker) + '</p>' +
          '<h2 class="s-title">' + splitTitle(pr.title) + '</h2>' +
          '<p class="s-lede">' + esc(pr.lede) + '</p>' +
        '</div>' +
        '<div class="prep-card">' +
          '<ol class="prep-list">' + (pr.items || []).map(function(it, i){
            return '<li class="prep-item" data-reveal style="--rd:' + (i * 60) + 'ms">' +
              '<span class="prep-no" aria-hidden="true">' + ('0' + (i + 1)) + '</span>' +
              '<div class="prep-body"><h3 class="prep-t">' + esc(it.t) + '</h3><p class="prep-d">' + esc(it.d) + '</p></div>' +
            '</li>';
          }).join('') + '</ol>' +
          (pr.note ? '<p class="prep-foot">' + esc(pr.note) + '</p>' : '') +
        '</div>' +
        deliveryHTML() +
      '</div>' +
    '</section>';
  }

  /* ---------- Home · AI Concierge Q&A ----------
     100% client-side and grounded: every answer lives in the five language data blocks (L().qa),
     matched by multilingual keyword tokens. No network call, no generative model. User text is
     only ever written with textContent, and the WhatsApp fallback prefills the exact question. */
  var QA_CHIPS = ['booking', 'language', 'group', 'duration', 'prep', 'cancel', 'pickup', 'luggage'];
  var QA_KB = [
    { id: 'booking', keys: ['book', 'booking', 'reserve', 'reservation', 'pay', 'payment', 'paypal', 'deposit', 'invoice', 'prepay', 'prepayment', 'credit card', 'bank transfer', 'how to book', 'booking request', 'card payment', 'pay in advance', '결제', '예약', '페이팔', '카드', '선결제', '입금', '예약금', '카드결제', '예약 방법', '如何预约', '如何預約', '怎么预约', '怎么預約', '预约', '預約', '预订', '預訂', '支付', '付款', '定金', '如何付款', '予約', '支払い', '支払', '決済', '前払い', '事前決済', '支払方法'] },
    { id: 'language', keys: ['english', 'japanese', 'chinese', 'language', 'languages', 'translate', 'translator', 'translation', 'interpreter', 'interpretation', 'spanish', 'french', 'speak', 'speaking', '영어', '일본어', '중국어', '일어', '중국말', '통역', '번역', '언어', '영어로', '英语', '日语', '中文', '汉语', '英文', '日文', '翻译', '口译', '会说', '说英语', '英語', '日本語', '中国語', '通訳', '翻訳', '言語', '話せ', '話せる'] },
    { id: 'group', keys: ['solo', 'alone', 'by myself', 'myself', 'single', 'couple', 'couples', 'friend', 'friends', 'group', 'party', 'family', 'husband', 'wife', 'boyfriend', 'girlfriend', 'two people', '2 people', 'together', 'with my', '혼자', '친구', '커플', '연인', '남자친구', '여자친구', '가족', '일행', '둘', '같이', '함께', '친구랑', '一个人', '一個人', '一人', '单独', '單獨', '朋友', '情侣', '情侶', '一起', '两人', '兩人', '一个人去', '一人去', '友達', 'カップル', 'ふたり', '2人', '二人', '家族', '一緒', 'ひとり', 'グループ', '友人'] },
    { id: 'duration', keys: ['how long', 'long', 'duration', 'hours', 'hour', 'how many hours', 'start time', 'starts', 'start', 'finish', 'what time', 'end time', 'schedule', 'takes', '소요', '몇 시간', '시간', '언제', '시작', '끝', '오전', '오후', '일정', '소요 시간', '몇시', '时长', '多长时间', '多久', '几小时', '開始', '开始', '几点', '幾點', '所需时间', '所要', '時間', '何時間', '開始', '終了', 'スケジュール', '何時'] },
    { id: 'prep', keys: ['wear', 'outfit', 'clothes', 'dress code', 'dress', 'prepare', 'preparation', 'prep', 'bare face', 'bare skin', 'contact lens', 'contact lenses', 'coloured lens', 'colored lens', 'no makeup', 'makeup free', 'hair wash', 'wash my hair', 'clean hair', 'dry hair', 'what to bring', 'bring', '오늘 뭐', '옷', '복장', '준비', '노메이크업', '렌즈', '머리 감', '세수', '가져', '무엇을 입', '穿什么', '穿什麼', '服装', '服裝', '准备', '準備', '素颜', '素顏', '隐形眼镜', '隱形眼鏡', '带什么', '帶什麼', '何着て', '準備', 'すっぴん', 'カラコン', 'コンタクト', '持ち物', '髪を洗'] },
    { id: 'cancel', keys: ['cancel', 'cancellation', 'cancelled', 'reschedule', 'rescheduling', 'refund', 'refunds', 'late', 'no-show', 'no show', 'noshow', '24 hours', '24h', '24 hour', 'change date', 'change the date', '취소', '환불', '변경', '지각', '노쇼', '늦', '늦게', '24시간', '날짜 변경', '取消', '退款', '改期', '迟到', '遲到', '改時間', '改时间', '24小时', '24小時', 'キャンセル', '返金', '変更', '遅刻', '遅れ', 'ノーショー', '日時変更'] },
    { id: 'pickup', keys: ['airport', 'pickup', 'pick up', 'pick-up', 'pickups', 'transfer', 'private car', 'car', 'taxi', 'incheon', 'icn', 'gimpo', 'driver', '공항', '픽업', '리무진', '택시', '인천', '김포', '차량', '机场', '機場', '接机', '接機', '接送', '接送机', '仁川', '打车', '打車', '空港', '送迎', 'ピックアップ', '空港送迎', '仁川', 'タクシー', '車'] },
    { id: 'luggage', keys: ['luggage', 'suitcase', 'suitcases', 'bag', 'bags', 'backpack', 'storage', 'locker', 'luggage storage', 'rain', 'raining', 'rainy', 'umbrella', 'weather', 'typhoon', 'snow', 'storm', 'bad weather', '짐', '캐리어', '가방', '보관', '맡길', '비', '우천', '날씨', '태풍', '우산', '눈', '行李', '寄存', '下雨', '雨天', '天气', '天氣', '雨伞', '雨傘', '台风', '颱風', '下雨天', '荷物', 'スーツケース', '預かり', '雨', '傘', '天気', '台風', '荷物預け', '雪'] },
    { id: 'price', keys: ['price', 'prices', 'cost', 'costs', 'how much', 'expensive', 'cheap', 'fee', 'fees', 'pricing', 'package price', 'total', 'budget', '가격', '얼마', '비용', '요금', '총액', '가격표', '비싸', '价格', '價格', '多少钱', '多少錢', '费用', '費用', '总价', '總價', '便宜', '贵', '貴', '料金', '値段', 'いくら', '価格', '費用', '高い', '安い', '合計'] },
    { id: 'district', keys: ['where', 'location', 'locations', 'address', 'map', 'myeongdong', 'seongsu', 'jongno', 'anguk', 'insadong', 'dongmyo', 'chungmuro', 'station', 'subway', 'exit', 'get there', 'how to get', 'area', 'district', 'meeting point', '어디', '위치', '주소', '장소', '명동', '성수', '종로', '안국', '인사동', '동묘', '충무로', '지하철', '출구', '만나는', '집합', '어느 동네', '哪里', '哪裡', '在哪', '地址', '明洞', '圣水', '聖水', '钟路', '鍾路', '安国', '安國', '仁寺洞', '地铁', '地鐵', '出口', '集合', 'どこ', '場所', '住所', '明洞', '聖水', '鍾路', '安国', '仁寺洞', '駅', '地下鉄', '出口', '待ち合わせ', 'エリア', '地域'] },
    { id: 'photo', keys: ['photo', 'photos', 'photograph', 'photography', 'portrait', 'portraits', 'picture', 'pictures', 'shoot', 'shooting', 'retouch', 'retouched', 'retouching', 'concept', 'concepts', 'original', 'originals', 'file', 'files', 'delivery', 'deliver', 'how many photos', '사진', '화보', '인물', '보정', '원본', '컨셉', '포트레이트', '촬영', '몇 장', '사진 몇', '照片', '拍照', '拍摄', '拍攝', '修图', '修圖', '精修', '原片', '张', '寫真', '写真', '撮影', 'レタッチ', '修正', 'データ', '何枚', 'ポートレート'] },
    { id: 'color', keys: ['color', 'colour', 'personal color', 'personal colour', 'drape', 'draping', 'palette', 'undertone', 'season', 'color analysis', 'colour analysis', '퍼스널컬러', '퍼스널 컬러', '컬러', '퍼컬', '진단', '컬러 진단', '色彩', '肤色', '膚色', '色调', '色調', '颜色', '顏色', '诊断', '診斷', '色診断', 'パーソナルカラー', '似合う色', 'パレット'] },
    { id: 'makeup', keys: ['makeup', 'make-up', 'make up', 'hair and makeup', 'hair & makeup', 'hairstyle', 'hairstyling', 'hairdo', 'styling', 'hair', '메이크업', '헤어', '머리', '화장', 'ヘアメイク', 'メイク', 'ヘア', '化妆', '化妝', '发型', '髮型', '头发', '頭髮', '造型', '美容'] },
    { id: 'addons', keys: ['add-on', 'addon', 'add-ons', 'add ons', 'add on', 'addons', 'extra', 'extras', 'option', 'options', 'lookbook', 'reel', 'shopping', 'olive young', 'spa', 'facial', 'skincare', 'skin care', 'head spa', 'headspa', 'skin lounge', 'rxpert', 'mcs', '헤드스파', '스킨라운지', '알엑스퍼트', 'ヘッドスパ', 'スキンラウンジ', '头疗', '頭療', 'norigae', 'maedeup', 'seal', 'stamp', 'engraving', 'eorayeon', 'yhlayuen', '어라연', '전각', 'dyeing', 'indigo', 'leather', 'wallet', 'hanbok', 'class', 'activity', 'activities', '추가', '애드온', '옵션', '룩북', '릴스', '쇼핑', '올리브영', '스파', '피부', '노리개', '매듭', '도장', '인장', '염색', '쪽', '가죽', '지갑', '체험', '클래스', '加购', '加購', '附加', '额外', '額外', '选项', '選項', '购物', '購物', '韩服', '韓服', '手工艺', '手藝', '印章', '染色', '皮革', '体验', '體驗', '课程', '課程', '追加', 'オプション', 'お買い物', 'ショッピング', 'スパ', 'フェイシャル', 'ノリゲ', 'メドゥプ', '印鑑', '篆刻', '藍染', 'レザー', '財布', '体験', 'クラス'] },
    { id: 'contact', keys: ['contact', 'whatsapp', 'whats app', 'kakao', 'kakaotalk', 'kakao talk', 'email', 'e-mail', 'mail', 'instagram', 'phone', 'call', 'number', 'reply', 'response', 'inquiry', '연락', '왓츠앱', '카톡', '카카오', '카카오톡', '이메일', '메일', '인스타', '인스타그램', '전화', '번호', '답장', '문의', '상담', '联系', '聯繫', '联系方式', '聯絡方式', '邮箱', '郵箱', '微信', '回复', '回覆', '回覆時間', 'インスタ', '連絡', 'メール', '電話', '番号', '返信', '問い合わせ', '相談'] }
  ];
  var QA_COMPILED = null;
  function qaNorm(s){ return String(s == null ? '' : s).toLowerCase().replace(/[\u3000\s]+/g, ' ').trim(); }
  function qaCompile(){
    if (QA_COMPILED) return QA_COMPILED;
    QA_COMPILED = QA_KB.map(function(t){
      return { id: t.id, items: t.keys.map(function(k){
        var kk = qaNorm(k);
        var latin = /^[a-z0-9 '&/-]+$/.test(kk);
        return {
          k: kk,
          w: kk.length >= 8 ? 4 : (kk.length >= 4 ? 3 : 2),
          re: latin ? new RegExp('(^|[^a-z0-9])' + kk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^a-z0-9])') : null
        };
      }) };
    });
    return QA_COMPILED;
  }
  function qaMatch(text){
    var q = qaNorm(text);
    if (!q) return null;
    var list = qaCompile(), best = null, bestS = 0, priceS = 0;
    for (var i = 0; i < list.length; i++) {
      var sc = 0, items = list[i].items;
      for (var j = 0; j < items.length; j++) {
        var it = items[j];
        if (it.re) { if (it.re.test(q)) sc += it.w; }
        else if (q.indexOf(it.k) !== -1) sc += it.w;
      }
      if (list[i].id === 'price') priceS = sc;
      if (sc > bestS) { bestS = sc; best = list[i].id; }
    }
    /* a price question ("How much is the Signature package for 2 people?") must get the price answer, not the group-size one */
    if (priceS >= 2 && priceS >= bestS) return 'price';
    return bestS >= 2 ? best : null;
  }
  function qaFill(text){
    return String(text == null ? '' : text).replace(/\{(p_essential|p_signature|p_vip|pickup)\}/g, function(m, k){
      if (k === 'pickup') return moneyDualText(ADDON_PRICE.airport || 110000);
      return moneyDualText(PRICE[k.slice(2)] || 0);
    });
  }
  function qaHTML(){
    var qa = L().qa;
    if (!qa) return '';
    var chips = qa.chips || {};
    var ans = qa.answers || {};
    return '<section class="qa-sec" id="homeQa">' +
      '<div class="qa-wrap">' +
        '<header class="qa-head">' +
          '<p class="kicker">' + esc(qa.kicker) + '</p>' +
          '<h2 class="s-title">' + splitTitle(qa.title) + '</h2>' +
          '<p class="s-lede">' + esc(qa.lede) + '</p>' +
        '</header>' +
        '<div class="qa-card">' +
          '<div class="qa-chips" role="group" aria-label="' + esc(qa.chipsAria || qa.title) + '">' +
            QA_CHIPS.filter(function(id){ return !!ans[id]; }).map(function(id){
              return '<button type="button" class="qa-chip" data-act="qa-chip" data-id="' + esc(id) + '" aria-pressed="false">' + esc(chips[id] || '') + '</button>';
            }).join('') +
          '</div>' +
          '<form class="qa-form" id="qaForm" autocomplete="off" novalidate>' +
            '<label class="qa-sr" for="qaInput">' + esc(qa.placeholder || '') + '</label>' +
            '<input class="qa-input" id="qaInput" name="qa" type="text" maxlength="240" placeholder="' + esc(qa.placeholder || '') + '" enterkeyhint="send">' +
            '<button type="submit" class="qa-send">' + esc(qa.ask || 'Ask') + '</button>' +
          '</form>' +
          '<div class="qa-thread" id="qaThread" aria-live="polite"></div>' +
          '<p class="qa-note">' + esc(qa.note || '') + '</p>' +
        '</div>' +
      '</div>' +
    '</section>';
  }
  /* The thread is built with DOM nodes + textContent only — a typed question can never become HTML. */
  function paintQa(){
    var box = document.getElementById('qaThread');
    if (!box) return;
    var qa = L().qa || {};
    while (box.firstChild) box.removeChild(box.firstChild);
    var chips = document.querySelectorAll('#homeQa .qa-chip');
    for (var c = 0; c < chips.length; c++) {
      var on = !!(state.qa && state.qa.q && chips[c].getAttribute('data-id') === state.qa.id);
      chips[c].classList.toggle('is-on', on);
      chips[c].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    if (!state.qa || !state.qa.q) return;
    var doc = box.ownerDocument;
    var matched = !!state.qa.id && !!(qa.answers || {})[state.qa.id];
    var qRow = doc.createElement('div'); qRow.className = 'qa-q-row';
    var who = doc.createElement('span'); who.className = 'qa-who'; who.textContent = qa.you || '';
    var qt = doc.createElement('p'); qt.className = 'qa-q-text'; qt.textContent = state.qa.q;
    qRow.appendChild(who); qRow.appendChild(qt);
    var aRow = doc.createElement('div'); aRow.className = 'qa-a-row';
    var who2 = doc.createElement('span'); who2.className = 'qa-who'; who2.textContent = qa.bot || '';
    var at = doc.createElement('p'); at.className = 'qa-a-text';
    at.textContent = matched ? qaFill(qa.answers[state.qa.id]) : (qa.fallback || '');
    var foot = doc.createElement('div'); foot.className = 'qa-foot';
    var wa = doc.createElement('a');
    wa.className = 'qa-wa' + (matched ? '' : ' is-emph');
    wa.href = 'https://wa.me/821048510451?text=' + encodeURIComponent(state.qa.q);
    wa.target = '_blank'; wa.rel = 'noopener';
    wa.textContent = (qa.wa || 'Ask on WhatsApp') + ' ↗';
    foot.appendChild(wa);
    var hint = doc.createElement('p'); hint.className = 'qa-hint';
    hint.textContent = matched ? (qa.waHint || '') : (qa.fallbackHint || '');
    foot.appendChild(hint);
    aRow.appendChild(who2); aRow.appendChild(at); aRow.appendChild(foot);
    box.appendChild(qRow); box.appendChild(aRow);
    var inp = document.getElementById('qaInput');
    if (inp && !inp.value) inp.value = state.qa.q;
  }
  function askQa(raw, id){
    var q = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().slice(0, 240);
    if (!q) return;
    state.qa = { q: q, id: id || '' };
    var inp = document.getElementById('qaInput');
    if (inp && inp.value !== q) inp.value = q;
    paintQa();
  }

  function policyHTML(){
    var pl = L().policy;
    if (!pl) return '';
    return '<section class="pol-sec" id="homePolicy">' +
      '<div class="pol-wrap">' +
        '<div class="pol-head">' +
          '<p class="kicker">' + esc(pl.kicker) + '</p>' +
          '<h2 class="s-title">' + splitTitle(pl.title) + '</h2>' +
          '<p class="s-lede">' + esc(pl.lede) + '</p>' +
        '</div>' +
        '<div class="pol-card">' +
          '<ol class="pol-list">' + (pl.items || []).map(function(it, i){
            return '<li class="pol-item" data-reveal style="--rd:' + (i * 60) + 'ms">' +
              '<span class="pol-no" aria-hidden="true">' + ('0' + (i + 1)) + '</span>' +
              '<div class="pol-body"><h3 class="pol-t">' + esc(it.k) + '</h3><p class="pol-d">' + esc(it.d) + '</p></div>' +
            '</li>';
          }).join('') + '</ol>' +
          (pl.note ? '<p class="pol-foot">' + esc(pl.note) + '</p>' : '') +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- Booking Confirmation Guarantee (4 promises · 5 languages) ----------
     One wording everywhere: invoice step, quote sheet, home block, FAQ, policy and Terms. Copy lives in L().guarantee. */
  function guaranteeListHTML(){
    var g = L().guarantee;
    if (!g || !g.items) return '';
    return '<ol class="guar-list">' + g.items.map(function(it, i){
      return '<li class="guar-item"><span class="guar-no" aria-hidden="true">' + ('0' + (i + 1)) + '</span>' +
        '<span class="guar-t">' + esc(it) + '</span></li>';
    }).join('') + '</ol>';
  }
  function guaranteeInlineHTML(id){
    var g = L().guarantee;
    if (!g) return '';
    return '<div class="guar guar-inline"' + (id ? ' id="' + esc(id) + '"' : '') + '>' +
      '<p class="guar-k">' + esc(g.kicker) + '</p>' +
      guaranteeListHTML() +
    '</div>';
  }
  function guaranteeHTML(){
    var g = L().guarantee;
    if (!g) return '';
    return '<section class="guar-sec" id="homeGuarantee" aria-labelledby="guarTitle">' +
      '<div class="guar-wrap">' +
        '<h2 class="guar-title" id="guarTitle">' + esc(g.title) + '</h2>' +
        '<div class="guar-card">' + guaranteeListHTML() + '</div>' +
        '<p class="guar-foot"><button type="button" class="u-link" data-act="policy-go">' + esc((L().policy || {}).linkLabel || '') + ' <span aria-hidden="true">→</span></button></p>' +
      '</div>' +
    '</section>';
  }

  /* slim operator-trust hairline row above the footer */
  function renderTrust(){
    var tr = L().trust;
    var box = document.getElementById('ftrTrust');
    if (!box) return;
    if (!tr) { box.innerHTML = ''; return; }
    box.setAttribute('aria-label', tr.aria || '');
    box.innerHTML = '<div class="trust-in">' + (tr.items || []).map(function(it){
      return '<div class="trust-item"><span class="trust-k">' + esc(it.k) + '</span><span class="trust-v">' + esc(it.v) + '</span></div>';
    }).join('') + '</div>';
  }

  /* ---------- verified partner ratings & guest reviews ----------
     Each row is a Google Maps rating pulled for the exact partner studio / atelier on 2026-12-24.
     Do not add a row without a live, matching Google Maps listing (same name and address). */
  /* ---------- Google Maps reviews (fetched live from Google Maps on 2026-12-24, signed-in browser) ----------
     Each entry: p = partner id (matches REVIEW_ROWS), n = reviewer name as shown, r = stars, d = [n, unit] ago,
     l = original language, o = original text exactly as posted, t = {en, zh, zhtw, ja} translated text (o for the original language).
     Do not edit or add a review without re-fetching it from the matching Google Maps listing. */
  var GV_REVIEWS = window.SGT_REVIEWS || [];

  /* ---------- Gallery: every real, unique partner photo in the folder (58) — none AI, none duplicated ---------- */
  var GALLERY_MANIFEST = [{"img":"parkjun-wedding-makeup.jpg","cat":"makeup"},{"img":"can-beauty-drape-coral.jpg","cat":"color","w":1},{"img":"can-beauty-drape-teal.jpg","cat":"color","w":1},{"img":"can-beauty-salon.jpg","cat":"color","w":1},{"img":"can-beauty-walls.jpg","cat":"color","w":1},{"img":"can-beauty-seasons.jpg","cat":"color","w":1},{"img":"can-beauty-mirror.jpg","cat":"color","w":1},{"img":"can-beauty-logo.jpg","cat":"color","w":1},{"img":"parkjun-balayage.jpg","cat":"makeup"},{"img":"parkjun-layered-perm.jpg","cat":"makeup"},{"img":"parkjun-nana-perm.jpg","cat":"makeup"},{"img":"parkjun-seongsu-hero.jpg","cat":"makeup","w":1},{"img":"chung-studio-hero.jpg","cat":"studio","w":1},{"img":"chung-studio-portrait-1.jpg","cat":"studio"},{"img":"chung-studio-portrait-2.jpg","cat":"studio"},{"img":"chung-studio-portrait-3.jpg","cat":"studio"},{"img":"chung-studio-portrait-4.jpg","cat":"studio"},{"img":"chung-studio-portrait-5.jpg","cat":"studio"},{"img":"chung-studio-room-2.jpg","cat":"studio","w":1},{"img":"chung-studio-room-3.jpg","cat":"studio","w":1},{"img":"eyesu-portrait-pearl.jpg","cat":"studio"},{"img":"eyesu-studio-hero.jpg","cat":"studio","w":1},{"img":"eyesu-costume-room.jpg","cat":"studio","w":1},{"img":"eyesu-accessories.jpg","cat":"studio","w":1},{"img":"stickaround-hero.jpg","cat":"studio"},{"img":"stickaround-grid-1.jpg","cat":"studio"},{"img":"stickaround-grid-2.jpg","cat":"studio"},{"img":"stickaround-work-1.jpg","cat":"studio"},{"img":"stickaround-work-2.jpg","cat":"studio"},{"img":"stickaround-work-3.jpg","cat":"studio"},{"img":"sam-studio-hero.jpg","cat":"studio","w":1},{"img":"sam-studio-portrait-1.jpg","cat":"studio"},{"img":"sam-studio-portrait-2.jpg","cat":"studio"},{"img":"sam-studio-portrait-3.jpg","cat":"studio"},{"img":"sam-studio-portrait-4.jpg","cat":"studio"},{"img":"sam-studio-portrait-5.jpg","cat":"studio"},{"img":"sam-studio-portrait-6.jpg","cat":"studio"},{"img":"sam-studio-portrait-7.jpg","cat":"studio"},{"img":"sam-studio-portrait-8.jpg","cat":"studio"},{"img":"daseebom-hero.jpg","cat":"studio","w":1},{"img":"daseebom-exclusive-hanbok.jpg","cat":"studio"},{"img":"daseebom-exclusive-group.jpg","cat":"studio"},{"img":"daseebom-portraits.jpg","cat":"studio"},{"img":"daseebom-idphotos.jpg","cat":"studio"},{"img":"leesle-norigae.jpg","cat":"addons"},{"img":"leesle-class.jpg","cat":"addons"},{"img":"leesle-insadong.jpg","cat":"addons","w":1},{"img":"manolab-wallet.jpg","cat":"addons","w":1},{"img":"manolab-threads.jpg","cat":"addons","w":1},{"img":"manolab-craft.jpg","cat":"addons","w":1},{"img":"manolab-class.jpg","cat":"addons","w":1},{"img":"manolab-1.jpg","cat":"addons","w":1},{"img":"skinspa-reception-wide.jpg","cat":"addons","w":1},{"img":"skinspa-1.jpg","cat":"addons"},{"img":"rxpert-hero.jpg","cat":"addons","w":1},{"img":"eorayeon-experience.jpg","cat":"addons","w":1},{"img":"eorayeon-studio.jpg","cat":"addons","w":1},{"img":"eorayeon-seal.jpg","cat":"addons","w":1},{"img":"hanulmulbit-indigo-tee-rings.jpg","cat":"dye"},{"img":"hanulmulbit-indigo-tee-cloud.jpg","cat":"dye","w":1},{"img":"hanulmulbit-indigo-tee-spiral.jpg","cat":"dye"},{"img":"hanulmulbit-indigo-scarf-rings.jpg","cat":"dye","w":1},{"img":"branme-draping.jpg","cat":"color","w":1},{"img":"branme-sign.jpg","cat":"color","w":1},{"img":"branme-table.jpg","cat":"color"},{"img":"branme-drape.jpg","cat":"color"}];
  var GALLERY_POS = {"can-beauty-drape-coral.jpg":"54% 42%","can-beauty-drape-teal.jpg":"54% 42%","can-beauty-salon.jpg":"50% 50%","can-beauty-walls.jpg":"50% 45%","can-beauty-seasons.jpg":"50% 50%","can-beauty-mirror.jpg":"50% 45%","can-beauty-logo.jpg":"50% 50%","parkjun-wedding-makeup.jpg":"50% 16%","parkjun-balayage.jpg":"50% 16%","parkjun-layered-perm.jpg":"50% 16%","parkjun-nana-perm.jpg":"50% 22%","parkjun-seongsu-hero.jpg":"50% 50%","chung-studio-hero.jpg":"50% 50%","chung-studio-portrait-1.jpg":"50% 16%","chung-studio-portrait-2.jpg":"50% 16%","chung-studio-portrait-3.jpg":"50% 16%","chung-studio-portrait-4.jpg":"50% 18%","chung-studio-portrait-5.jpg":"50% 14%","chung-studio-room-2.jpg":"50% 50%","chung-studio-room-3.jpg":"50% 50%","eyesu-portrait-pearl.jpg":"50% 14%","eyesu-studio-hero.jpg":"50% 45%","eyesu-costume-room.jpg":"50% 30%","eyesu-accessories.jpg":"50% 50%","stickaround-hero.jpg":"55% 30%","stickaround-grid-1.jpg":"45% 22%","stickaround-grid-2.jpg":"56% 47%","stickaround-work-1.jpg":"44% 22%","stickaround-work-2.jpg":"44% 12%","stickaround-work-3.jpg":"50% 28%","sam-studio-hero.jpg":"50% 50%","sam-studio-portrait-1.jpg":"50% 13%","sam-studio-portrait-2.jpg":"50% 12%","sam-studio-portrait-3.jpg":"50% 14%","sam-studio-portrait-4.jpg":"50% 20%","sam-studio-portrait-5.jpg":"50% 16%","sam-studio-portrait-6.jpg":"50% 20%","sam-studio-portrait-7.jpg":"50% 14%","sam-studio-portrait-8.jpg":"50% 12%","daseebom-hero.jpg":"50% 30%","daseebom-exclusive-hanbok.jpg":"50% 18%","daseebom-exclusive-group.jpg":"50% 0%","daseebom-portraits.jpg":"50% 35%","daseebom-idphotos.jpg":"50% 30%","leesle-norigae.jpg":"50% 40%","leesle-class.jpg":"50% 20%","leesle-insadong.jpg":"50% 45%","manolab-wallet.jpg":"50% 50%","manolab-threads.jpg":"50% 45%","manolab-craft.jpg":"50% 45%","manolab-class.jpg":"50% 50%","skinspa-reception-wide.jpg":"100% 50%","eorayeon-experience.jpg":"50% 45%","eorayeon-studio.jpg":"50% 45%","eorayeon-seal.jpg":"50% 45%","hanulmulbit-indigo-tee-rings.jpg":"50% 50%","hanulmulbit-indigo-tee-cloud.jpg":"50% 50%","hanulmulbit-indigo-tee-spiral.jpg":"50% 40%","hanulmulbit-indigo-scarf-rings.jpg":"50% 50%","rxpert-hero.jpg":"50% 50%","manolab-1.jpg":"50% 50%","skinspa-1.jpg":"50% 50%","branme-sign.jpg":"50% 25%","branme-table.jpg":"50% 50%","branme-drape.jpg":"50% 50%","branme-draping.jpg":"50% 42%"};
  var GALLERY_T = {"leesle-norigae.jpg":{"en":"A finished norigae","zh":"完成的诺里开","zhtw":"完成的諾里開","ja":"完成したノリゲ","ko":"완성한 노리개"},"leesle-class.jpg":{"en":"The class table","zh":"体验桌","zhtw":"體驗桌","ja":"体験テーブル","ko":"체험 테이블"},"leesle-insadong.jpg":{"en":"The Insadong shopfront","zh":"仁寺洞的店面","zhtw":"仁寺洞的店面","ja":"仁寺洞の店構え","ko":"인사동 매장 외관"},"manolab-wallet.jpg":{"en":"Four leather designs","zh":"四款皮革作品","zhtw":"四款皮革作品","ja":"4種類のレザー作品","ko":"가죽 디자인 네 가지"},"manolab-threads.jpg":{"en":"Choosing the leather","zh":"挑选皮革","zhtw":"挑選皮革","ja":"レザーを選ぶ","ko":"가죽 고르기"},"manolab-craft.jpg":{"en":"At the workbench","zh":"工作台前","zhtw":"工作台前","ja":"作業台にて","ko":"작업대에서"},"manolab-class.jpg":{"en":"Finishing the edges","zh":"打磨边缘","zhtw":"打磨邊緣","ja":"コバ磨き","ko":"가장자리 마감"},"skinspa-reception-wide.jpg":{"en":"The reception counter","zh":"接待前台","zhtw":"接待櫃檯","ja":"受付カウンター","ko":"리셉션 카운터"},"eorayeon-experience.jpg":{"en":"Carving a seal by hand","zh":"手工刻印章","zhtw":"手工刻印章","ja":"印鑑を手彫り","ko":"도장 손 조각"},"eorayeon-studio.jpg":{"en":"Inside the atelier","zh":"工作室内部","zhtw":"工作室內部","ja":"アトリエの中","ko":"아틀리에 내부"},"eorayeon-seal.jpg":{"en":"The finished seal","zh":"刻好的印章","zhtw":"刻好的印章","ja":"完成した印鑑","ko":"완성된 도장"},"rxpert-hero.jpg":{"en":"Rxpert Skin Lounge, Seongsu","zh":"圣水 Rxpert Skin Lounge","zhtw":"聖水 Rxpert Skin Lounge","ja":"聖水 Rxpert Skin Lounge","ko":"성수 알엑스퍼트 스킨라운지"},"manolab-1.jpg":{"en":"Leather name-tag keyrings","zh":"皮革姓名牌钥匙扣","zhtw":"皮革名牌鑰匙圈","ja":"レザーネームタグキーホルダー","ko":"가죽 네임택 키링"},"skinspa-1.jpg":{"en":"Skin analysis consultation","zh":"皮肤分析咨询","zhtw":"皮膚分析諮詢","ja":"肌分析カウンセリング","ko":"피부 분석 상담"}};

  /* ---------- partner photos that used to travel inline ----------
     2026-12-31: the 6 base64 JPEGs (~780 KB) were extracted into real files under assets/ (the 5 here;
     branme-drape.jpg already lived at the site root with identical bytes). imgSrc() still resolves them by name. */
  var EXTRA_SRC = {"manolab-1.jpg":"assets/manolab-1.jpg","skinspa-1.jpg":"assets/skinspa-1.jpg","branme-sign.jpg":"assets/branme-sign.jpg","branme-table.jpg":"assets/branme-table.jpg","branme-drape.jpg":"branme-drape.jpg","branme-draping.jpg":"assets/branme-draping.jpg"};
  function imgSrc(name){ return EXTRA_SRC[name] || name; }

  /* ---------- face-safe framing ----------
     Every approved partner photo with people carries its face box (x0,y0,x1,y1 as 0-1 of the source).
     applyFaceFrames() reads each rendered image box and sets object-position so object-fit:cover never
     crops a face or head on any breakpoint (hero panels, partner cards, gallery, add-ons, modals). */
  var FACE_BOX = {
    'branme-draping.jpg': [1024, 768, 0.51, 0.123, 0.679, 0.633],
    'can-beauty-drape-coral.jpg': [1400, 933, 0.421, 0.093, 0.675, 0.779],
    'can-beauty-drape-teal.jpg': [1400, 933, 0.433, 0.072, 0.648, 0.706],
    'chung-studio-portrait-1.jpg': [1000, 1333, 0.438, 0.128, 0.605, 0.298],
    'chung-studio-portrait-2.jpg': [1000, 1333, 0.484, 0.127, 0.64, 0.287],
    'chung-studio-portrait-3.jpg': [1000, 1333, 0.37, 0.189, 0.584, 0.389],
    'chung-studio-portrait-4.jpg': [1000, 1333, 0.409, 0.204, 0.649, 0.463],
    'chung-studio-portrait-5.jpg': [1000, 1333, 0.393, 0.148, 0.679, 0.458],
    'daseebom-exclusive-group.jpg': [706, 880, 0.285, 0.075, 0.847, 0.529],
    'daseebom-exclusive-hanbok.jpg': [658, 880, 0.281, 0.205, 0.704, 0.663],
    'daseebom-hero.jpg': [998, 824, 0.579, 0.137, 0.745, 0.402],
    'eorayeon-experience.jpg': [750, 469, 0.243, 0.023, 0.733, 0.657],
    'eyesu-portrait-pearl.jpg': [900, 1200, 0.333, 0.185, 0.65, 0.509],
    'leejane-grid-1.jpg': [1200, 1673, 0.52, 0.173, 0.799, 0.377],
    'leejane-grid-2.jpg': [1200, 1673, 0.222, 0.402, 0.696, 0.579],
    'leejane-hero.jpg': [1600, 900, 0.572, 0.294, 0.746, 0.515],
    'leejane-work-1.jpg': [1200, 1670, 0.446, 0.309, 0.596, 0.465],
    'leejane-work-2.jpg': [1200, 1673, 0.319, 0.608, 0.513, 0.726],
    'leejane-work-3.jpg': [1200, 1670, 0.359, 0.402, 0.521, 0.566],
    'la-bonheur-nana-1.jpg': [1000, 1250, 0.50, 0.022, 0.602, 0.125],
    'la-bonheur-nana-2.jpg': [1000, 1400, 0.37, 0.108, 0.516, 0.217],
    'bunchilcat-1.jpg': [1000, 1333, 0.4765, 0.3071, 0.6914, 0.5264],
    'lroom-hero.jpg': [1600, 1200, 0.571, 0.115, 0.97, 0.856],
    'lroom-work-1.jpg': [1110, 1481, 0.295, 0.154, 0.659, 0.54],
    'lroom-work-2.jpg': [1054, 1406, 0.27, 0.3, 0.842, 0.798],
    'lroom-work-3.jpg': [1062, 1416, 0.212, 0.254, 0.743, 0.765],
    'lroom-work-4.jpg': [908, 1237, 0.164, 0.184, 0.812, 0.72],
    'manolab-craft.jpg': [773, 515, 0.434, 0.313, 0.549, 0.516],
    'parkjun-balayage.jpg': [900, 1200, 0.441, 0.2, 0.745, 0.508],
    'parkjun-layered-perm.jpg': [900, 1038, 0.428, 0.076, 0.689, 0.465],
    'parkjun-nana-perm.jpg': [900, 1200, 0.409, 0.202, 0.802, 0.626],
    'parkjun-wedding-makeup.jpg': [900, 1200, 0.334, 0.31, 0.703, 0.651],
    'rxpert-hero.jpg': [1200, 900, 0.05, 0.0, 0.63, 0.78],
    'sam-studio-portrait-1.jpg': [1000, 1500, 0.413, 0.117, 0.608, 0.291],
    'sam-studio-portrait-2.jpg': [1000, 1500, 0.403, 0.21, 0.693, 0.475],
    'sam-studio-portrait-3.jpg': [1000, 1500, 0.374, 0.145, 0.632, 0.389],
    'sam-studio-portrait-4.jpg': [1000, 1500, 0.397, 0.179, 0.545, 0.313],
    'sam-studio-portrait-5.jpg': [1000, 1500, 0.455, 0.189, 0.642, 0.355],
    'sam-studio-portrait-6.jpg': [1000, 1500, 0.419, 0.114, 0.589, 0.272],
    'sam-studio-portrait-7.jpg': [1000, 1500, 0.369, 0.205, 0.632, 0.443],
    'sam-studio-portrait-8.jpg': [1000, 1500, 0.461, 0.072, 0.646, 0.232],
    'skinspa-1.jpg': [900, 900, 0.308, 0.301, 0.732, 0.52],
    'stickaround-clean-1.jpg': [800, 1200, 0.04, 0.12, 0.80, 0.78],
    'stickaround-clean-2.jpg': [800, 1200, 0.31, 0.24, 0.64, 0.52],
    'stickaround-clean-3.jpg': [800, 1200, 0.35, 0.36, 0.69, 0.63],
    'stickaround-grid-1.jpg': [819, 1024, 0.237, 0.109, 0.604, 0.461],
    'stickaround-grid-2.jpg': [819, 1024, 0.102, 0.291, 0.705, 0.793],
    'stickaround-hero.jpg': [819, 1024, 0.372, 0.183, 0.756, 0.552],
    'stickaround-work-1.jpg': [819, 1024, 0.375, 0.161, 0.741, 0.531],
    'stickaround-work-2.jpg': [819, 1024, 0.307, 0.085, 0.544, 0.34],
    'stickaround-work-3.jpg': [819, 1024, 0.414, 0.25, 0.823, 0.714],
  };
  /* head-shot collage sheets stay whole (contain) so no portrait cell is trimmed */
  var FACE_CONTAIN = {'daseebom-idphotos.jpg': 1, 'daseebom-portraits.jpg': 1};
  function faceKeyFor(img){
    var k = img.getAttribute && img.getAttribute('data-fp');
    if (k) return k;
    var src = img.getAttribute('src') || '';
    if (src.indexOf('data:') === 0) {
      for (var n in EXTRA_SRC) { if (EXTRA_SRC[n] === src) return n; }
      return '';
    }
    return src.split('/').pop().split('?')[0];
  }
  function applyFaceFrames(root){
    var scope = root || document;
    if (!scope || !scope.querySelectorAll) return;
    var imgs = scope.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      var key = faceKeyFor(img);
      if (!key) continue;
      if (FACE_CONTAIN[key]) { img.style.objectFit = 'contain'; continue; }
      var f = FACE_BOX[key];
      if (!f) continue;
      if (img.getAttribute('data-keep-pos') === '1') continue; /* opening-curtain frames keep their own --pos */
      var bw = img.clientWidth, bh = img.clientHeight;
      if (!bw || !bh) continue;
      var imgAR = f[0] / f[1], boxAR = bw / bh;
      var px = 50, py = 50;
      var fw = f[4] - f[2], fh = f[5] - f[3];
      var hx0 = Math.max(0, f[2] - 0.12 * fw), hx1 = Math.min(1, f[4] + 0.12 * fw);
      var hy0 = Math.max(0, f[3] - 0.55 * fh), hy1 = Math.min(1, f[5] + 0.04 * fh);
      if (boxAR > imgAR * 1.004) {
        /* the box crops top/bottom: keep the head near the top with small headroom, else centre on the face */
        var vf = imgAR / boxAR;
        if (vf < 0.999) {
          var top, hh = hy1 - hy0;
          if (vf >= hh) top = hy0 - Math.min(0.035, (vf - hh) * 0.35);
          else top = (f[3] + f[5]) / 2 - vf / 2;
          top = Math.max(0, Math.min(top, 1 - vf));
          py = (top / (1 - vf)) * 100;
        }
      } else if (boxAR < imgAR * 0.996) {
        /* the box crops left/right: centre the face horizontally */
        var hf = boxAR / imgAR;
        if (hf < 0.999) {
          var left = (hx0 + hx1) / 2 - hf / 2;
          left = Math.max(0, Math.min(left, 1 - hf));
          px = (left / (1 - hf)) * 100;
        }
      }
      img.style.objectPosition = px.toFixed(1) + '% ' + py.toFixed(1) + '%';
    }
  }
  /* 2027-01-02 · ordered by Google review count, highest first (463 → 1), so the strongest listings lead the table and the review-filter chips. */
  var REVIEW_ROWS = [
    { id: 'leesle', name: 'LEESLE Insadong', short: 'LEESLE', kind: 'knot', place: 'Insadong', rating: 5.0, count: 463, url: 'https://maps.google.com/?cid=14247564368818980594' },
    { id: 'parkjun-seongsu-perfume', name: 'PARKJUN BEAUTYLAB', short: 'PARKJUN', kind: 'hair', place: 'Seongsu', rating: 5.0, count: 354, url: 'https://maps.google.com/?cid=9064706031473903940' },
    { id: 'skinspa', name: 'Skin Spa Myeongdong', short: 'Skin Spa', kind: 'spa', place: 'Myeongdong', rating: 4.9, count: 233, url: 'https://maps.google.com/?cid=8135706688561355489' },
    { id: 'eyesu-studio', name: "EYES'U STUDIO", short: "EYES'U", kind: 'vip', place: 'Seongsu', rating: 5.0, count: 126, url: 'https://maps.google.com/?cid=16206331130730822168' },
    { id: 'branme', name: 'BRANME Gwanghwamun', short: 'BRANME', kind: 'color', place: 'Jongno', rating: 5.0, count: 96, url: 'https://maps.google.com/?cid=3663042282230683553' },
    { id: 'sam-studio', name: 'SAM STUDIO', short: 'SAM STUDIO', kind: 'profile', place: 'Jongno', rating: 4.6, count: 74, url: 'https://maps.google.com/?cid=6860326294434908903' },
    { id: 'eorayeon', name: 'Eorayeon Seal Engraving Studio', short: 'Eorayeon', kind: 'seal', place: 'Insadong', rating: 4.8, count: 36, url: 'https://maps.google.com/?cid=16871618608433199717' },
    { id: 'can-beauty', name: 'CAN BEAUTY', short: 'CAN BEAUTY', kind: 'color', place: 'Myeongdong', rating: 5.0, count: 14, url: 'https://maps.google.com/?cid=3688616342974746090' },
    { id: 'daseebom', name: 'DASEEBOM STUDIO', short: 'DASEEBOM', kind: 'vipHair', place: 'Jongno', rating: 5.0, count: 8, url: 'https://maps.google.com/?cid=11602505469021259500' },
    { id: 'stickaround', name: 'STICKAROUND', short: 'STICKAROUND', kind: 'signature', place: 'Seongsu', rating: 5.0, count: 6, url: 'https://maps.google.com/?cid=1336695346191452578' },
    { id: 'chung-studio', name: 'CHUNG STUDIO', short: 'CHUNG STUDIO', kind: 'studio', place: 'Myeongdong', rating: 5.0, count: 1, url: 'https://maps.google.com/?cid=1791274627320178491' }
  ];
  /* every review table row is one studio / atelier with a verified Google Maps listing —
     the review labels do not quote a place total, so they never clash with the 12 confirmed partners */
  function reviewPlaceCount(){ return REVIEW_ROWS.length; }
  function fmtInt(n){
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function reviewsHTML(){
    var rv = L().reviews;
    if (!rv) return '';
    var u = L().ui;
    var total = 0;
    var rows = REVIEW_ROWS.map(function(r){
      total += r.count;
      var stars = '';
      for (var si = 1; si <= 5; si++) {
        var frac = Math.max(0, Math.min(1, r.rating - (si - 1)));
        var pct = Math.round(frac * 100);
        stars += pct >= 100 ? '<span class="rv-star is-full">★</span>' :
          pct <= 0 ? '<span class="rv-star">★</span>' :
          '<span class="rv-star is-part" style="--f:' + pct + '%">★</span>';
      }
      var unit = r.count === 1 ? (rv.reviewOne || rv.reviewUnit) : rv.reviewUnit;
      return '<article class="rv-row" role="listitem" data-partner="' + esc(r.id) + '">' +
        '<div class="rv-who">' +
          '<p class="rv-role">' + esc(rv.kinds[r.kind] || '') + ' · ' + esc(rv.places[r.place] || '') + '</p>' +
          '<h3 class="rv-name">' + esc(r.name) + '</h3>' +
        '</div>' +
        '<div class="rv-rating">' +
          '<span class="rv-score">' + r.rating.toFixed(1) + '</span>' +
          '<span class="rv-stars" aria-hidden="true">' + stars + '</span>' +
        '</div>' +
        '<p class="rv-count"><b>' + esc(fmtInt(r.count)) + '</b><span class="rv-unit">' + esc(unit) + '</span></p>' +
        '<a class="rv-src" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(rv.mapsLink) + ' <span aria-hidden="true">↗</span></a>' +
      '</article>';
    }).join('');
    return '<section class="rv-sec" id="homeReviews">' +
      '<div class="rv-wrap">' +
        '<header class="rv-head">' +
          '<div>' +
            '<p class="kicker">' + esc(rv.kicker) + '</p>' +
            '<h2 class="s-title">' + splitTitle(rv.title) + '</h2>' +
            '<p class="s-lede">' + esc(rv.lede) + '</p>' +
          '</div>' +
          '<div class="rv-stat">' +
            '<span class="rv-stat-num">' + esc(fmtInt(total)) + '</span>' +
            '<span class="rv-stat-lab">' + esc(fill(rv.statLabel, { n: reviewPlaceCount() })) + '</span>' +
          '</div>' +
        '</header>' +
        '<div class="rv-list" role="list">' +
          '<div class="rv-cols" aria-hidden="true"><span>' + esc(rv.colWho) + '</span><span>' + esc(rv.colRating) + '</span><span>' + esc(rv.colCount) + '</span><span></span></div>' +
          rows +
        '</div>' +
        '<p class="rv-source">' + esc(rv.source) + '</p>' +
        (rv.disclosure ? '<p class="rv-disclosure">' + esc(fill(rv.disclosure, { shown: GV_REVIEWS.length, total: fmtInt(total) })) + '</p>' : '') +
        '<p class="rv-more"><button type="button" class="u-link" data-act="nav" data-view="reviews">' + esc(u.rvReadAll) + ' <span aria-hidden="true">→</span></button></p>' +
      '</div>' +
    '</section>';
  }

  var V9_LOGO_SRC = 'data:image/png;base64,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';
  function gnPerkPicHTML(){
    var up = L().upcoming || {};
    var perk = up.perk || {};
    if (!perk.caption) return '';
    return '<figure class="gn-perk-fig">' +
      '<div class="gn-crop gn-crop-shampoo"><img src="v9-sheet.jpg" alt="' + esc(perk.imgAlt || perk.caption) + '" loading="lazy"></div>' +
      '<figcaption class="gn-perk-cap">' + esc(perk.caption) + '</figcaption>' +
    '</figure>';
  }
  function upcomingHTML(){
    var up = L().upcoming;
    if (!up || !up.cards) return '';
    var perk = up.perk || {};
    var cards = up.cards.map(function(c, i){
      var price = Number(c.price) || 0;
      var tpl = String(c.priceTpl || '{p}').split('{p}');
      var priceHTML = esc(tpl[0]) + '<span class="amt">' + fmtCurHTML(price) + '</span>' + esc(tpl[1] || '');
      return '<article class="gn-card" id="gn-' + esc(c.id) + '" data-reveal style="--rd:' + (i * 80) + 'ms">' +
        '<figure class="gn-media"><div class="gn-crop gn-crop-' + esc(c.crop || 'left') + '">' +
          '<img src="' + esc(c.img) + '" alt="' + esc(c.imgAlt || c.name) + '" loading="lazy">' +
        '</div><span class="gn-no-tag">' + esc(c.no) + '</span></figure>' +
        '<div class="gn-body">' +
          '<p class="gn-meta"><span class="gn-no">' + esc(c.no) + '</span><span>' + esc(c.meta) + '</span></p>' +
          '<h3 class="gn-name">' + esc(c.name) + '</h3>' +
          '<p class="gn-place">' + esc(c.place) + '</p>' +
          '<p class="gn-lede">' + esc(c.lede) + '</p>' +
          '<ul class="gn-inc">' + (c.includes || []).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<ul class="gn-notes">' + (c.notes || []).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<div class="gn-perk-mini' + (perk.caption ? ' gn-perk-pic' : '') + '">' + gnPerkPicHTML() +
            '<div class="gn-perk-body">' +
              '<p class="gn-perk-k">' + esc(perk.kicker || '') + '</p>' +
              '<p class="gn-perk-t">' + esc(perk.text || '') + '</p>' +
              '<p class="gn-perk-n">' + esc(perk.note || '') + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="gn-foot">' +
            '<p class="gn-price">' + priceHTML + '</p>' +
            '<button type="button" class="gn-cta" data-act="gn-book" data-pkg="' + esc(c.id) + '"><span>' + esc(c.cta) + '</span><span class="gn-cta-arrow" aria-hidden="true">\u2197</span></button>' +
            '<p class="gn-cta-note">' + esc(c.ctaNote || '') + '</p>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    var salon = up.salon || {};
    var shots = (salon.shots || []).length
      ? '<figure class="gn-mosaic"><div class="gn-crop gn-crop-salon"><img src="v9-sheet.jpg" alt="' + esc((salon.shots || []).join(' ')) + '" loading="lazy"></div>' +
          '<span class="gn-shot-no s1" aria-hidden="true">01</span><span class="gn-shot-no s2" aria-hidden="true">02</span><span class="gn-shot-no s3" aria-hidden="true">03</span><span class="gn-shot-no s4" aria-hidden="true">04</span></figure>'
      : '';
    var facts = (up.facts || []).map(function(f){ return '<div><dt>' + esc(f.k) + '</dt><dd>' + esc(f.v) + '</dd></div>'; }).join('');
    return '<section class="gn-sec" id="homeUpcoming" aria-labelledby="gnTitle">' +
      '<div class="gn-wrap">' +
        '<header class="gn-head" data-reveal>' +
          '<div class="tool-row"><p class="kicker">' + esc(up.kicker) + '</p>' + curSwBlockHTML() + '</div>' +
          '<h2 class="s-title" id="gnTitle">' + splitTitle(up.title) + '</h2>' +
          '<p class="s-lede">' + esc(up.lede) + '</p>' +
          '<p class="gn-note">' + esc(up.note) + '</p>' +
        '</header>' +
        '<div class="gn-partner" data-reveal>' +
          '<figure class="gn-logo"><img src="' + V9_LOGO_SRC + '" alt="' + esc(up.partnerLogoAlt || up.partnerName) + '"></figure>' +
          '<div><p class="gn-partner-k">' + esc(up.partnerTag) + '</p><h3 class="gn-partner-n">' + esc(up.partnerName) + '</h3></div>' +
          '<dl class="gn-facts">' + facts + '</dl>' +
        '</div>' +
        '<div class="gn-perk' + (perk.caption ? ' gn-perk-pic' : '') + '" role="note" data-reveal>' + gnPerkPicHTML() +
          '<div class="gn-perk-body">' +
            '<p class="gn-perk-k">' + esc(perk.kicker || '') + '</p>' +
            '<p class="gn-perk-t">' + esc(perk.text || '') + '</p>' +
            '<p class="gn-perk-n">' + esc(perk.note || '') + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="gn-grid">' + cards + '</div>' +
        (shots ? '<div class="gn-salon" data-reveal>' +
          '<div class="gn-salon-head"><p class="kicker">' + esc(salon.kicker || '') + '</p>' +
            '<h3 class="gn-salon-t">' + esc(salon.title || '') + '</h3>' +
            '<p class="gn-salon-l">' + esc(salon.lede || '') + '</p></div>' +
          '<div class="gn-salon-grid">' + shots + '</div>' +
        '</div>' : '') +
      '</div>' +
    '</section>';
  }

  /* ---------- The experience in motion — 3 short films under the hero (Personal Color · Hair & Makeup · Editorial Portrait).
     Muted loop playsinline, preload=metadata, no autoplay attribute: armVideos() plays each film only while it is on screen. ---------- */
  function videosHTML(){
    var v = L().videos;
    if (!v || !v.items || !v.items.length) return '';
    var cards = v.items.map(function(it, i){
      return '<article class="vid-card" data-reveal style="--rd:' + (i * 80) + 'ms">' +
        '<figure class="vid-media">' +
          '<video class="vid-el" muted loop playsinline preload="metadata" width="1280" height="720" poster="' + esc(it.poster) + '" aria-label="' + esc(it.alt || it.name) + '">' +
            '<source src="' + esc(it.src) + '" type="video/mp4">' +
          '</video>' +
          '<button type="button" class="vid-snd" data-act="vid-snd" data-id="' + esc(it.id) + '" aria-pressed="false" aria-label="' + esc(v.soundOn) + '" title="' + esc(v.soundOn) + '"><span class="vid-ico" aria-hidden="true">' + SND_ICO_SVG + '</span></button>' +
        '</figure>' +
        '<div class="vid-body">' +
          '<p class="vid-meta"><span class="vid-no">' + esc(it.no) + '</span><span>' + esc(v.meta || '') + '</span></p>' +
          '<h3 class="vid-name">' + esc(it.name) + '</h3>' +
          '<p class="vid-sub">' + esc(it.sub) + '</p>' +
        '</div>' +
      '</article>';
    }).join('');
    return '<section class="vid-sec" id="homeVideos" aria-labelledby="vidTitle">' +
      '<div class="vid-wrap">' +
        '<header class="vid-head" data-reveal>' +
          '<p class="kicker">' + esc(v.kicker) + '</p>' +
          '<h2 class="s-title" id="vidTitle">' + splitTitle(v.title) + '</h2>' +
          '<p class="s-lede">' + esc(v.lede) + '</p>' +
        '</header>' +
        '<div class="vid-grid">' + cards + '</div>' +
        '<p class="vid-notes">' + esc(v.note) + '</p>' +
      '</div>' +
    '</section>';
  }

  function districtVideosHTML(){
    var v = L().videos;
    var dv = v && v.districts;
    if (!dv || !dv.items || !dv.items.length) return '';
    var locs = L().locations || [];
    var cards = dv.items.map(function(it, i){
      var loc = null;
      for (var j = 0; j < locs.length; j++) if (locs[j].id === it.id) { loc = locs[j]; break; }
      var nm = (loc && loc.name) || it.name || it.id;
      var mood = (loc && loc.mood) || it.sub || '';
      return '<article class="dv-card" data-reveal style="--rd:' + (i * 70) + 'ms">' +
        '<figure class="dv-media">' +
          '<video class="vid-el" muted loop playsinline preload="metadata" width="1280" height="720" poster="' + esc(it.poster) + '" aria-label="' + esc(it.alt || nm) + '">' +
            '<source src="' + esc(it.src) + '" type="video/mp4">' +
          '</video>' +
          '<button type="button" class="vid-snd" data-act="vid-snd" data-id="' + esc(it.id) + '" aria-pressed="false" aria-label="' + esc(v.soundOn) + '" title="' + esc(v.soundOn) + '"><span class="vid-ico" aria-hidden="true">' + SND_ICO_SVG + '</span></button>' +
        '</figure>' +
        '<div class="dv-body">' +
          '<p class="dv-meta"><span class="dv-no">' + ('0' + (i + 1)) + '</span><span>' + esc(dv.meta || '') + '</span></p>' +
          '<h3 class="dv-name">' + esc(nm) + '</h3>' +
          '<p class="dv-sub">' + esc(mood) + '</p>' +
        '</div>' +
      '</article>';
    }).join('');
    return '<div class="dv-sec" id="homeDistrictFilms">' +
      '<div class="dv-wrap"><div class="dv-grid">' + cards + '</div></div>' +
    '</div>';
  }

  function beforeAfterHTML(){
    var v = L().videos;
    var ba = v && v.beforeAfter;
    if (!ba || !ba.src) return '';
    return '<section class="ba-sec" id="homeBeforeAfter" aria-labelledby="baTitle">' +
      '<div class="ba-wrap">' +
        '<div class="ba-grid">' +
          '<figure class="ba-media">' +
            '<video class="vid-el" muted loop playsinline preload="metadata" width="1280" height="720" poster="' + esc(ba.poster) + '" aria-label="' + esc(ba.alt) + '">' +
              '<source src="' + esc(ba.src) + '" type="video/mp4">' +
            '</video>' +
            '<span class="ba-tag">' + esc(ba.tag) + '</span>' +
            '<button type="button" class="vid-snd" data-act="vid-snd" data-id="before-after" aria-pressed="false" aria-label="' + esc(v.soundOn) + '" title="' + esc(v.soundOn) + '"><span class="vid-ico" aria-hidden="true">' + SND_ICO_SVG + '</span></button>' +
          '</figure>' +
          '<div class="ba-copy" data-reveal>' +
            '<p class="kicker">' + esc(ba.kicker) + '</p>' +
            '<h2 class="s-title" id="baTitle">' + splitTitle(ba.title) + '</h2>' +
            '<p class="s-lede">' + esc(ba.lede) + '</p>' +
            '<p class="ba-note">' + esc(ba.note) + '</p>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- 2026-12-30 home rebuild helpers ---------- */
  /* 8 rules · #1 — three reasons cards directly under the hero (instead of a long brand story). */
  function reasonsHTML(){
    var h = L().home;
    var r = h.reasons || [];
    if (!r.length) return '';
    return '<section class="why3" id="homeReasons" aria-labelledby="why3K">' +
      '<div class="wrap">' +
        '<h2 class="kicker why3-k" id="why3K">' + esc(h.reasonsKicker || '') + '</h2>' +
        '<ol class="why3-grid">' + r.map(function(it, i){
          return '<li class="why3-card"><span class="why3-no" aria-hidden="true">0' + (i + 1) + '</span>' +
            '<h3 class="why3-t">' + esc(it.t) + '</h3><p class="why3-d">' + esc(it.d) + '</p></li>';
        }).join('') + '</ol>' +
      '</div>' +
    '</section>';
  }

  /* 8 rules · #7 — numbers strip: only verified figures (price · 3 stops · hours · 24h · Jongno studios · 5 languages · reviews · studios). */
  function trustStripHTML(){
    var ts = L().home.trustStrip;
    if (!ts || !ts.length) return '';
    return '<section class="trust-strip" id="homeTrust" aria-label="' + esc((L().trust && L().trust.aria) || '') + '">' +
      '<div class="trust-strip-in">' + ts.map(function(it){
        return '<div class="ts-item"><span class="ts-v">' + esc(it.v) + '</span><span class="ts-k">' + esc(it.k) + '</span></div>';
      }).join('') + '</div>' +
    '</section>';
  }

  function homePartnersHTML(){
    var st = L().studios || {};
    var u = L().ui;
    /* All twelve confirmed partner studios — including Leejane Photography (Seoul Forest pre-wedding), La Bonheur Nana (Cheongdam wedding dress), L-ROOM Seongsu (Seongsu personal colour) and Bunchilcat (Seongsu · Konkuk Univ. personal colour diagnosis). The home grid matches the Partners tab. */
    var list = partnerList().slice();
    if (!list.length) return '';
    /* 8 rules · #4 — lead with the most representative finished look for our international guests (EYES'U concept portrait). */
    var leadP = null, restP = [];
    list.forEach(function(p){ if (p.id === 'eyesu-studio') leadP = p; else restP.push(p); });
    if (leadP) list = [leadP].concat(restP);
    var cards = list.map(function(p){
      var img = p.card || (p.hero && p.hero.img) || '';
      var lk = fill(u.albumLookbook, { n: albumCount(p.id) });
      return '<button type="button" class="hp-card" data-act="album-open" data-id="' + esc(p.id) + '" aria-label="' + esc(p.name + ' — ' + lk) + '">' +
        (img ? '<img src="' + esc(imgSrc(img)) + '" alt="' + esc(p.name || '') + '" loading="lazy">' : '') +
        '<span class="hp-body"><span class="hp-place">' + esc(p.place || '') + '</span>' +
        '<span class="hp-name">' + esc(p.name) + '</span>' +
        '<span class="hp-role">' + esc(p.role || '') + '</span>' +
        '<span class="hp-look">' + esc(lk) + ' <span aria-hidden="true">→</span></span></span>' +
      '</button>';
    }).join('');
    return '<section class="hp-sec" id="homePartners">' +
      '<div class="wrap">' +
        '<header class="hp-head"><p class="kicker">' + esc(st.label || u.navPartners) + '</p>' +
        '<h2 class="s-title">' + splitTitle(st.title || u.navPartners) + '</h2>' +
        (st.lede ? '<p class="s-lede">' + esc(st.lede) + '</p>' : '') + '</header>' +
        '<div class="hp-grid">' + cards + '</div>' +
        '<p class="hp-more"><button type="button" class="u-link" data-act="nav" data-view="partners">' + esc(st.cta || u.navPartners) + ' <span aria-hidden="true">→</span></button></p>' +
      '</div>' +
    '</section>';
  }

  function homeDistrictsHTML(){
    var u = L().ui;
    var all = L().locations || [];
    var order = ['Jongno', 'Myeongdong', 'Seongsu'];
    var locs = [];
    order.forEach(function(id){ for (var i = 0; i < all.length; i++) if (all[i].id === id) locs.push(all[i]); });
    all.forEach(function(l){ if (locs.indexOf(l) === -1) locs.push(l); });
    if (!locs.length) return '';
    var cards = locs.map(function(loc){
      var img = loc.img || '';
      return '<article class="hd-card">' +
        (img ? '<img src="' + esc(imgSrc(img)) + '" alt="' + esc(loc.name) + '" loading="lazy">' : '') +
        '<div class="hd-body"><h3 class="hd-name">' + esc(loc.name) + '</h3>' +
        '<p class="hd-mood">' + esc(loc.mood || '') + '</p>' +
        (loc.between ? '<p class="hd-between"><span class="hd-between-k">' + esc(u.betweenStops) + '</span>' + esc(loc.between) + '</p>' : '') +
        '<button type="button" class="hd-cta" data-act="book-district" data-district="' + esc(loc.id) + '">' + esc(u.bookDistrict) + ' <span aria-hidden="true">→</span></button></div>' +
      '</article>';
    }).join('');
    return '<section class="hd-sec" id="homeDistricts"><div class="wrap">' +
      '<header class="hd-head"><p class="kicker">' + esc(u.navLocations) + '</p><h2 class="s-title">' + splitTitle(L().home.districtsTitle || u.navLocations) + '</h2></header>' +
      '<div class="hd-grid">' + cards + '</div>' +
      '<p class="hp-more"><button type="button" class="u-link" data-act="nav" data-view="locations">' + esc(u.navLocations) + ' <span aria-hidden="true">→</span></button></p>' +
    '</div></section>';
  }

  /* ---------- 2027-01-01 · TAB HERO REELS — five Seoul ambient films, one at the top of each nav tab ----------
     Five 6s muted faststart H.264 loops (720×1280, 24 fps, ~5.5 MB together), one per main navigation tab in one
     day's order: Package 01 Gyeongbokgung morning → Locations 02 Seongsu midday → Gallery 03 Myeongdong dusk →
     Reviews 04 Hangang sunset → Partners 05 Cheonggyecheon night. Home keeps its night Namsan hero loop and the
     14-cut opening curtain; none of the chapter films sit on Home.
     Zero bytes of chapter video on initial load: each tab hero is a lazy still poster <img> plus <video muted loop
     playsinline preload="none"> with its <source> but no poster attribute yet. armTabHero() (IntersectionObserver)
     runs only for the tab that has just been opened: it puts the poster on the video, starts playback only while
     the plate is on screen and pauses it as soon as the tab is left or the plate scrolls away.
     prefers-reduced-motion / Save-Data / 2G keep the still poster and never fetch the clip. */
  var CHAPTER_MEDIA = [
    { no: '01', slug: 'gyeongbokgung',  view: 'booking',   pos: '50% 62%' },
    { no: '02', slug: 'seongsu',        view: 'locations', pos: '50% 55%' },
    { no: '03', slug: 'myeongdong',     view: 'gallery',   pos: '50% 58%' },
    { no: '04', slug: 'hangang',        view: 'reviews',   pos: '50% 46%' },
    { no: '05', slug: 'cheonggyecheon', view: 'partners',  pos: '50% 52%' }
  ];
  var CHAPTER_V = '20270108';
  function tabHeroHTML(view){
    var i = -1;
    for (var k = 0; k < CHAPTER_MEDIA.length; k++) if (CHAPTER_MEDIA[k].view === view) { i = k; break; }
    if (i < 0) return '';
    var m = CHAPTER_MEDIA[i];
    var list = (L().home && L().home.chapters) || [];   /* five-language kicker / title / caption (home.chapters) */
    var c = list[i];
    if (!c) return '';
    var base = 'assets/chapters/ch' + parseInt(m.no, 10) + '-' + m.slug;
    var poster = base + '-poster.jpg?v=' + CHAPTER_V;
    var src = base + '.mp4?v=' + CHAPTER_V;
    return '<section class="chp chp-tab" id="tabHero-' + view + '" aria-labelledby="tabHeroT-' + view + '">' +
      '<div class="chp-head">' +
        '<p class="chp-k">' + esc(c.k) + '</p>' +
        '<h2 class="chp-title" id="tabHeroT-' + view + '">' + splitTitle(c.t) + '</h2>' +
      '</div>' +
      '<figure class="chp-reel" style="--chp-pos:' + m.pos + '">' +
        '<img class="chp-poster" src="' + poster + '" alt="" loading="lazy" decoding="async">' +
        '<video class="chp-vid" muted loop playsinline webkit-playsinline preload="none" tabindex="-1" aria-hidden="true" data-chp-poster="' + poster + '">' +
          '<source src="' + src + '" type="video/mp4">' +
        '</video>' +
      '</figure>' +
      '<p class="chp-cap">' + esc(c.c) + '</p>' +
    '</section>';
  }

  /* ---------- 2027-01-01 · HOME EXPERIENCE FILM — 11s horizontal (16:9) film directly below the Home hero ----------
     One muted loop — 1280×720, 24 fps, 10.67 s, ~1.3 MB, faststart H.264 — that walks through one Seoul day:
     personal colour draping → hair & makeup → studio portrait → a walk through the hanok streets, closing on the
     SEOUL GLOW TRIP brand end card (mark · personal color · hair & makeup · studio photo · seoulglowtrip.com). Pure white
     canvas, 1px ink hairline frame, Cormorant serif heading + italic accent, zero text over the footage.
     The still poster JPG shows at once (loading=lazy); the <video> carries no <source> and no poster attribute
     until armHomeFilm() (IntersectionObserver) sees the frame on screen — then it attaches the clip, plays while
     the frame is in view and pauses when scrolled away. prefers-reduced-motion, Save-Data or 2G keep the still
     poster and never fetch the clip (0 video bytes). The night Namsan hero loop above is untouched. */
  var FILM_V = '20270108';
  function homeFilmHTML(){
    var f = L().home && L().home.film;
    if (!f) return '';
    var poster = 'assets/sgt-experience-film-11s-poster.jpg?v=' + FILM_V;
    var src = 'assets/sgt-experience-film-11s.mp4?v=' + FILM_V;
    return '<section class="film" id="homeFilm" aria-labelledby="homeFilmT">' +
      '<div class="film-head">' +
        '<p class="film-k">' + esc(f.k) + '</p>' +
        '<h2 class="film-title" id="homeFilmT">' + splitTitle(f.t) + '</h2>' +
      '</div>' +
      '<figure class="film-frame">' +
        '<img class="film-poster" src="' + poster + '" width="1280" height="720" alt="' + esc(f.a || '') + '" loading="lazy" decoding="async">' +
        '<video class="film-vid" muted loop playsinline webkit-playsinline preload="none" tabindex="-1" aria-hidden="true" data-film-poster="' + poster + '" data-film-src="' + src + '"></video>' +
      '</figure>' +
      '<p class="film-cap">' + esc(f.c) + '</p>' +
    '</section>';
  }

  /* The messenger action inside the Pre-Wedding box follows the visitor's language:
     Chinese → WeChat (ID pop-up) · Japanese → LINE · English / Korean → WhatsApp. */
  function pwPayMsgActHTML(waHref){
    var u = L().ui;
    var m = messengerFor(state.lang);
    if (m) {
      if (m.kind === 'line') return '<a class="pw-box-act msg-line" href="' + esc(lineUrlFor(m.id)) + '" target="_blank" rel="noopener">' + esc(messengerLabel(m)) + ' <span aria-hidden="true">↗</span></a>';
      return '<button type="button" class="pw-box-act msg-wechat" data-act="msg-open">' + esc(messengerLabel(m)) + ' <span aria-hidden="true">↗</span></button>';
    }
    return '<a class="pw-box-act" href="' + esc(waHref) + '" target="_blank" rel="noopener">' + esc(u.pwPayWa || u.waCta) + ' <span aria-hidden="true">↗</span></a>';
  }

  /* ---------- Pre-Wedding (₩2,390,000) · 20% deposit / invoice · split-payment note ----------
     One short box wherever Pre-Wedding is offered (home card · booking package detail · Step 4 · request card).
     Its links are the real WhatsApp number, the site mailbox and the quote request sheet. */
  /* Payment box copy is package-specific: Pre-Wedding (ui.pwPay*) or Bridal Shower (ui.bsPay*). */
  function pwPayBoxTexts(pkgId){
    var u = L().ui;
    if (pkgId === 'bridalshower') return {
      kicker: u.bsPayKicker || u.pwPayKicker || '',
      text: u.bsPayText || u.pwPayText || '',
      quote: u.bsPayQuote || u.pwPayQuote || u.barBook,
      waMsg: u.bsPayWaMsg || u.pwPayWaMsg || '',
      mailSubj: u.bsPayMailSubj || u.pwPayMailSubj || 'Bridal Shower payment options — SEOUL GLOW TRIP'
    };
    return {
      kicker: u.pwPayKicker || '',
      text: u.pwPayText || '',
      quote: u.pwPayQuote || u.barBook,
      waMsg: u.pwPayWaMsg || '',
      mailSubj: u.pwPayMailSubj || 'Pre-Wedding payment options — SEOUL GLOW TRIP'
    };
  }
  function pwPayBoxHTML(opts){
    opts = opts || {};
    var u = L().ui;
    var pid = opts.pkg || (isGangnamPkg(state.pkg) ? state.pkg : 'prewedding');
    var t = pwPayBoxTexts(pid);
    var waMsg = opts.waMsg || t.waMsg || '';
    var waHref = 'https://wa.me/' + RSV_WA + (waMsg ? '?text=' + encodeURIComponent(waMsg) : '');
    var mailHref = 'mailto:' + RSV_MAIL + '?subject=' + encodeURIComponent(t.mailSubj || '');
    var quoteBtn = opts.quote === false ? '' :
      '<button type="button" class="pw-box-act" data-act="' + esc(opts.act || 'gn-book') + '"' + (opts.act === 'open-book' ? '' : ' data-pkg="' + esc(pid) + '"') + '>' + esc(t.quote) + ' <span aria-hidden="true">→</span></button>';
    return '<div class="pw-box' + (opts.kind ? ' pw-box-' + opts.kind : '') + '"' + (opts.id ? ' id="' + esc(opts.id) + '"' : '') + ' role="note">' +
      '<p class="pw-box-k">' + esc(t.kicker) + '</p>' +
      '<p class="pw-box-t">' + esc(t.text) + '</p>' +
      '<div class="pw-box-acts">' +
        pwPayMsgActHTML(waHref) +
        '<a class="pw-box-act" href="' + esc(mailHref) + '">' + esc(u.pwPayMail || u.sendMail) + ' <span aria-hidden="true">↗</span></a>' +
        quoteBtn +
      '</div>' +
    '</div>';
  }

  /* La Bonheur Nana — the Cheongdam wedding-dress partner of the Pre-Wedding line (2 photos, both shown on the Pre-Wedding home block).
     Tapping either photo opens the partner album (albumPhotos('la-bonheur-nana')). */
  function dressLookHTML(){
    var p = albumPartner('la-bonheur-nana');
    var u = L().ui;
    if (!p || !p.hero) return '';
    var ph = [p.hero].concat(p.grid || []);
    var cells = ph.map(function(x, i){
      return '<button type="button" class="gn-dress-cell" data-act="album-open" data-id="la-bonheur-nana" data-i="' + i + '" aria-label="' + esc(x.t || p.name || '') + '">' +
        '<img src="' + esc(imgSrc(x.img)) + '" alt="' + esc(x.t || '') + '" loading="lazy">' +
      '</button>';
    }).join('');
    return '<div class="gn-dress" id="homeDress">' +
      '<p class="gn-dress-k">' + esc(u.dressKicker || '') + '</p>' +
      '<div class="gn-dress-grid">' + cells + '</div>' +
      '<p class="gn-dress-n">' + esc(u.dressCaption || '') + '</p>' +
    '</div>';
  }

  function gangnamMiniHTML(){
    var up = L().upcoming;
    var u = L().ui;
    if (!up || !up.cards || !up.cards.length) return '';
    var cards = up.cards.map(function(c){
      return '<button type="button" class="gn-mini-card" data-act="gn-book" data-pkg="' + esc(c.id) + '">' +
        '<span class="gn-mini-k">' + esc(c.no || '') + ' · ' + esc(c.meta || '') + '</span>' +
        '<span class="gn-mini-n">' + esc(c.name) + '</span>' +
        '<span class="gn-mini-p">' + (c.priceTpl ? priceTplHTML(c.priceTpl, c.price) : fmtCurHTML(c.price)) + '</span>' +
      '</button>';
    }).join('');
    return '<section class="gn-mini" id="homeGangnam"><div class="wrap">' +
      '<p class="kicker">' + esc(up.kicker || '') + '</p>' +
      '<h2 class="gn-mini-t">' + esc(up.title || '') + '</h2>' +
      '<div class="gn-mini-grid">' + cards + '</div>' +
      dressLookHTML() +
      (ui('bsPhotoNote') ? '<p class="gn-dress-n gn-photo-note">' + esc(ui('bsPhotoNote')) + '</p>' : '') +
      pwPayBoxHTML({ kind: 'home', id: 'pwBoxHome', pkg: 'prewedding' }) +
      pwPayBoxHTML({ kind: 'home', id: 'pwBoxHomeBs', pkg: 'bridalshower' }) +
      '<p class="gn-mini-note">' + esc(u.gnDistrictNote || '') + '</p>' +
    '</div></section>';
  }

  function renderHome(){
    var h = L().home;
    var u = L().ui;
    var pk = pkgList();
    /* 2027-01-02 · package cards show what each package actually opens with:
       Essential = personal colour draping at CAN BEAUTY (no shoot included) · Signature = studio portrait (CHUNG STUDIO) · VIP = DASEEBOM editorial (VIP hair & makeup + portrait, Jongno).
       All three are approved partner photos, none repeats another home-page image. */
    var pkgImgs = ['can-beauty-drape-coral.jpg', 'chung-studio-portrait-5.jpg', 'daseebom-exclusive-hanbok.jpg'];
    var html = '';

    /* 1. Hero — full-bleed Namsan 6s cinematic loop behind the clean hero copy.
       muted + autoplay + loop + playsinline, poster = the video's first frame; if autoplay is blocked (Low Power Mode)
       the poster stays on screen. Under prefers-reduced-motion the autoplay attribute is left out and the still poster shows. */
    var pParts = String(h.heroFrom || '{p}').split('{p}');
    var priceHTML = esc(pParts[0]) + fmtMoneyHTML(PRICE.essential) + esc(pParts[1] || '');
    var priceAlt = '≈ ' + usdFor(PRICE.essential);
    var heroAuto = prefersReduced() ? '' : ' autoplay';
    /* low-bandwidth guard: on Save-Data or 2G connections the 4.4MB loop is not fetched — the poster stays */
    var heroSlow = false;
    try { var hc = navigator.connection || navigator.mozConnection || navigator.webkitConnection; heroSlow = !!(hc && (hc.saveData || /(^|-)2g$/.test(String(hc.effectiveType || '')))); } catch (e) {}
    if (heroSlow) heroAuto = '';
    html += '<section class="hero-vid" id="homeHero">' +
      '<video class="hero-vid-media" muted loop playsinline webkit-playsinline preload="' + (heroSlow ? 'none' : 'metadata') + '" poster="assets/seoul-hero-loop-poster.jpg?v=20270108" aria-hidden="true" tabindex="-1"' + heroAuto + '>' +
        '<source src="assets/seoul-hero-loop.mp4?v=20270108" type="video/mp4">' +
      '</video>' +
      '<span class="hero-vid-scrim" aria-hidden="true"></span>' +
      '<div class="hero-vid-in">' +
        '<div class="split-copy">' +
          '<p class="hero-wordmark">SEOUL GLOW TRIP</p>' +
          '<p class="kicker">' + esc(h.label) + '</p>' +
          '<h1 class="hero-title">' + splitTitle(h.title) + '</h1>' +
          '<p class="hero-price"><span class="amt">' + priceHTML + '</span><span class="hero-price-alt">' + esc(priceAlt) + '</span></p>' +
          '<p class="hero-lede">' + esc(h.lede) + '</p>' +
          '<div class="hero-cta">' +
            '<button type="button" class="btn hero-book" data-act="book-start">' + esc(u.heroBook) + ' <span aria-hidden="true">→</span></button>' +
            '<a class="btn-outline hero-wa" href="https://wa.me/821048510451?text=' + encodeURIComponent(u.waFabMsg || '') + '" target="_blank" rel="noopener">' + esc(u.waCta) + '</a>' +
          '</div>' +
          '<p class="hero-trust">' + esc(u.heroTrust) + '</p>' +
        '</div>' +
      '</div>' +
    '</section>';

    /* 1. Film — the 11s horizontal experience film, directly under the night Namsan hero (user's pick, 2027-01-01) */
    html += homeFilmHTML();

    /* 1a. Three reasons to choose us — the first thing under the hero (8 rules · #1) */
    html += reasonsHTML();

    /* 1b. Numbers strip — verified figures only (8 rules · #7) */
    html += trustStripHTML();

    /* 2. Three packages — prices immediately after the hero */
    html += openerHTML(u.navBooking, u.pkTitle, u.pkLede, '<p class="opener-perk">' + esc(u.directPerk) + '</p>');
    pk.forEach(function(p, i){
      var side = (i % 2 === 0) ? 'is-photo-left' : 'is-text-left';
      var best = p.id === 'signature';
      html += '<section class="split ' + side + ' pkg-row" id="pkg-' + esc(p.id) + '">' +
        '<div class="split-copy">' +
          '<p class="kicker">' + ('0' + (i + 1)) + ' / 0' + pk.length + ' · ' + esc(p.hours) + (best ? '<span class="tag">' + esc(ui('bestBadge')) + '</span>' : '') + '</p>' +
          '<h2 class="s-title">' + esc(p.name) + '</h2>' +
          '<p class="price"><span class="amt">' + fmtCurHTML(PRICE[p.id]) + '</span><span class="sub">' + esc(refSub(PRICE[p.id], p.usd)) + ' · ' + esc(ui('perPerson')) + '</span></p>' +
          '<p class="s-lede">' + esc(p.lede) + '</p>' +
          (p.retouched ? '<p class="pkg-retouched">' + esc(p.retouched) + '</p>' : '') +
          '<ul class="inc">' + p.includes.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<button type="button" class="u-link" data-act="book-pkg" data-pkg="' + esc(p.id) + '">' + esc(ui('bookPkg')) + ' <span aria-hidden="true">→</span></button>' +
        '</div>' +
        splitMedia(pkgImgs[i] || pkgImgs[0], altFor(pkgImgs[i], p.name)) +
      '</section>';
    });
    /* 2b. Gangnam · Cheongdam lines (compact) */
    html += gangnamMiniHTML();

    /* 2c. Booking Confirmation Guarantee — four plain promises, same wording as the invoice step, FAQ and Terms */
    html += guaranteeHTML();

    /* 3. Confirmed partner studios — compact cards */
    html += homePartnersHTML();

    /* 4. Verified partner ratings & reviews (real Google reviews) */
    html += reviewsHTML();

    /* 5. Three districts — compact cards */
    html += homeDistrictsHTML();

    /* 6. FAQ · concierge Q&A · policy */
    html += faqHTML();
    html += qaHTML();
    html += policyHTML();

    $('#view-home').innerHTML = html;
    armImages($('#view-home'));
    armVideos($('#view-home'));
    armHeroVideo();
    armHomeFilm();
    armReveal($('#view-home'));
    paintQa();
    applyFaceFrames($('#view-home'));
  }

  function renderNotice(){
    var p = L().pages.notice;
    var items = L().notices.items;
    var html = pageHead(p.label, p.title, p.lede) + '<div class="wrap"><div class="notices">' +
      items.map(function(it){
        var open = !!state.open[it.id];
        var tagKey = 'tag' + it.tag.charAt(0).toUpperCase() + it.tag.slice(1);
        return '<article class="ntc' + (open ? ' is-open' : '') + '">' +
          '<button type="button" class="ntc-head" data-act="acc" data-id="' + esc(it.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
            '<span class="ntc-tag">' + esc(ui(tagKey)) + '</span>' +
            '<span class="ntc-title">' + esc(it.title) + '</span>' +
            '<span class="ntc-date">' + esc(it.date) + '</span>' +
            '<span class="ntc-ico" aria-hidden="true"></span>' +
          '</button>' +
          '<div class="ntc-body"' + (open ? '' : ' hidden') + '>' +
            it.body.map(function(x){ return '<p>' + esc(x) + '</p>'; }).join('') +
          '</div>' +
        '</article>';
      }).join('') +
    '</div></div>';
    $('#view-notice').innerHTML = html;
  }

  /* ---------- gallery — every real partner photo (GALLERY_MANIFEST), zero duplicates ---------- */
  function galleryItems(){
    var map = {};
    (L().gallery || []).forEach(function(x){ map[x.img] = x; });
    (L().partners || []).forEach(function(p){
      if (p.hero && p.hero.img && !map[p.hero.img]) map[p.hero.img] = { t: p.hero.t, cap: p.hero.cap };
      (p.grid || []).concat(p.work || []).forEach(function(x){ if (!map[x.img]) map[x.img] = { t: x.t, cap: x.cap }; });
    });
    (L().addonDetails || []).forEach(function(d){
      (d.media || []).forEach(function(m, i){
        if (map[m]) return;
        var tt = (GALLERY_T[m] && GALLERY_T[m][state.lang]) || d.title || '';
        map[m] = { t: tt, cap: (d.alts && d.alts[i]) || '' };
      });
    });
    return GALLERY_MANIFEST.map(function(m){
      var x = map[m.img] || {};
      return { img: m.img, cat: m.cat, wide: !!m.w, t: x.t || '', cap: x.cap || '', pos: GALLERY_POS[m.img] || '50% 50%' };
    });
  }

  function filteredGallery(){
    var all = galleryItems();
    if (state.filter === 'all') return all;
    return all.filter(function(g){ return g.cat === state.filter; });
  }

  function renderGallery(){
    var p = L().pages.gallery;
    var u = L().ui;
    var cats = [['all', 'pnBarAll'], ['color', 'pnCatColor'], ['makeup', 'pnCatHair'], ['studio', 'pnCatPhoto'], ['addons', 'pnCatAddons'], ['dye', 'pnCatDye']];
    var list = filteredGallery();
    var html = tabHeroHTML('gallery') + pageHead(p.label, p.title, p.lede) +
      '<div class="wrap">' +
        '<div class="filters" role="group">' +
          cats.map(function(c){
            var on = state.filter === c[0];
            return '<button type="button" class="f-chip' + (on ? ' is-on' : '') + '" data-act="filter" data-cat="' + c[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(ui(c[1])) + '</button>';
          }).join('') +
        '</div>' +
        '<div class="grid">' +
          list.map(function(g, i){
            return '<figure class="g-cell' + (g.wide ? ' is-wide' : '') + '" data-reveal style="--rd:' + ((i % 4) * 55) + 'ms">' +
              '<button type="button" class="g-item" data-act="photo" data-i="' + i + '" aria-label="' + esc(g.t) + '">' +
                '<img src="' + esc(imgSrc(g.img)) + '" alt="' + esc(g.t) + '" loading="lazy" style="object-position:' + esc(g.pos) + '">' +
              '</button>' +
              '<figcaption class="g-cap">' + esc(g.t) + '</figcaption>' +
            '</figure>';
          }).join('') +
        '</div>' +
        '<p class="hint">' + esc(u.galleryHint) + '</p>' +
      '</div>';
    $('#view-gallery').innerHTML = html;
    armImages($('#view-gallery'));
    armTabHero($('#view-gallery'));
    armReveal($('#view-gallery'));
    applyFaceFrames($('#view-gallery'));
  }

  /* ---------- reviews view — real Google Maps reviews, 4 languages, Original toggle ---------- */
  function fmtAgo(d){
    var n = (d && d[0]) || 1, unit = (d && d[1]) || 'month';
    if (state.lang === 'en') {
      var en1 = { day: 'a day ago', week: 'a week ago', month: 'a month ago', year: 'a year ago' };
      var enN = { day: ' days ago', week: ' weeks ago', month: ' months ago', year: ' years ago' };
      return n === 1 ? en1[unit] : n + enN[unit];
    }
    if (state.lang === 'zh') return n + ({ day: '天前', week: '周前', month: '个月前', year: '年前' }[unit] || '个月前');
    if (state.lang === 'zhtw') return n + ({ day: '天前', week: '週前', month: '個月前', year: '年前' }[unit] || '個月前');
    if (state.lang === 'ko') return n + ({ day: '일 전', week: '주 전', month: '개월 전', year: '년 전' }[unit] || '개월 전');
    return n + ({ day: '日前', week: '週間前', month: 'か月前', year: '年前' }[unit] || 'か月前');
  }
  function reviewById(id){
    for (var i = 0; i < GV_REVIEWS.length; i++) if (GV_REVIEWS[i].id === id) return GV_REVIEWS[i];
    return null;
  }
  function reviewRow(pid){
    for (var i = 0; i < REVIEW_ROWS.length; i++) if (REVIEW_ROWS[i].id === pid) return REVIEW_ROWS[i];
    return null;
  }
  /* Date order — every review list is newest first. Google Maps gives a relative age in d:[n, unit]
     ("a day ago", "a month ago"), fetched 2026-12-24; turn it into an approximate moment so the newest
     review always sits on top, and push missing/unparseable dates to the bottom (stable ties). */
  var GV_FETCHED_AT = Date.UTC(2026, 11, 29);
  var GV_AGE_MIN = { minute: 1, hour: 60, day: 1440, week: 10080, month: 43200, year: 525600 };
  function reviewWhen(r){
    if (!r) return null;
    var d = r.d;
    if (Array.isArray(d) && d.length >= 2) {
      var n = Number(d[0]), unit = String(d[1] || '').toLowerCase();
      if (!isFinite(n) || n < 0 || !GV_AGE_MIN[unit]) return null;
      return GV_FETCHED_AT - n * GV_AGE_MIN[unit] * 60000;
    }
    if (typeof d === 'string' && d) {
      var t = Date.parse(d);
      return isNaN(t) ? null : t;
    }
    var alt = r.date || r.dt;
    if (typeof alt === 'string' && alt) { var t2 = Date.parse(alt); return isNaN(t2) ? null : t2; }
    return null;
  }
  function reviewsNewestFirst(list){
    var arr = (list || []).map(function(r, i){ return { r: r, i: i, w: reviewWhen(r) }; });
    arr.sort(function(a, b){
      if (a.w === null && b.w === null) return a.i - b.i;
      if (a.w === null) return 1;
      if (b.w === null) return -1;
      if (a.w !== b.w) return b.w - a.w;
      return a.i - b.i;
    });
    return arr.map(function(x){ return x.r; });
  }
  var GV_AVATAR_TONES = [['#E9E3DA','#6B6154'],['#E4E6E2','#5A635A'],['#E7E1E5','#6A5B64'],['#E2E1DD','#57544E'],['#EAE5DD','#71675A'],['#E1E5E6','#546267']];
  function gvInitial(name){
    var s = String(name == null ? '' : name).trim();
    if (!s) return '?';
    var chars = Array.from ? Array.from(s) : s.split('');
    var ch = chars[0] || '?';
    if (/[\s"'`(\[]/.test(ch)) {
      for (var i = 0; i < chars.length; i++) {
        if (!/[\s"'`(\[]/.test(chars[i])) { ch = chars[i]; break; }
      }
    }
    return /[a-z]/.test(ch) ? ch.toUpperCase() : ch;
  }
  function gvAvatar(name){
    var h = 0, s = String(name == null ? '' : name);
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    var tone = GV_AVATAR_TONES[h % GV_AVATAR_TONES.length];
    return '<span class="gv-ava" aria-hidden="true" style="background:' + tone[0] + ';color:' + tone[1] + '">' + esc(gvInitial(name)) + '</span>';
  }
  function starsHTML(r){
    var s = '';
    for (var i = 1; i <= 5; i++) s += i <= r ? '<span class="gv-star">★</span>' : '<span class="gv-star off">☆</span>';
    return s;
  }
  function reviewCardHTML(rvT, r, showOrig, open){
    var row = reviewRow(r.p) || {};
    var place = (rvT.places && rvT.places[row.place]) || row.place || '';
    var translated = (r.t[state.lang] || r.o) !== r.o;
    var text = showOrig ? r.o : (r.t[state.lang] || r.o);
    var origLangName = LANG_NAME[r.l] || r.l;
    var btn = (translated || showOrig) ? '<button type="button" class="gv-act' + (showOrig ? ' is-on' : '') + '" data-act="rv-orig" data-id="' + esc(r.id) + '" aria-pressed="' + (showOrig ? 'true' : 'false') + '" aria-label="' + esc((showOrig ? ui('rvShowTransAria') : ui('rvShowOrigAria')) + ' · ' + origLangName) + '">' + esc(showOrig ? ui('rvShowTrans') : ui('rvShowOrig')) + '</button>' : '';
    return '<article class="gv-card' + (open ? ' is-open' : '') + '" data-rid="' + esc(r.id) + '" data-lang="' + esc(showOrig ? r.l : state.lang) + '">' +
      '<header class="gv-head">' +
        gvAvatar(r.n) +
        '<p class="gv-who"><b class="gv-name">' + esc(r.n) + '</b><span class="gv-meta"><span class="gv-sep" aria-hidden="true">·</span><span class="gv-date">' + esc(fmtAgo(r.d)) + '</span><span class="gv-sep" aria-hidden="true">·</span><span class="gv-google">Google</span></span></p>' +
        '<span class="gv-stars" role="img" aria-label="' + esc(fill(ui('rvStarsAria'), { r: r.r })) + '">' + starsHTML(r.r) + '</span>' +
      '</header>' +
      '<p class="gv-partner"><span class="gv-badge">' + esc(row.name || '') + '</span><span class="gv-pl"> · ' + esc(place) + '</span></p>' +
      '<blockquote class="gv-text"' + (showOrig ? ' lang="' + esc(LANG_TAG[r.l] || r.l) + '"' : '') + '>' + esc(text) + '</blockquote>' +
      '<footer class="gv-foot">' +
        '<button type="button" class="gv-more" data-act="rv-more" data-id="' + esc(r.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' + esc(ui(open ? 'rvShowLess' : 'rvReadMore')) + '</button>' +
        '<span class="gv-acts">' + btn +
          '<a class="gv-src" href="' + esc(row.url || '#') + '" target="_blank" rel="noopener">' + esc(ui('rvMaps')) + ' <span class="gv-arr" aria-hidden="true">↗</span></a>' +
        '</span>' +
      '</footer>' +
    '</article>';
  }
  function renderReviews(){
    var p = L().pages.reviews || { label: 'Reviews', title: 'Reviews', lede: '' };
    var rvT = L().reviews || {};
    var cur = state.rfilter || 'all';
    var list = reviewsNewestFirst(GV_REVIEWS.filter(function(r){ return cur === 'all' || r.p === cur; }));
    var total = 0;
    REVIEW_ROWS.forEach(function(r){ total += r.count; });
    var totalStr = fmtInt(total);
    var plIds = {};
    partnerList().forEach(function(p){ plIds[p.id] = 1; });
    var atelierN = 0;
    REVIEW_ROWS.forEach(function(r){ if (!plIds[r.id]) atelierN++; });
    var sumTpl = rvT.countIn || '{total} Google reviews · {n} partners';
    var sumParts = String(sumTpl).split('{total}');
    var sumHTML = esc(sumParts[0]) + '<b>' + esc(totalStr) + '</b>' + esc(fill(sumParts.slice(1).join('{total}'), { n: reviewPlaceCount(), a: atelierN, total: totalStr }));
    /* every confirmed partner & add-on atelier with a Google rating row gets a chip (BRANME · 96 reviews included) */
    var chips = [['all', ui('rvAllChip')]].concat(REVIEW_ROWS.map(function(r){ return [r.id, r.short || r.name]; })).map(function(c){
      var on = cur === c[0];
      return '<button type="button" class="pch-chip' + (on ? ' is-on' : '') + '" data-act="rvfilter" data-cat="' + esc(c[0]) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(c[1]) + '</button>';
    }).join('');
    var html =
      tabHeroHTML('reviews') +
      '<div class="wrap gv-page">' +
        '<header class="gv-intro">' +
          '<div class="gv-intro-row">' +
            '<p class="gv-kicker">' + esc(p.label) + '</p>' +
            '<p class="gv-summary">' + sumHTML + '</p>' +
          '</div>' +
          '<h1 class="gv-title">' + splitTitle(p.title) + '</h1>' +
          (p.lede ? '<p class="gv-lede">' + esc(p.lede) + '</p>' : '') +
        '</header>' +
        '<div class="pch-bar gv-bar" role="group" aria-label="' + esc(rvT.pageBarLabel || '') + '">' + chips +
          '<p class="gv-shown">' + esc(fill(rvT.statShown || '{shown} / {total}', { shown: list.length, total: totalStr })) + '</p>' +
        '</div>' +
        '<div class="gv-list">' +
          (list.length ? list.map(function(r){ return reviewCardHTML(rvT, r, !!state.rvOrig[r.id], !!state.rvOpen[r.id]); }).join('')
            : (function(){
                var er = reviewRow(cur);
                if (er && er.url) return '<a class="gv-empty-card" href="' + esc(er.url) + '" target="_blank" rel="noopener">' + esc(fill(ui('rvNoneFeatured'), { name: er.name, count: fmtInt(er.count) })) + '</a>';
                return '<p class="gv-empty">—</p>';
              })()) +
        '</div>' +
        '<div class="gv-notes">' +
          (rvT.disclosure ? '<p class="gv-note gv-disclosure">' + esc(fill(rvT.disclosure, { shown: GV_REVIEWS.length, total: totalStr })) + '</p>' : '') +
          (rvT.note ? '<p class="gv-note">' + esc(rvT.note) + '</p>' : '') +
          (rvT.noteMore ? '<p class="gv-note">' + esc(fill(rvT.noteMore, { n: reviewPlaceCount(), total: totalStr, shown: GV_REVIEWS.length })) + '</p>' : '') +
        '</div>' +
      '</div>';
    $('#view-reviews').innerHTML = html;
    armTabHero($('#view-reviews'));
    syncReviewClamps();
  }
  function reviewCardNode(id){
    var cs = document.querySelectorAll('#view-reviews .gv-card');
    for (var i = 0; i < cs.length; i++) if (cs[i].getAttribute('data-rid') === id) return cs[i];
    return null;
  }
  function syncReviewClamps(){
    var cs = document.querySelectorAll('#view-reviews .gv-card');
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      var t = c.querySelector('.gv-text');
      if (!t) continue;
      if (c.classList.contains('is-open')) { c.classList.add('is-long'); continue; }
      c.classList.toggle('is-long', t.scrollHeight > t.clientHeight + 2);
    }
  }
  function toggleReviewMore(id){
    var c = reviewCardNode(id);
    if (!c) return;
    var open = !c.classList.contains('is-open');
    state.rvOpen[id] = open;
    c.classList.toggle('is-open', open);
    var btn = c.querySelector('.gv-more');
    if (btn) {
      btn.textContent = ui(open ? 'rvShowLess' : 'rvReadMore');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (!open) syncReviewClamps();
  }
  function toggleReviewOrig(id){
    if (!reviewById(id)) return;
    state.rvOrig[id] = !state.rvOrig[id];
    renderReviews();
  }

  /* ---------- venue detail matrix — "Where you go" (Locations + Package) ----------
     Data: L().venueDetail (4 languages). Confirmed facts come from the partner data above
     (facts, locations transit/note, reassure.meet, studioNote) and the PARKJUN / STICKAROUND
     hours. Open slots never name a studio: "Finalizing partner in this district" /
     "Confirmed upon booking". */
  function venueEntryHTML(vd, district, en){
    var isOpen = en.state === 'open';
    var tier = en.tier ? ((vd.tier && vd.tier[en.tier]) || en.tier) : '';
    var tierNote = en.note || '';
    /* A tier entry that shares the already confirmed studio (Jongno hair & makeup:
       DASEEBOM STUDIO for every tier) carries a note instead of a tier label, so the
       label never claims the studio is the Signature pick. */
    var showBadge = isOpen || !tier || !!tierNote;
    var badge = '<span class="vd-badge' + (isOpen ? ' is-pending' : '') + '">' + esc(isOpen ? vd.finalizing : vd.confirmed) + '</span>';
    var h = '';
    if (tierNote) h += badge + '<p class="vd-signote">' + esc(tierNote) + '</p>';
    else {
      if (tier) h += '<p class="vd-tier">' + esc(tier) + '</p>';
      if (showBadge) h += badge;
    }
    if (isOpen) {
      h += '<p class="vd-name is-pending">' + esc(vd.uponBooking) + '</p>' +
        '<p class="vd-note">' + esc(fill(vd.pendingNote, { d: districtLabel(district) })) + '</p>';
      return '<div class="vd-entry' + (tier ? ' is-tier' : '') + '" data-state="open">' + h + '</div>';
    }
    h += '<p class="vd-name">' + esc(en.name) + (en.place ? '<span class="vd-place">' + esc(en.place) + '</span>' : '') + '</p>' +
      (en.session ? '<p class="vd-session">' + esc(en.session) + '</p>' : '') +
      (en.excl ? '<p class="vd-excl">' + esc(en.excl) + '</p>' : '') +
      (en.img ? '<figure class="vd-shot"><img src="' + esc(imgSrc(en.img)) + '" alt="' + esc(altFor(en.img, en.name)) + '" loading="lazy"></figure>' : '') +
      '<dl class="vd-facts">' +
        (en.address ? '<div class="vd-fact"><dt>' + esc(vd.addressK) + '</dt><dd>' + esc(en.address) + '</dd></div>' : '') +
        (en.subway ? '<div class="vd-fact"><dt>' + esc(vd.subwayK) + '</dt><dd>' + esc(en.subway) + '</dd></div>' : '') +
        (en.hours ? '<div class="vd-fact"><dt>' + esc(vd.hoursK) + '</dt><dd>' + esc(en.hours) + '</dd></div>' : '') +
      '</dl>' +
      (en.langNote ? '<p class="vd-signote">' + esc(en.langNote) + '</p>' : '') +
      (en.map ? '<a class="vd-map" href="' + esc(en.map) + '" target="_blank" rel="noopener" aria-label="' + esc(en.name + ' — ' + vd.mapCta) + '">' + esc(vd.mapCta) + ' <span aria-hidden="true">↗</span></a>' : '');
    return '<div class="vd-entry' + (tier ? ' is-tier' : '') + '" data-state="confirmed">' + h + '</div>';
  }
  /* Package Step 1 · inline 3-stop photo route — rebuilt in place the moment a district
     or package tier is tapped. Confirmed slots show the verified venueDetail photo,
     studio name, subway exit + walk minutes and the verified Google Maps cid link; open
     slots stay a dashed hairline placeholder (never an invented studio name or photo).
     Tiers (Seongsu portrait, Jongno hair & makeup / portrait): the studio matching the
     selected package is shown on the card, the other tier's studio is named underneath. */
  function venueShotFor(d, en){
    if (en.img) return en.img;
    /* same studio, a photo already verified on another slot of this district
       (Jongno VIP portrait at DASEEBOM reuses its VIP hair & makeup photo) */
    var slots = (d && d.slots) || [];
    for (var i = 0; i < slots.length; i++) {
      var ents = slots[i].state === 'tiers' ? (slots[i].entries || []) : (slots[i].state === 'choice' ? (slots[i].options || []) : [slots[i]]);
      for (var j = 0; j < ents.length; j++) {
        if (ents[j].name === en.name && ents[j].img) return ents[j].img;
      }
    }
    return '';
  }
  /* Seongsu personal colour is a CHOICE between two confirmed studios (L-ROOM · 분칠하는 고양이).
     The guest picks one in Booking Step 1; the pick is carried to the summary, request sheet and language note. */
  function pcChoiceSlot(){
    var vd = L().venueDetail;
    var d = vd && vd.districts && vd.districts.Seongsu;
    var slots = (d && d.slots) || [];
    for (var i = 0; i < slots.length; i++) if (slots[i].state === 'choice' && slots[i].options && slots[i].options.length) return slots[i];
    return null;
  }
  function pcChoiceOption(sl){
    var opts = (sl && sl.options) || [];
    var want = state.pcChoice;
    for (var i = 0; i < opts.length; i++) if (opts[i].id === want) return opts[i];
    for (var j = 0; j < opts.length; j++) if (opts[j].id === sl.default) return opts[j];
    return opts[0] || null;
  }
  function pcStudioName(district){
    if (district !== 'Seongsu') return '';
    var sl = pcChoiceSlot();
    var o = sl && pcChoiceOption(sl);
    return o ? o.name : '';
  }
  function pcStudioNameById(id){
    var sl = pcChoiceSlot();
    var opts = (sl && sl.options) || [];
    for (var i = 0; i < opts.length; i++) if (opts[i].id === id) return opts[i].name;
    return pcStudioName('Seongsu');
  }
  function venuePreviewPick(sl, tier){
    if (sl.state === 'choice') {
      var co = pcChoiceOption(sl) || { state: 'open' };
      return { en: co, tier: '', other: null, choice: true, options: sl.options || [], pickId: co.id || '' };
    }
    if (sl.state !== 'tiers') return { en: sl, tier: '', other: null };
    var ents = sl.entries || [];
    var t = tier === 'vip' ? 'vip' : 'signature';
    var pick = null, other = null;
    for (var i = 0; i < ents.length; i++) {
      if (ents[i].tier === t) pick = ents[i]; else other = ents[i];
    }
    if (!pick) { pick = ents[0] || { state: 'open' }; other = null; }
    return { en: pick, tier: t, other: other };
  }
  function gangnamVenuePreviewHTML(){
    var vd = L().venueDetail || {};
    var gn = (L().upcoming && L().upcoming.venue) || {};
    var bs = state.pkg === 'bridalshower';
    var nm = (L().upcoming && L().upcoming.partnerName) || 'V9 Hair & Makeup';
    var snap = gn.snapName || 'Leejane Photography';
    var dressP = albumPartner('la-bonheur-nana') || {};
    var dressImg = (dressP.hero && dressP.hero.img) || 'la-bonheur-nana-1.jpg';
    var dressAlt = (dressP.hero && dressP.hero.t) || gn.dressName || '';
    var hmCard = '<article class="vp-card" data-state="confirmed">' +
          '<div class="vp-top"><span class="vp-no" aria-hidden="true">01</span><span class="vp-role">' + esc(gn.roleHm || '') + '</span></div>' +
          '<div class="vp-body">' +
            '<button type="button" class="vp-shot vp-shot-hm" data-act="album-open" data-id="v9-hairmakeup" data-img="v9-sheet.jpg" data-name="' + esc(nm) + '" aria-label="' + esc(fill(ui('albumLookbook'), { n: albumCount('v9-hairmakeup') })) + '"><span class="vp-crop"><img src="v9-sheet.jpg" alt="' + esc(gn.photoAlt || nm) + '" decoding="async"></span></button>' +
            '<div class="vp-info">' +
              '<p class="vp-name">' + esc(nm) + '</p>' +
              '<p class="vp-sub"><span class="vp-sub-k">' + esc(vd.addressK || '') + '</span>' + esc(gn.address || '') + '</p>' +
              '<p class="vp-note">' + esc(gn.hours || '') + '</p>' +
              (bs && gn.bsHmNote ? '<p class="vp-note">' + esc(gn.bsHmNote) + '</p>' : '') +
              '<p class="vp-note">' + esc(gn.note || '') + '</p>' +
            '</div>' +
          '</div>' +
        '</article>';
    var dressCard = '<article class="vp-card vp-card-dress" data-state="confirmed">' +
          '<div class="vp-top"><span class="vp-no" aria-hidden="true">02</span><span class="vp-role">' + esc(bs ? (gn.bsRoleDress || gn.roleDress || '') : (gn.roleDress || '')) + '</span></div>' +
          '<div class="vp-body">' +
            '<button type="button" class="vp-shot" data-act="album-open" data-id="la-bonheur-nana" data-i="0" aria-label="' + esc(fill(ui('albumLookbook'), { n: albumCount('la-bonheur-nana') })) + '"><img src="' + esc(imgSrc(dressImg)) + '" alt="' + esc(dressAlt) + '" decoding="async"></button>' +
            '<div class="vp-info">' +
              '<p class="vp-name">' + esc(gn.dressName || '') + '</p>' +
              (gn.dressAddr ? '<p class="vp-sub"><span class="vp-sub-k">' + esc(vd.addressK || '') + '</span>' + esc(gn.dressAddr) + '</p>' : '') +
              '<p class="vp-note">' + esc(bs ? (gn.bsDressNote || gn.dressNote || '') : (gn.dressNote || '')) + '</p>' +
              (gn.dressTransit ? '<p class="vp-note">' + esc(gn.dressTransit) + '</p>' : '') +
            '</div>' +
          '</div>' +
        '</article>';
    var helperCard = bs ? '' : ('<article class="vp-card" data-state="confirmed">' +
          '<div class="vp-top"><span class="vp-no" aria-hidden="true">03</span><span class="vp-role">' + esc(gn.roleHelper || '') + '</span></div>' +
          '<div class="vp-body" style="grid-template-columns:minmax(0,1fr)">' +
            '<div class="vp-info">' +
              '<p class="vp-name">' + esc(gn.helperName || '') + '</p>' +
              '<p class="vp-note">' + esc(gn.helperNote || '') + '</p>' +
            '</div>' +
          '</div>' +
        '</article>');
    var snapCard = '<article class="vp-card" data-state="confirmed">' +
          '<div class="vp-top"><span class="vp-no" aria-hidden="true">' + (bs ? '03' : '04') + '</span><span class="vp-role">' + esc(gn.roleSnap || '') + '</span></div>' +
          '<div class="vp-body">' +
            '<button type="button" class="vp-shot" data-act="venue-photo" data-img="leejane-hero.jpg" data-name="' + esc(snap) + '" aria-label="' + esc(fill(ui('viewPhoto'), { t: snap })) + '"><img src="leejane-hero.jpg" alt="' + esc(altFor('leejane-hero.jpg', snap)) + '" decoding="async"></button>' +
            '<div class="vp-info">' +
              '<p class="vp-name">' + esc(snap) + '</p>' +
              '<p class="vp-note">' + esc(bs ? (gn.bsSnapNote || gn.snapNote || '') : (gn.snapNote || '')) + '</p>' +
            '</div>' +
          '</div>' +
        '</article>';
    return '<div class="vp" id="pkgVenuePreview" data-district="Gangnam">' +
      '<div class="vp-head"><span class="vp-head-k">' + esc(vd.tlWhere || '') + '</span><span class="vp-head-d">' + esc(districtLabel('Gangnam')) + '</span></div>' +
      '<div class="vp-grid' + (bs ? '' : ' vp-grid-4') + '">' + hmCard + dressCard + helperCard + snapCard + '</div>' +
    '</div>';
  }
  function venuePreviewHTML(district){
    if (district === 'Gangnam') return gangnamVenuePreviewHTML();
    var vd = L().venueDetail;
    if (!vd || !vd.districts) return '';
    var ids = (L().locations || []).map(function(l){ return l.id; });
    var id = ids.indexOf(district) > -1 ? district : ids[0];
    var d = vd.districts[id] || {};
    var tier = state.pkg === 'vip' ? 'vip' : 'signature';
    var showTier = state.pkg === 'vip' || state.pkg === 'signature';
    var cards = (d.slots || []).map(function(sl, si){
      var no = '0' + (si + 1);
      var role = (vd.slots && vd.slots[sl.role]) || '';
      var p = venuePreviewPick(sl, tier);
      var en = p.en || {};
      var isOpen = en.state === 'open';
      var tierTag = (p.tier && showTier && !en.note) ? '<span class="vp-tier">' + esc((vd.tier && vd.tier[p.tier]) || p.tier) + '</span>' : '';
      var alt = '';
      if (p.other && p.other.name !== en.name) {
        var ot = (vd.tier && vd.tier[p.other.tier]) || p.other.tier || '';
        var on = p.other.state === 'open' ? vd.uponBooking : p.other.name;
        alt = '<p class="vp-alt"><span class="vp-alt-k">' + esc(ot) + '</span> ' + esc(on) + '</p>';
      }
      var top = '<div class="vp-top"><span class="vp-no" aria-hidden="true">' + no + '</span><span class="vp-role">' + esc(role) + '</span>' + tierTag + '</div>';
      var choiceHTML = '';
      if (p.choice) {
        choiceHTML = '<div class="vp-choice" role="group" aria-label="' + esc(vd.choiceK || '') + '">' +
          '<p class="vp-choice-k">' + esc(vd.choiceK || '') + '</p>' +
          '<div class="vp-choice-opts">' +
            (p.options || []).map(function(o){
              var on = o.id === p.pickId;
              return '<button type="button" class="vp-choice-btn' + (on ? ' is-on' : '') + '" data-act="pick-pc" data-id="' + esc(o.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
                '<span class="vp-choice-n">' + esc(o.name) + '</span>' +
                (o.place ? '<span class="vp-choice-p">' + esc(o.place) + '</span>' : '') +
              '</button>';
            }).join('') +
          '</div>' +
          (vd.choiceNote ? '<p class="vp-choice-note">' + esc(vd.choiceNote) + '</p>' : '') +
        '</div>';
      }
      if (isOpen) {
        return '<article class="vp-card is-open" data-slot="' + no + '" data-state="open">' + top +
          '<div class="vp-body">' +
            '<div class="vp-shot is-empty" aria-hidden="true"></div>' +
            '<div class="vp-info">' +
              '<p class="vp-name is-pending">' + esc(vd.uponBooking) + '</p>' +
              '<p class="vp-open-s">' + esc(vd.finalizing) + '</p>' +
              alt +
            '</div>' +
          '</div>' +
        '</article>';
      }
      var img = venueShotFor(d, en);
      var shot = img
        ? '<button type="button" class="vp-shot" data-act="venue-photo" data-img="' + esc(img) + '" data-name="' + esc(en.name) + '" aria-label="' + esc(fill(ui('viewPhoto'), { t: en.name })) + '"><img src="' + esc(imgSrc(img)) + '" alt="' + esc(altFor(img, en.name)) + '" decoding="async"></button>'
        : '<div class="vp-shot is-empty" aria-hidden="true"></div>';
      return '<article class="vp-card' + (p.choice ? ' is-choice' : '') + '" data-slot="' + no + '" data-state="confirmed">' + top + choiceHTML +
        '<div class="vp-body">' + shot +
          '<div class="vp-info">' +
            '<p class="vp-name">' + esc(en.name) + '</p>' +
            (p.choice && en.place ? '<p class="vp-place">' + esc(en.place) + '</p>' : '') +
            (en.subway ? '<p class="vp-sub"><span class="vp-sub-k">' + esc(vd.subwayK) + '</span> ' + esc(en.subway) + '</p>' : '') +
            (p.choice && en.session ? '<p class="vp-session">' + esc(en.session) + '</p>' : '') +
            (en.excl ? '<p class="vd-excl">' + esc(en.excl) + '</p>' : '') +
            (en.map ? '<a class="vp-map" href="' + esc(en.map) + '" target="_blank" rel="noopener" aria-label="' + esc(en.name + ' — ' + vd.mapCta) + '">' + esc(vd.mapCta) + ' <span aria-hidden="true">↗</span></a>' : '') +
            (en.note ? '<p class="vp-note">' + esc(en.note) + '</p>' : '') +
            (en.langNote ? '<p class="vp-note">' + esc(en.langNote) + '</p>' : '') +
            alt +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    return '<div class="vp" id="pkgVenuePreview" data-district="' + esc(id) + '" data-tier="' + esc(tier) + '">' +
      '<div class="vp-head"><span class="vp-head-k">' + esc(vd.tlWhere) + '</span><span class="vp-head-d">' + esc(districtLabel(id)) + '</span></div>' +
      '<div class="vp-grid">' + cards + '</div>' +
    '</div>';
  }
  function venueDetailHTML(district, mode){
    var vd = L().venueDetail;
    if (!vd || !vd.districts) return '';
    var ids = (L().locations || []).map(function(l){ return l.id; });
    var id = ids.indexOf(district) > -1 ? district : ids[0];
    var d = vd.districts[id] || {};
    var isPkg = mode === 'booking';
    var tabs = ids.map(function(x){
      var on = x === id;
      return '<button type="button" class="vd-tab' + (on ? ' is-on' : '') + '" data-act="' + (isPkg ? 'venue-district' : 'daytab') + '" data-id="' + esc(x) + '" data-district="' + esc(x) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(districtLabel(x)) + '</button>';
    }).join('');
    var cards = (d.slots || []).map(function(sl, si){
      var no = '0' + (si + 1);
      var entries = sl.state === 'tiers' ? (sl.entries || []) : (sl.state === 'choice' ? (sl.options || []) : [sl]);
      var role = (vd.slots && vd.slots[sl.role]) || '';
      return '<article class="vd-card" data-slot="' + no + '">' +
        '<header class="vd-top"><span class="vd-no" aria-hidden="true">' + no + '</span><h3 class="vd-role">' + esc(role) + '</h3></header>' +
        (sl.state === 'choice' ? '<p class="vd-choice-note">' + esc(vd.choiceK || '') + (vd.choiceNote ? ' — ' + esc(vd.choiceNote) : '') + '</p>' : '') +
        entries.map(function(en){ return venueEntryHTML(vd, id, en); }).join('') +
      '</article>';
    }).join('');
    var sid = isPkg ? 'venueDetailPkg' : 'venueDetail';
    return '<section class="vd' + (isPkg ? ' vd-pkg' : '') + '" id="' + sid + '" data-district="' + esc(id) + '" data-mode="' + esc(mode) + '" aria-labelledby="vdTitle-' + mode + '">' +
      '<div class="vd-head"><div>' +
        '<p class="eyebrow">' + esc(vd.kicker) + '</p>' +
        '<h2 class="vd-title" id="vdTitle-' + mode + '">' + splitTitle(vd.title) + '</h2>' +
        '<p class="vd-lede">' + esc(vd.lede) + '</p>' +
      '</div></div>' +
      '<div class="vd-tabs" role="group" aria-label="' + esc(vd.tabsLabel) + '">' + tabs + '</div>' +
      venueRouteHTML(id) +
      '<div class="vd-grid">' + cards + '</div>' +
      (d.between ? '<div class="vd-between"><span class="vd-between-k">' + esc(vd.betweenK) + '</span><p>' + esc(d.between) + '</p></div>' : '') +
    '</section>';
  }
  /* ---------- Locations · district route mini-map (1px hairline SVG) ----------
     Subway exit → 01 Personal colour → 02 Hair & makeup → 03 Editorial portrait.
     Every label comes from the verified L().venueDetail data of the district (subway exit +
     walk minutes, studio name, Google Maps cid); open slots are hollow dashed circles
     labelled "Confirming". A confirmed leg carries the verified walking / bus minutes from
     venueDetail.route.seg. Tapping a stop scrolls to its venue card and highlights it. */
  var routeHitT = null;
  function vrEstW(s, size){
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 0x2060) continue;
      if (c >= 0x2E80 || (c >= 0x1100 && c <= 0x11FF)) w += 1;
      else if (c === 0x00B7) w += 0.6;
      else w += 0.55;
    }
    return w * size;
  }
  function vrWrap(text, maxW, size){
    text = String(text || '').trim();
    if (!text) return [];
    if (vrEstW(text, size) <= maxW) return [text];
    var out = [];
    if (text.indexOf(' · ') > -1) {
      var parts = text.split(' · '), cur = '';
      for (var i = 0; i < parts.length; i++) {
        var nxt = cur ? cur + ' · ' + parts[i] : parts[i];
        if (cur && vrEstW(nxt, size) > maxW) { out.push(cur); cur = parts[i]; }
        else cur = nxt;
      }
      if (cur) out.push(cur);
      return out;
    }
    if (text.indexOf(' ') > -1) {
      var words = text.split(' '), line = '';
      for (var j = 0; j < words.length; j++) {
        var cand = line ? line + ' ' + words[j] : words[j];
        if (line && vrEstW(cand, size) > maxW) { out.push(line); line = words[j]; }
        else line = cand;
      }
      if (line) out.push(line);
      return out;
    }
    var ln = '', acc = 0;
    for (var k = 0; k < text.length; k++) {
      var ch = text.charAt(k), cw = vrEstW(ch, size);
      if (acc + cw > maxW && ln) { out.push(ln); ln = ''; acc = 0; }
      ln += ch; acc += cw;
    }
    if (ln) out.push(ln);
    return out;
  }
  function vrModel(district){
    var vd = L().venueDetail;
    if (!vd || !vd.districts || !vd.districts[district]) return null;
    var d = vd.districts[district];
    var rd = vd.route || {};
    var tier = state.pkg === 'vip' ? 'vip' : 'signature';
    var showTier = state.pkg === 'vip' || state.pkg === 'signature';
    var stops = (d.slots || []).map(function(sl, si){
      var p = venuePreviewPick(sl, tier);
      var en = p.en || {};
      var open = en.state === 'open';
      var tierTag = (!open && sl.state === 'tiers' && showTier && !en.note) ? ((vd.tier && vd.tier[p.tier]) || p.tier) : '';
      return {
        no: '0' + (si + 1),
        role: (vd.slots && vd.slots[sl.role]) || '',
        name: open ? (rd.confirming || 'Confirming') : (en.name || ''),
        open: open,
        tier: tierTag,
        sub: open ? (vd.uponBooking || rd.confirming || '') : (en.subway || ''),
        map: open ? '' : (en.map || '')
      };
    });
    var segRaw = (rd.seg && rd.seg[district]) || {};
    var seg = segRaw[tier === 'vip' ? 'vip' : 'sig'] || '';
    return { vd: vd, rd: rd, stops: stops, seg: seg, tier: tier };
  }
  function vrAria(D){
    var parts = [D.rd.start || 'Subway exit'];
    D.stops.forEach(function(st){ parts.push(st.no + ' ' + st.role + ' (' + st.name + ')'); });
    return parts.join(' → ');
  }
  function vrStopOpenTag(D, st){
    return '<g class="vr-stop' + (st.open ? ' is-open' : '') + '" data-act="route-stop" data-slot="' + st.no + '" role="button" tabindex="0" aria-label="' + esc(fill(D.rd.stopAria || '{n} {name}', { n: st.no, name: st.name })) + '">';
  }
  function vrSvgWide(D){
    var W = 1000, railY = 54, sx = 42;
    var cx = [258, 540, 822], maxW = 262;
    var out = '', xs = [sx, cx[0], cx[1], cx[2]];
    for (var k = 0; k < 3; k++) {
      var a = xs[k], b = xs[k + 1];
      var ra = k === 0 ? 8 : 11, rb = 11;
      var openLeg = (k > 0 && D.stops[k - 1].open) || (D.stops[k] && D.stops[k].open);
      out += '<line class="vr-line' + (openLeg ? ' is-tbd' : '') + '" x1="' + (a + ra) + '" y1="' + railY + '" x2="' + (b - rb) + '" y2="' + railY + '"/>';
      if (k === 2 && !openLeg && D.seg) {
        out += '<text class="vr-seg" x="' + Math.round((a + b) / 2) + '" y="' + (railY - 14) + '" text-anchor="middle">' + esc(D.seg) + '</text>';
      }
    }
    out += '<circle class="vr-ring" cx="' + sx + '" cy="' + railY + '" r="5"/><circle class="vr-dot" cx="' + sx + '" cy="' + railY + '" r="2"/>' +
      '<text class="vr-start" x="' + sx + '" y="' + (railY + 30) + '" text-anchor="middle">' + esc(D.rd.start || 'Subway exit') + '</text>';
    var bottom = railY + 30;
    for (var i = 0; i < 3; i++) {
      var st = D.stops[i], x = cx[i];
      var roleY = railY + 32, nameY = railY + 60, ly = railY + 83;
      var lines = vrWrap(st.sub, maxW, st.open ? 11 : 12.5);
      var lastY = ly + Math.max(0, lines.length - 1) * 17;
      var mapY = lastY + 23;
      var btm = st.map ? mapY : lastY;
      if (btm > bottom) bottom = btm;
      var g = '<rect class="vr-hit" x="' + (x - 148) + '" y="' + (railY - 28) + '" width="296" height="' + (lastY + 12 - (railY - 28)) + '"/>';
      g += st.open
        ? '<circle class="vr-ring is-open" cx="' + x + '" cy="' + railY + '" r="8"/>'
        : '<circle class="vr-ring" cx="' + x + '" cy="' + railY + '" r="8"/><circle class="vr-dot" cx="' + x + '" cy="' + railY + '" r="3"/>';
      g += '<text class="vr-role" x="' + x + '" y="' + roleY + '" text-anchor="middle"><tspan class="vr-no">' + st.no + '</tspan><tspan dx="7">' + esc(st.role) + '</tspan>' +
        (st.tier ? '<tspan class="vr-tag" dx="6">· ' + esc(st.tier) + '</tspan>' : '') + '</text>';
      g += '<text class="vr-name' + (st.open ? ' is-pend' : '') + '" x="' + x + '" y="' + nameY + '" text-anchor="middle">' + esc(st.name) + '</text>';
      for (var li = 0; li < lines.length; li++) {
        g += '<text class="vr-sub' + (st.open ? ' is-pend' : '') + '" x="' + x + '" y="' + (ly + li * 17) + '" text-anchor="middle">' + esc(lines[li]) + '</text>';
      }
      out += vrStopOpenTag(D, st) + g + '</g>';
      if (st.map) {
        out += '<a class="vr-mapl" href="' + esc(st.map) + '" target="_blank" rel="noopener" aria-label="' + esc(fill(D.rd.mapAria || '{name}', { name: st.name })) + '">' +
          '<rect x="' + (x - 70) + '" y="' + (mapY - 17) + '" width="140" height="30"/>' +
          '<text class="vr-map" x="' + x + '" y="' + mapY + '" text-anchor="middle">Google Maps ↗</text></a>';
      }
    }
    var H = bottom + 22;
    return '<svg class="vr vr-wide" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="group" aria-label="' + esc(vrAria(D)) + '">' + out + '</svg>';
  }
  function vrSvgTall(D){
    var W = 350, rx = 20, tx = 42, maxW = W - tx - 8;
    var out = '', sy = 18;
    out += '<circle class="vr-ring" cx="' + rx + '" cy="' + sy + '" r="5"/><circle class="vr-dot" cx="' + rx + '" cy="' + sy + '" r="2"/>' +
      '<text class="vr-start" x="' + tx + '" y="' + (sy + 4) + '">' + esc(D.rd.start || 'Subway exit') + '</text>';
    var prev = { y: sy, r: 5, open: false, bottom: sy + 10 };
    var cy = sy + 42;
    for (var i = 0; i < 3; i++) {
      var st = D.stops[i];
      var openLeg = prev.open || st.open;
      out += '<line class="vr-line' + (openLeg ? ' is-tbd' : '') + '" x1="' + rx + '" y1="' + (prev.y + prev.r + 3) + '" x2="' + rx + '" y2="' + (cy - 11) + '"/>';
      if (i === 2 && !openLeg && D.seg) {
        out += '<text class="vr-seg" x="' + (tx - 2) + '" y="' + (prev.bottom + 20) + '"><tspan class="vr-arr">↓</tspan> ' + esc(D.seg) + '</text>';
      }
      var lines = vrWrap(st.sub, maxW, st.open ? 11 : 12.5);
      var ly = cy + 52;
      var lastY = ly + Math.max(0, lines.length - 1) * 17;
      var mapY = lastY + 23;
      var btm = st.map ? mapY : lastY;
      var g = '<rect class="vr-hit" x="0" y="' + (cy - 15) + '" width="' + W + '" height="' + (lastY + 12 - (cy - 15)) + '"/>';
      g += st.open
        ? '<circle class="vr-ring is-open" cx="' + rx + '" cy="' + cy + '" r="8"/>'
        : '<circle class="vr-ring" cx="' + rx + '" cy="' + cy + '" r="8"/><circle class="vr-dot" cx="' + rx + '" cy="' + cy + '" r="3"/>';
      g += '<text class="vr-role" x="' + tx + '" y="' + (cy + 4) + '"><tspan class="vr-no">' + st.no + '</tspan><tspan dx="7">' + esc(st.role) + '</tspan>' +
        (st.tier ? '<tspan class="vr-tag" dx="6">· ' + esc(st.tier) + '</tspan>' : '') + '</text>';
      g += '<text class="vr-name' + (st.open ? ' is-pend' : '') + '" x="' + tx + '" y="' + (cy + 32) + '">' + esc(st.name) + '</text>';
      for (var li = 0; li < lines.length; li++) {
        g += '<text class="vr-sub' + (st.open ? ' is-pend' : '') + '" x="' + tx + '" y="' + (ly + li * 17) + '">' + esc(lines[li]) + '</text>';
      }
      out += vrStopOpenTag(D, st) + g + '</g>';
      if (st.map) {
        out += '<a class="vr-mapl" href="' + esc(st.map) + '" target="_blank" rel="noopener" aria-label="' + esc(fill(D.rd.mapAria || '{name}', { name: st.name })) + '">' +
          '<rect x="' + (tx - 8) + '" y="' + (mapY - 18) + '" width="180" height="34"/>' +
          '<text class="vr-map" x="' + tx + '" y="' + mapY + '">Google Maps ↗</text></a>';
      }
      prev = { y: cy, r: 8, open: st.open, bottom: btm };
      cy = btm + (i === 1 ? 54 : 40);
    }
    var H = prev.bottom + 20;
    return '<svg class="vr vr-tall" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMin meet" role="group" aria-label="' + esc(vrAria(D)) + '">' + out + '</svg>';
  }
  function venueRouteHTML(district){
    var D = vrModel(district);
    if (!D) return '';
    var vd = D.vd;
    var pkgTier = state.pkg === 'vip' ? 'vip' : (state.pkg === 'signature' ? 'signature' : '');
    var tierK = pkgTier ? ((vd.tier && vd.tier[pkgTier]) || pkgTier) : '';
    /* Honest district transit & taxi tips, right below the route map (L().venueDetail.route.tips). */
    var tp = (vd.route && vd.route.tips) || null;
    var tipsHTML = '';
    if (tp && tp.districts && tp.districts[district]) {
      tipsHTML = '<div class="vr-tips" id="routeTips">' +
        '<p class="vr-tips-k">' + esc(tp.kicker || '') + '</p>' +
        '<p class="vr-tips-main">' + esc(tp.districts[district]) + '</p>' +
        (tp.app ? '<p class="vr-tips-app">' + esc(tp.app) + '</p>' : '') +
        (tp.fare ? '<p class="vr-tips-app">' + esc(tp.fare) + '</p>' : '') +
        (tp.note ? '<p class="vr-tips-note">' + esc(tp.note) + '</p>' : '') +
      '</div>';
    }
    return '<div class="vd-route" id="venueRoute" data-district="' + esc(district) + '" data-tier="' + esc(D.tier) + '">' +
      '<div class="vd-route-head"><span class="vd-route-k">' + esc(ui('route')) + '</span><span class="vd-route-d">' + esc(districtLabel(district) + (tierK ? ' · ' + tierK : '')) + '</span></div>' +
      vrSvgTall(D) + vrSvgWide(D) + tipsHTML +
    '</div>';
  }
  function routeGo(el){
    if (!el) return;
    var slot = el.getAttribute('data-slot');
    var card = document.querySelector('#venueDetail .vd-card[data-slot="' + slot + '"]');
    if (!card) return;
    var hd = document.querySelector('.hdr');
    var off = (hd ? hd.offsetHeight : 86) + 18;
    var top = card.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
    top = Math.max(0, Math.round(top));
    try { window.scrollTo({ top: top, behavior: prefersReduced() ? 'auto' : 'smooth' }); }
    catch (e) { window.scrollTo(0, top); }
    var cards = document.querySelectorAll('#venueDetail .vd-card');
    for (var i = 0; i < cards.length; i++) cards[i].classList.remove('is-hit');
    void card.offsetWidth;
    card.classList.add('is-hit');
    clearTimeout(routeHitT);
    routeHitT = setTimeout(function(){ card.classList.remove('is-hit'); }, 1800);
  }
  function refreshVenueUI(){
    var slotEl = document.getElementById('pkgVenuePreviewSlot');
    if (slotEl) { slotEl.innerHTML = venuePreviewHTML(draft.district); applyFaceFrames(slotEl); }
  }
  function setPcStudio(id){
    var sl = pcChoiceSlot();
    if (!sl) return;
    var ok = false;
    for (var i = 0; i < (sl.options || []).length; i++) if (sl.options[i].id === id) ok = true;
    if (!ok) return;
    state.pcChoice = id;
    try { sessionStorage.setItem(K_PC, id); } catch (e) {}
    refreshVenueUI();
    if (state.view === 'locations') renderLocations();
    syncQuoteAll();
    snapPress(document.querySelector('#pkgVenuePreview .vp-choice-btn.is-on'));
  }
  function venueScroll(){
    var el = document.getElementById('venueDetail');
    if (!el) return;
    var hd = document.querySelector('.hdr');
    var off = (hd ? hd.offsetHeight : 86) + 12;
    var top = el.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
    window.scrollTo(0, Math.max(0, Math.round(top)));
  }

  function jumpPkgScroll(){
    var el = document.getElementById('pkgDistrictStep');
    if (!el) return;
    var y = el.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - 64;
    window.scrollTo(0, Math.max(0, y));
  }
  function policyScroll(){
    var el = document.getElementById('homePolicy');
    if (!el || el.hidden) return;
    var hd = document.querySelector('.hdr');
    var off = (hd ? hd.offsetHeight : 86) + 12;
    var top = el.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
    window.scrollTo(0, Math.max(0, Math.round(top)));
  }

  function renderLocations(){
    var p = L().pages.locations;
    var u = L().ui;
    var html = tabHeroHTML('locations') + pageHead(p.label, p.title, p.lede) + '<div class="wrap">' +
      dayHTML() +
      venueDetailHTML(state.dayTab, 'locations') +
      L().locations.map(function(loc, i){
        return '<article class="loc" id="loc-' + esc(loc.id) + '">' +
          '<figure class="loc-img"><img src="' + esc(loc.img) + '" alt="' + esc(loc.name) + '"' + (loc.pos ? ' style="object-position:' + esc(loc.pos) + '"' : '') + ' loading="lazy"></figure>' +
          '<div class="loc-text">' +
            '<p class="kicker">' + ('0' + (i + 1)) + ' · <span class="loc-kr" lang="ko">' + esc(loc.kr) + '</span></p>' +
            '<h2 class="loc-name">' + esc(loc.name) + '</h2>' +
            '<p class="loc-mood">' + esc(loc.mood) + '</p>' +
            '<div class="meta-row"><span class="k">' + esc(u.goodFor) + '</span><span class="v">' + esc(loc.good) + '</span></div>' +
            '<div class="meta-row"><span class="k">' + esc(u.getting) + '</span><span class="v">' + esc(transitOf(loc)) + '</span></div>' +
            (loc.between ? '<div class="meta-row"><span class="k">' + esc(u.betweenStops) + '</span><span class="v">' + esc(loc.between) + '</span></div>' : '') +
            zoneAddonsHTML(loc.id) +
            '<button type="button" class="btn-outline" data-act="book-district" data-district="' + esc(loc.id) + '">' + esc(u.bookDistrict) + '</button>' +
          '</div>' +
        '</article>';
      }).join('') +
      '<p class="hint">' + esc(u.locationsSoon || '') + '</p>' +
      '<p class="hours-line">' + esc(u.hours) + '</p>' +
    '</div>';
    $('#view-locations').innerHTML = html;
    armTabHero($('#view-locations'));
    applyFaceFrames($('#view-locations'));
  }
  function transitOf(loc){ return loc.transit || ''; }
  function zoneAddonsHTML(zone){
    var u = L().ui;
    return addonList().filter(function(a){ return a.zone === zone; }).map(function(a){
      return '<div class="meta-row loc-addon"><span class="k">+ ' + esc(u.reqAddons) + '</span><span class="v"><strong>' + esc(a.t) + '</strong><br>' + esc(a.d) + (a.w ? ' · ' + esc(a.w) : '') + '</span></div>';
    }).join('');
  }

  function cRow(k, v, mono){
    return '<div class="c-row"><span class="k">' + esc(k) + '</span><span class="v' + (mono ? ' mono' : '') + '">' + esc(v) + '</span></div>';
  }

  /* ---------- quote bar ---------- */
  function unitLabel(t){
    var u = L().ui;
    if (t && t.flatPkg) return u.pkgFlatUnit || 'package price';
    return t.guests === 1 ? u.perPerson : fill(u.totalForGuests, { g: guestLabel(t.guests) });
  }

  function renderBar(){
    var bar = document.getElementById('qbar');
    if (!bar) return;
    var u = L().ui;
    var t = totalFor(draft.guests);
    var adds = checkedAddons();
    /* 2026-12-31 · before the guest picks anything, show a neutral 'from' state — never a package already locked in.
       2027-01-02 · except on the booking page itself: there the default district & package already sit selected on screen,
       so the bar mirrors them and its BOOK & PAY button opens checkout instead of being a no-op on the same page. */
    if (!state.chosen && state.view !== 'booking') {
      var fTpl = String((L().home && L().home.heroFrom) || u.homeFrom || 'From {p}').split('{p}');
      var fHTML = esc(fTpl[0]) + fmtCurHTML(PRICE.essential) + esc(fTpl[1] || '');
      bar.innerHTML = '<div class="qbar-in">' +
        '<button type="button" class="qbar-info" data-act="nav" data-view="booking" aria-label="' + esc(u.barSel) + '">' +
          '<span class="qbar-k">' + esc(u.barSel) + '</span>' +
          '<span class="qbar-v"><span class="qbar-amt">' + fHTML + '</span>' +
            '<span class="qbar-usd">≈ ' + esc(altMoney(PRICE.essential)) + ' · ' + esc(u.perPerson) + '</span></span>' +
          '<span class="qbar-sub">' + esc(u.barNeutral || '') + '</span>' +
        '</button>' +
        '<button type="button" class="btn qbar-btn" data-act="nav" data-view="booking">' + esc(u.barChoose || u.barBook) + '</button>' +
      '</div>';
      return;
    }
    bar.innerHTML = '<div class="qbar-in">' +
      '<button type="button" class="qbar-info" data-act="nav" data-view="booking" aria-label="' + esc(u.barSel) + '">' +
        '<span class="qbar-k">' + esc(u.barSel) + '</span>' +
        '<span class="qbar-v"><span class="qbar-amt">' + fmtCurHTML(t.total) + '</span>' +
          '<span class="qbar-usd">≈ ' + esc(altMoney(t.total)) + ' · ' + esc(unitLabel(t)) + '</span></span>' +
        '<span class="qbar-sub">' + esc(currentPkg().name) + ' · ' + esc(districtLabel(draft.district)) + (adds.length ? ' · ' + esc(adds.length === 1 ? u.barAddon1 : fill(u.barAddons, { n: adds.length })) : '') + (t.promo ? ' · ' + esc(t.promo.code + ((t.discount > 0) ? ' ' + fmtDiscountShort(t.discount, t) : '')) : '') + '</span>' +
      '</button>' +
      '<button type="button" class="btn qbar-btn" data-act="open-book">' + esc(u.barBook) + '</button>' +
    '</div>';
  }

  /* ---------- booking page quote panel ---------- */
  function qpRowsHTML(){
    var t = totalFor(draft.guests);
    return '<li class="qp-row"><span>' + esc(currentPkg().name) + '</span><em>' + esc(pkgPriceText(state.pkg)) + '</em></li>' +
      checkedAddons().map(function(id){
        var fu = ADDON_FLAT[id] ? flatUnitsFor(id, draft.guests) : 1;
        return '<li class="qp-row"><span>+ ' + esc(addonName(id)) + (ADDON_FLAT[id] && id === 'airport' ? ' <small class="qp-flat">' + esc(ui('flatNote')) + (fu > 1 ? ' × ' + fu : '') + '</small>' : '') + '</span><em>' + esc(moneyText(ADDON_PRICE[id] * fu)) + '</em></li>';
      }).join('') +
      (t.promo && t.discount > 0 ? '<li class="qp-row qp-row-promo"><span>' + esc(ui('promoRowLabel')) + ' · ' + esc(t.promo.code) + '</span><em>' + esc(fmtDiscount(t.discount, t)) + '</em></li>' : '');
  }
  function reassureHTML(){
    var r = L().reassure;
    if (!r) return '';
    var d = draft.district, p = state.pkg;
    var dur = (r.dur && r.dur[d] && r.dur[d][p]) || '';
    var meet = (d === 'Jongno' && p === 'vip' && r.meet.JongnoVip) ? r.meet.JongnoVip : ((r.meet && r.meet[d]) || '');
    var rows = [[r.timeK, dur], [r.cancelK, r.cancel], [r.meetK, meet]];
    return '<div class="reassure" id="reassure">' +
      '<p class="reassure-title">' + esc(r.title) + '</p>' +
      rows.map(function(x){
        return '<div class="reassure-row"><span class="reassure-k">' + esc(x[0]) + '</span><span class="reassure-v">' + esc(x[1]) + '</span></div>';
      }).join('') +
    '</div>';
  }
  function studioLangNote(district, pkg){
    var vd = L().venueDetail;
    var d = vd && vd.districts && vd.districts[district];
    if (!d) return '';
    var tier = pkg === 'vip' ? 'vip' : 'signature';
    var out = [];
    (d.slots || []).forEach(function(sl){
      var p = venuePreviewPick(sl, tier);
      var en = p.en || {};
      if (en.langNote && out.indexOf(en.langNote) === -1) out.push(en.langNote);
    });
    var note = out.join(' · ');
    if (state.lang === 'en' && note.indexOf(' · ') !== -1) {
      var segs = note.split(' · '), enSegs = [], restSegs = [];
      for (var i = 0; i < segs.length; i++) { if (/english/i.test(segs[i])) enSegs.push(segs[i]); else restSegs.push(segs[i]); }
      if (enSegs.length) note = enSegs.concat(restSegs).join(' · ');
    }
    return note;
  }
  function studioNoteHTML(){
    if (isGangnamPkg(state.pkg)) {
      var gv = (L().upcoming && L().upcoming.venue) || {};
      var bsV = state.pkg === 'bridalshower';
      var gNote = bsV ? (gv.studioNoteBs || gv.studioNote) : gv.studioNote;
      if (!gNote) return '';
      return '<p class="pkg-studio" id="pkgStudio"><span class="label">' + esc((bsV ? (gv.studioLabelBs || gv.studioLabel) : gv.studioLabel) || '') + '</span><span class="pkg-studio-v">' + esc(gNote) + '</span></p>';
    }
    var sn = L().studioNote;
    if (!sn) return '';
    var v = sn[draft.district] && sn[draft.district][state.pkg];
    if (!v) return '';
    return '<p class="pkg-studio" id="pkgStudio"><span class="label">' + esc(fill(sn.label || '', { d: districtLabel(draft.district) })) + '</span><span class="pkg-studio-v">' + esc(v) + '</span></p>';
  }

  function quotePanelHTML(){
    var u = L().ui;
    var t = totalFor(draft.guests);
    return '<aside class="qp" id="qp">' +
      '<div class="tool-row qp-top"><p class="label">' + esc(u.barSel) + '</p>' + curSwBlockHTML() + '</div>' +
      '<h2 class="qp-name">' + esc(currentPkg().name) + '</h2>' +
      '<p class="qp-amt">' + fmtCurHTML(t.total) + ' <span>≈ ' + esc(altMoney(t.total)) + '</span></p>' +
      '<p class="qp-sub">' + esc(unitLabel(t)) + ' · ' + esc(currentPkg().hours) + '</p>' +
      '<ul class="qp-list" id="qpList">' + qpRowsHTML() + '</ul>' +
      reassureHTML() +
      '<button type="button" class="btn btn-full" data-act="open-book">' + esc(u.barBook) + '</button>' +
      '<p class="qp-note">' + esc(u.reqUsdNote) + '</p>' +
      '<p class="qp-interp">' + esc(u.interpNote || '') + '</p>' +
      '<div class="qp-contact">' +
        '<p class="label">' + esc(u.contactTitle) + '</p>' +
        '<a class="btn-outline qp-wa" href="https://wa.me/821048510451" target="_blank" rel="noopener"><span>' + esc(u.waCta) + '</span><span aria-hidden="true">→</span></a>' +
        messengerBtnHTML('btn-outline qp-wa qp-msg') +
        '<p>WhatsApp · <a class="qp-link" href="https://wa.me/821048510451" target="_blank" rel="noopener"><span class="mono">+82 10-4851-0451</span></a></p>' +
        messengerRowHTML() +
        '<p>Email · <a class="qp-link" href="mailto:hello@seoulglowtrip.com">hello@seoulglowtrip.com</a></p>' +
        '<p>Instagram · <a class="qp-link" href="https://www.instagram.com/seoulglowtrip.official/" target="_blank" rel="noopener">@seoulglowtrip.official</a></p>' +
        '<p>KakaoTalk · <span class="mono">+82 10-4851-0451</span></p>' +
      '</div>' +
    '</aside>';
  }

  /* ---------- booking sheet ---------- */
  function contactMeta(ch){
    var f = L().form;
    var u = L().ui;
    if (ch === 'Instagram') return { label: f.instagram, ph: f.instagramPh, type: 'text', mode: 'text' };
    if (ch === 'KakaoTalk') return { label: f.kakao, ph: f.kakaoPh, type: 'text', mode: 'text' };
    if (ch === 'Email') return { label: u.reqContact || f.email, ph: f.emailPh, type: 'text', mode: 'email' };
    return { label: u.reqContact || f.whatsapp, ph: u.contactPh || f.whatsappPh, type: 'text', mode: 'email' };
  }

  /* Slots still being confirmed (state: 'open') in each district — used for the honest inline note in the request sheet and the Step 1 district cards. */
  function openRolesFor(district){
    var vd = L().venueDetail;
    var d = vd && vd.districts && vd.districts[district];
    if (!d || !d.slots) return [];
    var names = [];
    for (var i = 0; i < d.slots.length; i++) {
      var sl = d.slots[i];
      var ents = sl.state === 'tiers' ? (sl.entries || []) : (sl.state === 'choice' ? (sl.options || []) : [sl]);
      var hasOpen = false;
      for (var j = 0; j < ents.length; j++) { if (ents[j] && ents[j].state === 'open') hasOpen = true; }
      if (hasOpen) {
        var role = (vd.slots && vd.slots[sl.role]) || '';
        if (role && names.indexOf(role) === -1) names.push(role);
      }
    }
    return names;
  }
  function openSlotNoteText(district){
    var roles = openRolesFor(district);
    if (!roles.length) return '';
    var u = L().ui;
    return fill(u.openSlotNote || '{roles}', { roles: roles.join(', ') });
  }
  /* The button only opens the request card — nothing is sent until the guest taps a send link. */
  function submitLabelFor(channel){
    var u = L().ui;
    return u.reqSubmitEmail || u.reqSubmit;
  }

  function reqFormHTML(){
    var u = L().ui;
    var f = L().form;
    var cm = contactMeta(draft.channel);
    var channels = ['WhatsApp', 'Instagram', 'Email', 'KakaoTalk'];
    var gnPkg = isGangnamPkg(state.pkg);
    var districts = [['Jongno', u.locJongno], ['Myeongdong', u.locMyeongdong], ['Seongsu', u.locSeongsu], ['Gangnam', u.locGangnam]];
    var distNote = gnPkg ? gnNoteFor(state.pkg) : openSlotNoteText(draft.district);
    var moreOpen = !!state.reqMore;
    var noteOpen = !!state.reqNoteMore;
    /* 2026-12-31 · conversion pass — the five required fields (name · contact · date · times · guests) stay up top;
       the optional note folds under "Additional requests (optional)", and package · district · add-ons · channel stay under "Add details". */
    return '<div class="sheet-top">' +
        '<div class="sheet-head">' +
          '<p class="label">' + esc(u.barSel) + '</p>' +
          '<h2 class="sheet-title" id="sheetTitle">' + esc(u.reqTitle) + '</h2>' +
          '<p class="sheet-sub">' + esc(u.reqSub) + '</p>' +
        '</div>' +
        '<button type="button" class="sheet-x" data-act="close-sheet" aria-label="' + esc(u.reqClose) + '">✕</button>' +
      '</div>' +
      '<div class="sheet-body">' +
        '<div class="req-quote" id="reqQuote"></div>' +
        '<p class="usd-note">' + esc(u.reqUsdNote) + '</p>' +
        '<div class="field">' +
          '<label class="field-label" for="fName">' + esc(u.reqName) + '</label>' +
          '<input type="text" id="fName" name="name" autocomplete="name" maxlength="60" value="' + esc(draft.name) + '" placeholder="' + esc(u.namePh) + '">' +
          '<p class="field-error" id="errName" hidden></p>' +
        '</div>' +
        '<div class="field">' +
          '<label class="field-label" for="fContact" id="contactLabel">' + esc(cm.label) + '</label>' +
          '<input type="' + cm.type + '" id="fContact" name="contact" inputmode="' + cm.mode + '" autocomplete="off" value="' + esc(draft.contact) + '" placeholder="' + esc(cm.ph) + '">' +
          '<p class="field-error" id="errContact" hidden></p>' +
        '</div>' +
          '<div class="field">' +
            '<label class="field-label" for="fDate">' + esc(u.reqDate) + '</label>' +
            '<input type="date" id="fDate" name="date" value="' + esc(draft.date) + '">' +
            '<p class="field-hint" id="fLeadNote">' + esc(leadNoteText()) + '</p>' +
            '<p class="field-error" id="errDate" hidden></p>' +
            '<p class="field-hint" id="fDateWarn" hidden></p>' +
          '</div>' +
          '<div class="time-pair">' +
            '<div class="field">' +
              '<label class="field-label" for="fTime1">' + esc(u.reqTime1) + '</label>' +
              '<select class="time-select" id="fTime1" name="time1">' + timeOptionsHTML(draft.time1, u.rsvFlex) + '</select>' +
            '</div>' +
            '<div class="field">' +
              '<label class="field-label" for="fTime2">' + esc(u.reqTime2) + '</label>' +
              '<select class="time-select" id="fTime2" name="time2">' + timeOptionsHTML(draft.time2, u.rsvNone) + '</select>' +
            '</div>' +
          '</div>' +
          '<fieldset class="field">' +
            '<legend class="field-label">' + esc(u.reqGuests) + '</legend>' +
            '<div class="chips">' +
              [1, 2, 3, 4].map(function(n){
                var on = String(n) === String(draft.guests);
                return '<label class="chip"><input type="radio" name="guests" value="' + n + '"' + (on ? ' checked' : '') + '><span>' + n + '</span></label>';
              }).join('') +
            '</div>' +
          '</fieldset>' +
        '<button type="button" class="more-btn" id="reqNoteBtn" data-act="req-note-more" aria-expanded="' + (noteOpen ? 'true' : 'false') + '" aria-controls="reqNoteWrap"><span>' + esc(u.reqExtra || 'Additional requests (optional)') + '</span><span class="more-ico" aria-hidden="true">▾</span></button>' +
        '<div class="more-wrap" id="reqNoteWrap"' + (noteOpen ? '' : ' hidden') + '>' +
          '<div class="field">' +
            '<label class="field-label" for="fNote">' + esc(u.reqMemoLabel) + '</label>' +
            '<textarea id="fNote" name="note" rows="2" placeholder="' + esc(u.reqMemoPh) + '">' + esc(draft.note) + '</textarea>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="more-btn more-btn-stack" id="reqMoreBtn" data-act="req-more" aria-expanded="' + (moreOpen ? 'true' : 'false') + '" aria-controls="reqMore"><span>' + esc(u.moreOpts) + '</span><span class="more-ico" aria-hidden="true">▾</span></button>' +
        '<div class="more-wrap" id="reqMore"' + (moreOpen ? '' : ' hidden') + '>' +
          '<fieldset class="field sheet-pkg"><legend class="field-label">' + esc(u.packageLabel) + '</legend>' +
            '<div class="chips">' +
              pkgList().concat(gpkgList()).map(function(p){
                var on = state.pkg === p.id;
                return '<label class="chip"><input type="radio" name="sheetPkg" value="' + esc(p.id) + '"' + (on ? ' checked' : '') + '><span>' + esc(p.name) + '</span></label>';
              }).join('') +
            '</div>' +
            '<p class="field-hint">' + esc(u.pkgSelectNote) + '</p>' +
          '</fieldset>' +
          '<fieldset class="field">' +
            '<legend class="field-label">' + esc(u.reqDistrict) + '</legend>' +
            '<div class="chips">' +
              districts.map(function(d){
                var on = d[0] === draft.district;
                var openN = openRolesFor(d[0]).length;
                return '<label class="chip"><input type="radio" name="district" value="' + d[0] + '"' + (on ? ' checked' : '') + '><span>' + esc(d[1]) + (openN ? '<i class="chip-open" aria-hidden="true">!</i>' : '') + '</span></label>';
              }).join('') +
            '</div>' +
            '<p class="' + (gnPkg ? 'field-hint' : 'dist-open-note') + '" id="fDistOpen" role="status"' + (distNote ? '' : ' hidden') + '>' + esc(distNote) + '</p>' +
            (gnPkg ? '' : walkBadgeHTML('is-sheet')) +
          '</fieldset>' +
          '<fieldset class="field">' +
            '<legend class="field-label">' + esc(u.reqAddons) + '<span class="legend-note">' + esc(u.reqAddonsHint) + '</span></legend>' +
            '<div class="addon-list req-addons" id="reqAddons">' + sheetAddonsHTML() + '</div>' +
          '</fieldset>' +
          '<div class="field"><label class="field-label" for="sheetRefCode">' + esc(u.refCodeLabel) + '</label>' +
            '<input type="text" id="sheetRefCode" name="refCode" autocomplete="off" maxlength="40" value="' + esc(state.ref) + '" placeholder="' + esc(u.refCodePh) + '" aria-describedby="promoStatusSheet">' +
            '<p class="' + promoStatusClass() + '" id="promoStatusSheet" role="status" aria-live="polite">' + esc(promoStatusText()) + '</p></div>' +
          '<fieldset class="field">' +
            '<legend class="field-label">' + esc(u.reqChannel) + '</legend>' +
            '<div class="chips">' +
              channels.map(function(c){
                var on = c === draft.channel;
                return '<label class="chip"><input type="radio" name="channel" value="' + c + '"' + (on ? ' checked' : '') + '><span>' + c + '</span></label>';
              }).join('') +
            '</div>' +
          '</fieldset>' +
          '<div class="field">' +
            '<label class="consent-line"><input type="checkbox" id="fPhotoConsent" name="photoConsent"' + (draft.photoOk ? ' checked' : '') + '><span>' + esc(u.photoConsentLabel) + '</span></label>' +
            '<p class="field-hint">' + esc(u.photoConsentHint) + '</p></div>' +
        '</div>' +
        '<p class="form-note">' + esc(f.notice) + '</p>' +
        guaranteeInlineHTML('guarSheet') +
        '<button type="button" class="btn btn-full" data-act="req-submit">' + esc(submitLabelFor(draft.channel)) + '</button>' +
      '</div>';
  }

  function reqPlainText(rec){
    var u = L().ui;
    var f = L().form;
    var lines = [
      'SEOUL GLOW TRIP — ' + u.reqTitle,
      u.reqRef + ': ' + rec.ref,
      u.reqName + ': ' + (rec.name || '—'),
      u.reqPkg + ': ' + pkgById(rec.pkg).name + ' (' + moneyDualText(PRICE[rec.pkg]) + (isGangnamPkg(rec.pkg) ? ' · ' + u.pkgFlatUnit : '') + ')',
      u.reqDate + ': ' + (rec.date ? rec.date : (u.rsvFlex || '—')),
      u.reqTime1 + ': ' + (rec.time1 || u.rsvFlex)
    ];
    if (rec.time2) lines.push(u.reqTime2 + ': ' + rec.time2);
    lines.push(
      u.reqGuests + ': ' + guestLabel(rec.guests),
      u.reqDistrict + ': ' + districtLabel(rec.district)
    );
    if (rec.pc) lines.push((((L().venueDetail || {}).choiceShort) || 'Personal colour studio') + ': ' + pcStudioNameById(rec.pc));
    lines.push(
      u.reqAddons + ': ' + (rec.addons.length ? rec.addons.map(addonName).join(', ') : u.noneSelected)
    );
    if (rec.promo && (rec.discount || 0) > 0) lines.push(promoLineText({ code: rec.promo, discount: rec.discount || 0 }, rec));
    else if (rec.promo) lines.push(u.rsvRefLine + ': ' + rec.promo);
    lines.push(
      u.reqTotal + ': ' + moneyDualText(rec.total),
      f.channel + ': ' + rec.channel + ' · ' + rec.contact
    );
    if (rec.note) lines.push((u.reqMemoLabel || f.note) + ': ' + rec.note);
    lines.push(rec.photoOk ? u.rsvPhotoYes : u.rsvPhotoNo);
    if (rec.refCode && !rec.promo) lines.push(u.rsvRefLine + ': ' + rec.refCode);
    if (rec.utm && (rec.utm.source || rec.utm.campaign)) {
      var bits = [];
      if (rec.utm.source) bits.push('utm_source=' + rec.utm.source);
      if (rec.utm.campaign) bits.push('utm_campaign=' + rec.utm.campaign);
      lines.push(u.rsvUtmLine + ': ' + bits.join(' · '));
    }
    return lines.join('\n');
  }

  /* 2027-01-02 · payment-first checkout (the sheet's checkout screen).
     The guest has paid nothing before this screen: it holds the real PayPal link (official NCP payment page for a
     standard package · paypal.me amount prefill for add-ons or a promo code). Tapping it opens the PayPal page in a
     new tab and switches the sheet to the post-payment screen (reqPaidHTML) — WhatsApp, pre-filled with the booking
     summary, the reference and a placeholder for the PayPal receipt number. */
  function reqRowsHTML(rec){
    var u = L().ui;
    var f = L().form;
    var pk = pkgById(rec.pkg);
    var addonText = rec.addons.length ? rec.addons.map(addonName).join(' · ') : u.noneSelected;
    return '<div class="req-rows">' +
      cRow(u.reqRef, rec.ref, true) +
      cRow(u.reqName, rec.name || '—') +
      cRow(u.reqPkg, pk.name + ' · ' + moneyDualText(PRICE[rec.pkg])) +
      cRow(f.date, rec.date ? fmtDate(rec.date) : u.rsvFlex) +
      cRow(String(u.reqTime1).split(' · ')[0], rec.time1 || u.rsvFlex) +
      (rec.time2 ? cRow(String(u.reqTime2).split(' · ')[0], rec.time2) : '') +
      cRow(f.guests, guestLabel(rec.guests)) +
      cRow(f.district, districtLabel(rec.district)) +
      (rec.pc ? cRow((((L().venueDetail || {}).choiceShort) || 'Personal colour studio'), pcStudioNameById(rec.pc)) : '') +
      cRow(u.reqAddons, addonText) +
      (rec.refCode && !rec.promo ? cRow(u.rsvRefLine, rec.refCode, true) : '') +
      (rec.promo ? cRow((rec.discount || 0) > 0 ? u.promoRowLabel : u.rsvRefLine, rec.promo + ((rec.discount || 0) > 0 ? ' · ' + fmtDiscount(rec.discount, rec) : ''), true) : '') +
      cRow(u.reqTotal, moneyDualText(rec.total)) +
      (rec.note ? cRow(L().confirm.note, rec.note) : '') +
    '</div>';
  }
  function reqQuoteCardHTML(rec){
    var u = L().ui;
    var pk = pkgById(rec.pkg);
    return '<div class="req-quote req-quote-pay">' +
      '<div class="req-line"><span>' + esc(u.reqPkg) + '</span><b>' + esc(pk.name) + '</b></div>' +
      '<div class="req-line"><span>' + esc(u.reqDistrict) + '</span><b>' + esc(districtLabel(rec.district)) + '</b></div>' +
      (rec.pc ? '<div class="req-line req-line-pc"><span>' + esc((((L().venueDetail || {}).choiceShort) || 'Personal colour studio')) + '</span><b>' + esc(pcStudioNameById(rec.pc)) + '</b></div>' : '') +
      '<div class="req-line"><span>' + esc(u.reqDate) + '</span><b>' + esc(rec.date ? fmtDate(rec.date) : u.rsvFlex) + '</b></div>' +
      '<div class="req-line"><span>' + esc(u.reqGuests) + '</span><b>' + esc(guestLabel(rec.guests)) + '</b></div>' +
      '<div class="req-total"><span>' + esc(u.reqTotal) + '<small>' + esc(u.reqRef) + ' ' + esc(rec.ref) + '</small></span>' +
        '<strong>' + esc(moneyText(rec.total)) + '<small>≈ ' + esc(altMoney(rec.total)) + '</small></strong></div>' +
    '</div>';
  }
  function reqCardHTML(rec){
    var u = L().ui;
    var plain = reqPlainText(rec);
    var msg = postPayMessage(rec);
    var waHref = rsvWaHref(msg);
    var mailHref = rsvMailHref(msg, u.payMailSubj);
    var ppl = paypalCheckoutInfo(rec.pkg, rec.total, rec.guests, rec.addons, rec.promo, rec.discount);
    /* 2027-01-02 · Pre-Wedding now runs the same direct-checkout flow as Essential/Signature/VIP:
       one PayPal button (official NCP link AZQ6EG33DYDX6, US$1,705 per couple · paypal.me prefill when add-ons change the total),
       then the post-payment WhatsApp confirmation screen (state.paid → reqPaidHTML). */
    return '<div class="sheet-top">' +
        '<div class="sheet-head">' +
          '<p class="label">' + esc(u.reqTitle) + '</p>' +
          '<h2 class="sheet-title" id="sheetTitle">' + esc(u.checkoutTitle) + '</h2>' +
        '</div>' +
        '<button type="button" class="sheet-x" data-act="close-sheet" aria-label="' + esc(u.reqClose) + '">✕</button>' +
      '</div>' +
      '<div class="sheet-body">' +
        reqQuoteCardHTML(rec) +
        '<div class="paystep paystep-main">' +
          '<p class="paystep-k">' + esc(u.payStep1 || '') + '</p>' +
          '<p class="paystep-lead">' + esc(u.payStep1Note || '') + '</p>' +
          '<a class="btn btn-full req-pay-btn" id="reqPay" data-act="pay-go" href="' + esc(ppl.href) + '" target="_blank" rel="noopener">' + esc(paypalCheckoutLabel(ppl)) + ' <span aria-hidden="true">→</span></a>' +
          (ppl.official ? '<p class="req-paypal-note">' + esc(paypalOfficialNoteText(rec.pkg)) + '</p>' : '') +
          '<p class="req-paypal-note">' + esc(u.paypalRefNote || '') + '</p>' +
          '<p class="req-paypal-note">' + esc(u.paypalNote || '') + '</p>' +
        '</div>' +
        '<div class="paystep paystep-next">' +
          '<p class="paystep-k">' + esc(u.payStep2 || '') + '</p>' +
          '<p class="paystep-lead">' + esc(u.payStep2Note || '') + '</p>' +
          '<a class="rsv-btn rsv-wa req-send-wa" id="reqSendWa" href="' + esc(waHref) + '" target="_blank" rel="noopener">' + esc(u.payWaBtn) + ' <span aria-hidden="true">↗</span></a>' +
          '<a class="btn-outline btn-full req-send-mail" id="reqSendMail" href="' + esc(mailHref) + '">' + esc(u.sendMail) + '</a>' +
          '<button type="button" class="btn-outline btn-full req-copy-btn" data-act="req-copy">' + esc(u.copySummary) + '</button>' +
        '</div>' +
        guaranteeInlineHTML('guarCard') +
        '<div class="req-card">' +
          reqRowsHTML(rec) +
          '<pre class="req-text" id="reqText">' + esc(plain) + '</pre>' +
          '<p class="req-copyhint">' + esc(u.reqCopyHint) + '</p>' +
          (rec.channel === 'KakaoTalk' ? '<p class="req-kakao-hint">' + esc(u.kakaoHint || '') + '</p>' : '') +
          '<button type="button" class="btn btn-full" data-act="req-edit">' + esc(u.reqEdit) + '</button>' +
        '</div>' +
        '<div class="sheet-contact"><p class="note">' + esc(u.reqContactNote) + '</p></div>' +
      '</div>';
  }

  /* Post-payment next-step screen: shown the moment the guest taps the PayPal button.
     One big WhatsApp button (pre-filled summary + reference + PayPal receipt placeholder), email and copy as fallbacks. */
  function reqPaidHTML(rec){
    var u = L().ui;
    var msg = postPayMessage(rec);
    var waHref = rsvWaHref(msg);
    var mailHref = rsvMailHref(msg, u.payMailSubj);
    return '<div class="sheet-top">' +
        '<div class="sheet-head">' +
          '<p class="label">' + esc(u.paidKicker || '') + '</p>' +
          '<h2 class="sheet-title" id="sheetTitle">' + esc(u.paidTitle || '') + '</h2>' +
        '</div>' +
        '<button type="button" class="sheet-x" data-act="close-sheet" aria-label="' + esc(u.reqClose) + '">✕</button>' +
      '</div>' +
      '<div class="sheet-body">' +
        '<p class="paystep-lead paid-lead">' + esc(u.paidNote || '') + '</p>' +
        '<a class="rsv-btn rsv-wa req-send-wa" id="reqSendWa" href="' + esc(waHref) + '" target="_blank" rel="noopener">' + esc(u.payWaBtn) + ' <span aria-hidden="true">↗</span></a>' +
        '<a class="btn-outline btn-full req-send-mail" id="reqSendMail" href="' + esc(mailHref) + '">' + esc(u.sendMail) + '</a>' +
        '<button type="button" class="btn-outline btn-full req-copy-btn" data-act="req-copy">' + esc(u.copySummary) + '</button>' +
        '<p class="req-copyhint">' + esc(u.payDoneHint || '') + '</p>' +
        guaranteeInlineHTML('guarCard') +
        '<div class="req-card">' +
          reqRowsHTML(rec) +
          '<pre class="req-text" id="reqText">' + esc(msg) + '</pre>' +
          (rec.channel === 'KakaoTalk' ? '<p class="req-kakao-hint">' + esc(u.kakaoHint || '') + '</p>' : '') +
          '<button type="button" class="btn-outline btn-full" data-act="paid-back">' + esc(u.paidBack || '') + '</button>' +
          '<button type="button" class="btn btn-full" data-act="req-edit">' + esc(u.reqEdit) + '</button>' +
        '</div>' +
        '<div class="sheet-contact"><p class="note">' + esc(u.reqContactNote) + '</p></div>' +
      '</div>';
  }

  function reqCopy(){
    if (!state.confirm) return;
    var txt = state.paid ? postPayMessage(state.confirm) : reqPlainText(state.confirm);
    copyPlain(txt, function(){
      toast(L().ui.reqCopied || 'Copied to the clipboard.');
      var b = document.querySelector('.req-copy-btn');
      if (b) { b.textContent = L().ui.rsvCopied || 'Copied ✓'; b.classList.add('is-done'); }
    });
  }

  function stashSend(){
    var n = document.getElementById('reqSend');
    var h = document.getElementById('sendHome');
    if (n && h && n.parentNode !== h) { n.hidden = true; h.appendChild(n); }
    else if (n) { n.hidden = true; }
  }

  function renderSheet(){
    var host = document.getElementById('sheet');
    if (!host) return;
    stashSend();
    var prevPanel = host.querySelector('.sheet-panel');
    var prevTop = prevPanel ? prevPanel.scrollTop : 0;
    var inner = state.confirm ? (state.paid ? reqPaidHTML(state.confirm) : reqCardHTML(state.confirm)) : reqFormHTML();
    host.innerHTML = '<div class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1">' +
      '<div class="sheet-grab" aria-hidden="true"></div>' + inner + '</div>';
    applyFaceFrames(host);
    var newPanel = host.querySelector('.sheet-panel');
    if (newPanel && prevTop) newPanel.scrollTop = prevTop;
    if (!state.confirm) {
      var d = document.getElementById('fDate');
      if (d) { d.min = earliestIso(); d.max = latestIso(); }
      updateSheetQuote();
      syncRsvUI();
    } else {
      var slot = document.getElementById('reqSendSlot');
      var send = document.getElementById('reqSend');
      if (slot && send) {
        send.hidden = false;
        slot.appendChild(send);
        var waReq = send.querySelector('.send-link[data-ch="WhatsApp"]');
        if (waReq) waReq.setAttribute('href', 'https://wa.me/' + RSV_WA + '?text=' + encodeURIComponent(reqPlainText(state.confirm)));
        var emReq = send.querySelector('.send-link[data-ch="Email"]');
        if (emReq) emReq.setAttribute('href', rsvMailHref(reqPlainText(state.confirm)));
        var links = send.querySelectorAll('.send-link');
        for (var i = 0; i < links.length; i++) {
          links[i].classList.toggle('is-match', links[i].getAttribute('data-ch') === state.confirm.channel);
        }
        var kkReq = send.querySelector('.send-link[data-ch="KakaoTalk"]');
        if (kkReq) kkReq.textContent = L().ui.kakaoSend || 'KakaoTalk · copy +82 10-4851-0451';
      }
    }
  }

  function openSheet(opts){
    opts = opts || {};
    if (opts.pkg && PRICE[opts.pkg]) {
      if (!isGangnamPkg(state.pkg)) state.gangbukPkg = state.pkg;
      state.pkg = opts.pkg;
      if (isGangnamPkg(opts.pkg)) { if (draft.district !== 'Gangnam') state.gangbukDist = draft.district; draft.district = 'Gangnam'; draft.guests = PKG_GUESTS[opts.pkg] || draft.guests; }
      else if (draft.district === 'Gangnam') draft.district = state.gangbukDist || 'Jongno';
    }
    if (opts.district) draft.district = opts.district;
    if (opts.pkg || opts.district) state.chosen = true;
    state.confirm = null;
    state.paid = false;
    state.sheet = true;
    lastFocus = document.activeElement;
    renderSheet();
    var host = document.getElementById('sheet');
    if (host) { host.hidden = false; applyFaceFrames(host); }
    document.documentElement.classList.add('sheet-open');
    window.setTimeout(function(){
      var p = document.querySelector('#sheet .sheet-panel');
      if (p) { try { p.focus({ preventScroll: true }); } catch (e) { p.focus(); } }
    }, 50);
  }

  /* Package switch inside the booking sheet — keeps the request form in step. */
  function sheetPickPkg(id){
    if (!PRICE[id] || state.confirm) return;
    state.chosen = true;
    syncDraft();
    var wasGn = isGangnamPkg(state.pkg), nowGn = isGangnamPkg(id);
    if (nowGn) {
      if (draft.district !== 'Gangnam') state.gangbukDist = draft.district;
      draft.district = 'Gangnam';
      draft.guests = PKG_GUESTS[id] || draft.guests;
    } else {
      state.gangbukPkg = id;
      if (draft.district === 'Gangnam') draft.district = state.gangbukDist || 'Jongno';
      if (wasGn) draft.guests = '1';
    }
    state.pkg = id;
    state.addons = state.addons.filter(function(a){ return !isIncluded(a) && !!addonById(a) && addonAllowed(addonById(a)); });
    saveAddons();
    try { sessionStorage.setItem(K_PKG, id); sessionStorage.setItem(K_DIST, draft.district); } catch (e) {}
    renderSheet();
    renderBar();
    syncQuoteAll();
  }

  function closeSheet(){
    state.sheet = false;
    stashSend();
    var host = document.getElementById('sheet');
    if (host) { host.hidden = true; host.innerHTML = ''; }
    document.documentElement.classList.remove('sheet-open');
    if (lastFocus && lastFocus.focus && document.body.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function updateSheetQuote(){
    var box = document.getElementById('reqQuote');
    if (!box) return;
    var u = L().ui;
    var t = totalFor(draft.guests);
    var adds = checkedAddons();
    var pcn = pcStudioName(draft.district);
    var pcLabel = ((L().venueDetail || {}).choiceShort) || 'Personal colour studio';
    box.innerHTML =
      '<div class="req-line"><span>' + esc(u.reqPkg) + '</span><b>' + esc(currentPkg().name) + ' · ' + esc(t.flatPkg ? pkgPriceText(state.pkg) : moneyText(PRICE[state.pkg])) + '</b></div>' +
      '<div class="req-line"><span>' + esc(u.reqDistrict) + '</span><b>' + esc(districtLabel(draft.district)) + '</b></div>' +
      (pcn ? '<div class="req-line req-line-pc"><span>' + esc(pcLabel) + '</span><b>' + esc(pcn) + '</b></div>' : '') +
      adds.map(function(id){
        var fu = ADDON_FLAT[id] ? flatUnitsFor(id, draft.guests) : 1;
        return '<div class="req-line"><span>+</span><b>' + esc(addonName(id)) + ' · ' + esc(moneyText(ADDON_PRICE[id] * fu)) + (ADDON_FLAT[id] && id === 'airport' ? ' · ' + esc(u.flatNote) + (fu > 1 ? ' × ' + fu : '') : '') + '</b></div>';
      }).join('') +
      (t.promo && t.discount > 0 ? '<div class="req-line req-line-promo"><span>' + esc(u.promoRowLabel) + ' · ' + esc(t.promo.code) + '</span><b>' + esc(fmtDiscount(t.discount, t)) + '</b></div>' : '') +
      '<div class="req-total"><span>' + esc(u.reqTotal) + '<small>' + (t.flatPkg ? esc(u.pkgFlatNote) : esc(fmtMoney(t.perPerson)) + ' × ' + esc(guestLabel(t.guests))) + (t.flat ? ' + ' + esc(fmtMoney(t.flat)) + (checkedAddons().indexOf('airport') !== -1 ? ' ' + esc(u.flatNote) : '') : '') + '</small></span>' +
        '<strong>' + esc(moneyText(t.total)) + '<small>≈ ' + esc(altMoney(t.total)) + '</small></strong></div>';
    numPop(box.querySelector('.req-total strong'), 'sheet');
  }

  function syncDraft(){
    var nm = document.getElementById('fName');
    if (nm) draft.name = nm.value.trim();
    var d = document.getElementById('fDate');
    if (d) draft.date = d.value;
    var t1 = document.getElementById('fTime1');
    if (t1) draft.time1 = t1.value;
    var t2 = document.getElementById('fTime2');
    if (t2) draft.time2 = t2.value;
    var c = document.getElementById('fContact');
    if (c) draft.contact = c.value.trim();
    var n = document.getElementById('fNote');
    if (n) draft.note = n.value;
    var pcf = document.getElementById('fPhotoConsent');
    if (pcf) draft.photoOk = !!pcf.checked;
  }

  function syncQuoteAll(){
    renderBar();
    var qp = document.getElementById('qp');
    if (qp) {
      var t = totalFor(draft.guests);
      var nm = qp.querySelector('.qp-name');
      if (nm) nm.textContent = currentPkg().name;
      var am = qp.querySelector('.qp-amt');
      if (am) am.innerHTML = fmtCurHTML(t.total) + ' <span>≈ ' + esc(altMoney(t.total)) + '</span>';
      var sub = qp.querySelector('.qp-sub');
      if (sub) sub.textContent = unitLabel(t) + ' · ' + currentPkg().hours;
      var ls = document.getElementById('qpList');
      if (ls) ls.innerHTML = qpRowsHTML();
    }
    var rb = document.getElementById('reassure');
    if (rb) rb.outerHTML = reassureHTML();
    var ps = document.getElementById('pkgStudioSlot');
    if (ps) ps.innerHTML = studioNoteHTML();
    updateSheetQuote();
    syncRsvInputs();
    syncRsvUI();
    numPop(document.querySelector('#qp .qp-amt'), 'qp');
    numPop(document.querySelector('#qbar .qbar-amt'), 'qbar');
    numPop(document.querySelector('.pkg-card-detail .pkg-amount'), 'pkg');
  }

  function applyContactField(){
    var cm = contactMeta(draft.channel);
    var label = document.getElementById('contactLabel');
    var input = document.getElementById('fContact');
    if (label) label.textContent = cm.label;
    if (input) {
      input.type = cm.type;
      input.placeholder = cm.ph;
      input.setAttribute('inputmode', cm.mode);
    }
    /* The submit button only creates the request card; it never sends anything by itself. */
    var sb = document.querySelector('#sheet [data-act="req-submit"]');
    if (sb) sb.textContent = submitLabelFor(draft.channel);
  }

  function setMore(boxId, btn, open){
    var box = document.getElementById(boxId);
    if (box) box.hidden = !open;
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  function setFieldError(inputId, errId, msg){
    var el = document.getElementById(inputId);
    var er = document.getElementById(errId);
    if (el) { if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); }
    if (er) { if (msg) { er.textContent = msg; er.hidden = false; } else { er.textContent = ''; er.hidden = true; } }
    return !msg;
  }
  function checkName(){
    var f = L().form || {};
    syncDraft();
    var v = String(draft.name || '').trim();
    return setFieldError('fName', 'errName', v ? '' : (f.errName || 'Please tell us your name.'));
  }
  function checkDate(){
    var f = L().form || {};
    var u = L().ui;
    syncDraft();
    var st = dateLeadState(draft.date);
    var msg = '';
    if (st === 'empty') msg = f.errDate || 'Please choose your preferred date.';
    else if (st === 'past') msg = u.pastDateWarn || f.errDatePast || '';
    else if (st === 'lead') msg = fill(u.leadDateWarn || '', { date: fmtDate(earliestIso()) });
    else if (st === 'far') msg = u.farDateWarn || f.errDate || '';
    return setFieldError('fDate', 'errDate', msg);
  }
  function checkContact(){
    var f = L().form || {};
    syncDraft();
    var v = String(draft.contact || '').trim();
    var msg = '';
    if (!v) msg = f.errContact;
    else if (draft.channel === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = f.errEmail || f.errContact;
    return setFieldError('fContact', 'errContact', msg);
  }
  function clearErrors(){
    ['#errName', '#errDate', '#errContact'].forEach(function(sel){
      var el = $(sel);
      if (el) { el.hidden = true; el.textContent = ''; }
    });
    ['#fName', '#fDate', '#fContact'].forEach(function(sel){
      var el = $(sel);
      if (el) el.removeAttribute('aria-invalid');
    });
  }

  function submitRequest(){
    var f = L().form;
    clearErrors();
    syncDraft();

    var okName = checkName();
    var okContact = checkContact();
    var okDate = checkDate();
    if (!(okName && okContact && okDate)) {
      var first = !okName ? document.getElementById('fName') : (!okContact ? document.getElementById('fContact') : document.getElementById('fDate'));
      if (first) { try { first.focus(); } catch (e) {} }
      return;
    }

    var t = totalFor(draft.guests);
    var stamp = Date.now();
    var rec = {
      id: 'r' + stamp.toString(36) + Math.random().toString(36).slice(2, 6),
      ref: 'SGT-' + String(stamp).slice(-6),
      name: draft.name,
      pkg: state.pkg,
      total: t.total,
      subtotal: t.subtotal,
      discount: t.discount,
      perPerson: t.perPerson,
      base: t.base,
      flat: t.flat,
      flatPkg: t.flatPkg,
      promo: t.promo ? t.promo.code : '',
      date: draft.date,
      time1: draft.time1,
      time2: draft.time2,
      district: draft.district,
      pc: draft.district === 'Seongsu' ? (state.pcChoice || '') : '',
      guests: draft.guests,
      channel: draft.channel,
      contact: draft.contact,
      addons: checkedAddons(),
      note: draft.note,
      photoOk: !!draft.photoOk,
      refCode: state.ref,
      utm: { source: state.utm.source, campaign: state.utm.campaign },
      createdAt: new Date().toISOString()
    };

    state.confirm = rec;
    state.paid = false;
    gaEvent('booking_request', {
      package_id: rec.pkg,
      package_name: (pkgById(rec.pkg) || {}).name || rec.pkg,
      guests: parseInt(rec.guests, 10) || 1,
      district: rec.district,
      channel: rec.channel,
      currency: 'KRW',
      value: rec.total,
      discount: rec.discount,
      addons: (rec.addons || []).join(',') || null,
      personal_colour_studio: rec.pc ? (pcStudioNameById(rec.pc) || rec.pc) : null
    });
    try { localStorage.setItem('sgt.lastRequest', JSON.stringify(rec)); } catch (e) {}
    draft = { name: '', date: '', time1: '', time2: '', guests: rec.guests, district: rec.district, channel: rec.channel, contact: '', note: '', photoOk: false };
    renderSheet();
    /* one-tap: copy the summary right away (best effort — the Copy button stays visible) */
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        var cp = navigator.clipboard.writeText(reqPlainText(rec));
        if (cp && cp.catch) cp.catch(function(){});
      }
    } catch (e) {}
    var host = document.getElementById('sheet');
    var panel = host ? host.querySelector('.sheet-panel') : null;
    if (panel) panel.scrollTop = 0;
  }

  /* ---------- booking view ---------- */
  function pkgSelectHTML(){
    var gnLine = isGangnamPkg(state.pkg);
    var list = gnLine ? gpkgList() : pkgList();
    return '<div class="pkg-select" role="group" aria-label="' + esc(ui('pkgSelect')) + '">' +
      list.map(function(p){
        var on = state.pkg === p.id;
        var best = p.id === 'signature';
        var sub = p.sub ? p.sub : (p.hours + ' · ' + ui('pkSub' + p.id.charAt(0).toUpperCase() + p.id.slice(1)));
        return '<button type="button" class="pkg-opt' + (on ? ' is-on' : '') + '" data-act="pick-pkg" data-pkg="' + esc(p.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="pkg-dot" aria-hidden="true"></span>' +
          '<span class="pkg-opt-main">' +
            '<span class="pkg-opt-name">' + esc(p.name) + (best ? '<span class="pkg-opt-tag">' + esc(ui('bestBadge')) + '</span>' : '') + '</span>' +
            '<span class="pkg-opt-sub">' + esc(sub) + '</span>' +
          '</span>' +
          '<span class="pkg-opt-price' + (p.priceTpl ? ' is-from' : '') + '">' + (p.priceTpl ? priceTplHTML(p.priceTpl, PRICE[p.id]) : fmtCurHTML(PRICE[p.id])) + '<small>' + esc(refSub(PRICE[p.id], p.usd)) + '</small></span>' +
        '</button>';
      }).join('') +
    '</div>';
  }

  function addonHTML(a, compact){
    var inc = isIncluded(a.id);
    var on = inc || state.addons.indexOf(a.id) !== -1;
    var isReel = a.id === 'reel15';
    var playIco = '<svg viewBox="0 0 8 10" aria-hidden="true"><path d="M0 0l8 5-8 5z"/></svg>';
    var thumbLabel = isReel ? (ui('reelWatch') + ' — ' + a.t) : fill(ui('viewPhoto'), { t: a.t });
    var thumb = (!compact && a.img)
      ? '<button type="button" class="addon-thumb' + (isReel ? ' is-reel' : '') + '" data-act="' + (isReel ? 'reel-play' : 'addon-view') + '" data-id="' + esc(a.id) + '" aria-label="' + esc(thumbLabel) + '"><img src="' + esc(a.img) + '" alt="' + esc(a.alt || '') + '" loading="lazy">' + (isReel ? '<span class="thumb-play" aria-hidden="true">' + playIco + '<span>0:30</span></span>' : '') + '</button>'
      : '';
    var sample = isReel
      ? '<button type="button" class="addon-sample" data-act="reel-play" data-id="' + esc(a.id) + '">' + playIco + '<span>' + esc(ui('reelWatch')) + ' · 0:30</span></button>'
      : '';
    return '<article class="addon' + (inc ? ' is-included' : '') + (on ? ' is-on' : '') + '" data-addon="' + esc(a.id) + '">' + thumb +
      '<div class="addon-col">' +
      '<button type="button" class="addon-toggle" data-act="' + (compact ? 'sheet-addon' : 'addon') + '" data-id="' + esc(a.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '"' + (inc ? ' aria-disabled="true"' : '') + '>' +
      '<span class="addon-box" aria-hidden="true"><svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 6.4l2.8 2.8L10.5 3"/></svg></span>' +
      '<span class="addon-text"><span class="addon-name">' + esc(a.t) + (inc ? '<span class="addon-pill">' + esc(ui('includedPill')) + '</span>' : '') + '</span><span class="addon-desc">' + esc(a.d) + '</span></span>' +
      '<span class="addon-meta">' + (inc ? esc(ui('includedPill')) : (ADDON_PRICE[a.id] !== undefined ? fmtCurHTML(ADDON_PRICE[a.id]) : '')) + '<small>' + esc(a.m) + (ADDON_FLAT[a.id] && a.id === 'airport' ? ' · ' + esc(ui('flatNote')) : '') + '</small></span>' +
      '</button>' + sample +
      '</div></article>';
  }

  function addonPriceText(a){
    var u = L().ui;
    if (!a) return '';
    return a.from ? fill(u.fromFmt, { p: fmtCur(ADDON_PRICE[a.id] || 0) }) : fmtCur(ADDON_PRICE[a.id] || 0);
  }
  function addonPriceHTML(a){
    var u = L().ui;
    if (!a) return '';
    return a.from ? fill(u.fromFmt, { p: fmtCurHTML(ADDON_PRICE[a.id] || 0) }) : fmtCurHTML(ADDON_PRICE[a.id] || 0);
  }

  function zoneAddons(zone){
    return addonList().filter(function(a){ return a.zone === zone; });
  }

  function arowHTML(a, compact){
    var u = L().ui;
    var inc = isIncluded(a.id);
    var on = inc || state.addons.indexOf(a.id) !== -1;
    /* 2026-12-31 · unified add-ons list: region badge (district, or All districts) + the walk note */
    var badge = a.zone ? ui('loc' + a.zone) : ui('adZoneAll');
    var hasDetail = !!addonDetailById(a.id);
    var isReel = a.id === 'reel15';
    var price = inc ? esc(u.includedPill) : addonPriceHTML(a);
    var icon = on
      ? '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 6.4l2.8 2.8L10.5 3"/></svg>'
      : '<span aria-hidden="true">+</span>';
    var addBtn = inc
      ? '<span class="arow-add is-included">' + esc(u.includedPill) + '</span>'
      : '<button type="button" class="arow-add' + (on ? ' is-on' : '') + '" data-act="' + (compact ? 'sheet-addon' : 'addon') + '" data-id="' + esc(a.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + icon + esc(on ? u.addedBtn : u.addBtn) + '</button>';
    var thumbAct = hasDetail ? 'addon-open' : (isReel ? 'reel-play' : 'addon-view');
    var thumb = a.img
      ? '<img src="' + esc(imgSrc(a.img)) + '" alt="' + esc(a.alt || '') + '"' + (a.pos ? ' style="object-position:' + esc(a.pos) + '"' : '') + ' loading="lazy">'
      : addonPlaceholderHTML('mini');
    var titleHTML = hasDetail
      ? '<button type="button" class="arow-title" data-act="addon-open" data-id="' + esc(a.id) + '">' + esc(a.t) + '</button>'
      : '<span class="arow-title is-static">' + esc(a.t) + '</span>';
    var detailsBtn = hasDetail
      ? '<button type="button" class="arow-details" data-act="addon-open" data-id="' + esc(a.id) + '">' + esc(u.detailsBtn) + ' <span aria-hidden="true">→</span></button>'
      : '';
    var lookbookBtn = ALBUM_IDS.indexOf(a.id) !== -1
      ? '<button type="button" class="arow-look" data-act="album-open" data-id="' + esc(a.id) + '">' + esc(fill(ui('albumLookbook'), { n: albumCount(a.id) })) + '</button>'
      : '';
    return '<article class="arow' + (on ? ' is-on' : '') + (inc ? ' is-included' : '') + '" data-addon="' + esc(a.id) + '">' +
      '<button type="button" class="arow-img' + (a.img ? '' : ' is-ph') + '" data-act="' + thumbAct + '" data-id="' + esc(a.id) + '" aria-label="' + esc(a.t) + '">' + thumb + '</button>' +
      '<div class="arow-body">' +
        '<p class="arow-kicker"><span class="az-badge">' + esc(badge) + '</span>' + (a.w ? ' <span class="arow-walk">' + esc(a.w) + '</span>' : '') + '</p>' +
        '<h3 class="arow-name">' + titleHTML + '</h3>' +
        '<p class="arow-desc">' + esc(a.d) + '</p>' +
        '<p class="arow-meta">' + esc(a.m) + '</p>' +
        (a.x ? '<p class="arow-x">' + esc(a.x) + '</p>' : '') +
        '<div class="arow-foot">' +
          '<span class="arow-price">' + price + '</span>' +
          '<span class="arow-act">' + lookbookBtn + detailsBtn + addBtn + '</span>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function pkgAddonsHTML(){
    /* 2026-12-31 · unified list — all 9 visible add-ons in every district (premium stays hidden:true). */
    return addonList().filter(addonAllowed).map(function(a){ return arowHTML(a, false); }).join('');
  }

  function sheetAddonsHTML(){
    return addonList().filter(addonAllowed).map(function(a){ return arowHTML(a, true); }).join('');
  }

  function addonDetailById(id){
    var list = L().addonDetails || [];
    for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; }
    return null;
  }

  function addonDetailHTML(sp){
    var u = L().ui;
    var a = addonById(sp.id) || {};
    var inc = isIncluded(sp.id);
    var on = inc || state.addons.indexOf(sp.id) !== -1;
    var media = sp.media || [];
    var alts = sp.alts || [];
    var cells = sp.cells || [];
    var scols = sp.cols || 4;
    var mix = !!sp.mixMedia;
    var cellOff = mix ? media.length : 0;
    /* Cells-only sheets (spa-sheet.jpg: 4 columns x 3 rows of 3:4 cells, 600x800 each, 2400x2400;
       CSS .ad-shot.is-cell .sc img width:400%) replace the media list. With sp.mixMedia (yhlayuen-sheet.jpg:
       2 columns x 1 row of 3:2 cells, 750x500 each, 1500x500) the media photos come first and the sheet
       cells follow; inline width:(scols*100)% makes one cell exactly one column wide for any column count. */
    var gal = (cells.length && !mix) ? '' : media.map(function(m, i){
          return '<figure class="ad-shot' + (i === 0 ? ' is-main' : '') + '"><img src="' + esc(imgSrc(m)) + '" alt="' + esc(alts[i] || '') + '" loading="lazy"></figure>';
        }).join('');
    gal += cells.map(function(c, i){
          return '<figure class="ad-shot is-cell' + ((i === 0 && !mix) ? ' is-main' : '') + '"><span class="sc"><img src="' + esc(sp.sheet) + '" alt="' + esc(alts[cellOff + i] || '') + '" loading="lazy" style="width:' + (scols * 100) + '%;left:-' + (c[0] * 100) + '%;top:-' + (c[1] * 100) + '%"></span></figure>';
        }).join('');
    var gallery = (cells.length || media.length)
      ? '<div class="ad-gallery' + (sp.five ? ' is-five' : (sp.lead ? ' is-lead' : (sp.quad ? ' is-quad' : (sp.portrait ? ' is-portrait' : (sp.two ? ' is-two' : ''))))) + '">' + gal + '</div>'
      : (sp.placeholder ? '<div class="ad-ph">' + addonPlaceholderHTML('card') + '</div>' : '');
    var items = (sp.items && sp.items.length)
      ? '<p class="ad-items-label">' + esc(u.chooseOne) + '</p><ul class="ad-items">' + sp.items.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'
      : '';
    var rows = (sp.rows || []).map(function(r){
      return '<div><dt>' + esc(r.k) + '</dt><dd>' + esc(r.v) + '</dd></div>';
    }).join('');
    var addLabel = inc ? u.includedPill : (on ? u.addedBtn : u.adAdd);
    var icon = on
      ? '<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 6.4l2.8 2.8L10.5 3"/></svg>'
      : '<span aria-hidden="true">+</span>';
    var btn = inc
      ? '<span class="btn ad-add is-included">' + esc(addLabel) + '</span>'
      : '<button type="button" class="btn ad-add' + (on ? ' is-on' : '') + '" data-act="ad-add" data-id="' + esc(sp.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + icon + '<span>' + esc(addLabel) + '</span></button>';
    return '<div class="ad-panel" role="dialog" aria-modal="true" aria-labelledby="adTitle" tabindex="-1">' +
      '<div class="ad-top">' +
        '<div><p class="label">' + esc(sp.kicker) + '</p><h2 class="ad-title" id="adTitle">' + esc(sp.title) + '</h2></div>' +
        '<button type="button" class="sheet-x" data-act="ad-close" aria-label="' + esc(u.close) + '">✕</button>' +
      '</div>' +
      '<div class="ad-body">' +
        gallery +
        '<p class="ad-lede">' + esc(sp.lede) + '</p>' +
        items +
        (rows ? '<dl class="ad-meta">' + rows + '</dl>' : '') +
        (sp.note ? '<p class="ad-note">' + esc(sp.note) + '</p>' : '') +
        '<div class="ad-foot">' +
          '<p class="ad-price">' + esc(addonPriceText(a)) + '<small>' + esc([a.m, a.w].filter(Boolean).join(' · ')) + '</small></p>' +
          btn +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderAddonDetail(){
    var host = document.getElementById('addonDetail');
    if (!host) return;
    var prev = host.querySelector('.ad-panel');
    var top = prev ? prev.scrollTop : 0;
    var sp = state.addonDetail ? addonDetailById(state.addonDetail) : null;
    host.innerHTML = sp ? addonDetailHTML(sp) : '';
    applyFaceFrames(host);
    var cur = host.querySelector('.ad-panel');
    if (cur && top) cur.scrollTop = top;
  }

  function openAddonDetail(id){
    if (!addonDetailById(id)) return;
    state.addonDetail = id;
    renderAddonDetail();
    var host = document.getElementById('addonDetail');
    if (host) { host.hidden = false; applyFaceFrames(host); }
    document.documentElement.classList.add('adetail-open');
    window.setTimeout(function(){
      var p = document.querySelector('#addonDetail .ad-panel');
      if (p) { try { p.focus({ preventScroll: true }); } catch (e) { p.focus(); } }
    }, 50);
  }

  function closeAddonDetail(){
    state.addonDetail = null;
    var host = document.getElementById('addonDetail');
    if (host) { host.hidden = true; host.innerHTML = ''; }
    document.documentElement.classList.remove('adetail-open');
  }

  function walkBadgeHTML(cls){
    var u = L().ui;
    return '<p class="walk-badge' + (cls ? ' ' + cls : '') + '"><span class="wb-k">' + esc(u.walkK) + '</span><span class="wb-t">' + esc(u.walkBadge) + '</span></p>';
  }

  function addonPlaceholderHTML(mode){
    var u = L().ui;
    return '<span class="ph-in">' +
      '<span class="ph-seal" aria-hidden="true">印</span>' +
      '<span class="ph-sc" aria-hidden="true">EORAYEON · INSA-DONG</span>' +
      (mode === 'mini' ? '' : '<span class="ph-t">' + esc(u.photosOnTheWay || '') + '</span>') +
    '</span>';
  }

  function addonCardHTML(sp){
    var u = L().ui;
    var a = addonById(sp.id) || {};
    var media = sp.media || [];
    var alts = sp.alts || [];
    var ph = !media.length;
    var hero = ph
      ? '<button type="button" class="apx-img is-ph" data-act="addon-open" data-id="' + esc(sp.id) + '" aria-label="' + esc(sp.title) + '">' + addonPlaceholderHTML('card') + '</button>'
      : '<button type="button" class="apx-img' + (sp.cardPortrait ? '' : ' is-wide') + '" data-act="addon-open" data-id="' + esc(sp.id) + '" aria-label="' + esc(sp.title) + '"><img src="' + esc(imgSrc(media[0] || '')) + '" alt="' + esc(alts[0] || '') + '"' + (sp.pos ? ' style="object-position:' + esc(sp.pos) + '"' : '') + ' loading="lazy"></button>';
    return '<article class="apx-card" id="addon-partner-' + esc(sp.id) + '">' +
      hero +
      '<p class="apx-kicker">' + esc(sp.kicker) + '</p>' +
      '<h3 class="apx-name">' + esc(sp.title) + '</h3>' +
      '<p class="apx-lede">' + esc(sp.lede) + '</p>' +
      '<div class="apx-foot">' +
        '<p class="apx-meta">' + esc([a.m, a.w].filter(Boolean).join(' · ') + ' · ' + addonPriceText(a)) + '</p>' +
        '<button type="button" class="apx-link" data-act="addon-open" data-id="' + esc(sp.id) + '">' + esc(u.detailsBtn) + ' <span aria-hidden="true">→</span></button>' +
        '<button type="button" class="apx-link apx-look" data-act="album-open" data-id="' + esc(sp.id) + '">' + esc(fill(u.albumLookbook, { n: albumCount(sp.id) })) + ' <span aria-hidden="true">→</span></button>' +
      '</div>' +
    '</article>';
  }

  /* Booking Step 1 — ONE horizontal 4-column district bar:
     Myeongdong · Seongsu · Jongno · Gangnam (Cheongdam).
     The three Gangbuk districts show their own walk/taxi note and the Essential · Signature · VIP line;
     Gangnam (Cheongdam) shows the V9 Hair & Makeup info + opening event note and the two Gangnam courses. */
  function walkInfoHTML(){
    var tp = ((L().venueDetail || {}).route || {}).tips || null;
    if (!tp || !tp.districts || !tp.districts[draft.district]) return walkBadgeHTML('is-pkg');
    return '<div class="dist-walk" id="distWalk">' +
      '<p class="walk-badge"><span class="wb-k">' + esc(tp.kicker || ui('walkK')) + '</span><span class="wb-t">' + esc(tp.districts[draft.district]) + '</span></p>' +
      (tp.fare ? '<p class="walk-fare">' + esc(tp.fare) + '</p>' : '') +
    '</div>';
  }
  function gnInfoHTML(){
    var up = L().upcoming || {};
    var u = L().ui;
    if (!up.partnerName) return '';
    var perk = up.perk || {};
    var facts = (up.facts || []).map(function(f){ return '<div><dt>' + esc(f.k) + '</dt><dd>' + esc(f.v) + '</dd></div>'; }).join('');
    return '<div class="gn-info" id="gnInfo">' +
      '<div class="gn-info-head">' +
        '<figure class="gn-logo"><img src="' + V9_LOGO_SRC + '" alt="' + esc(up.partnerLogoAlt || up.partnerName) + '"></figure>' +
        '<div><p class="gn-partner-k">' + esc(up.partnerTag || '') + '</p><h3 class="gn-info-n">' + esc(up.partnerName) + '</h3>' +
        '<button type="button" class="u-link gn-look" data-act="album-open" data-id="v9-hairmakeup">' + esc(fill(u.albumLookbook, { n: albumCount('v9-hairmakeup') })) + ' <span aria-hidden="true">→</span></button></div>' +
      '</div>' +
      '<div class="gn-info-body">' +
        '<div class="gn-info-main">' +
          ((u.gnDistrictNote || u.bsDistrictNote) ? '<p class="gn-info-note">' + esc(gnNoteFor(state.pkg)) + '</p>' : '') +
          (facts ? '<dl class="gn-facts">' + facts + '</dl>' : '') +
        '</div>' +
        (perk.text ? '<div class="gn-perk' + (perk.caption ? ' gn-perk-pic' : '') + '" role="note">' + gnPerkPicHTML() + '<div class="gn-perk-body"><p class="gn-perk-k">' + esc(perk.kicker || '') + '</p><p class="gn-perk-t">' + esc(perk.text) + '</p>' + (perk.note ? '<p class="gn-perk-n">' + esc(perk.note) + '</p>' : '') + '</div></div>' : '') +
      '</div>' +
    '</div>';
  }
  function districtStepHTML(){
    var u = L().ui;
    var gnLine = isGangnamPkg(state.pkg);
    var cur = gnLine ? 'Gangnam' : draft.district;
    var order = ['Jongno', 'Myeongdong', 'Seongsu', 'Gangnam'];
    var shortMap = (L().venueDetail && L().venueDetail.short) || {};
    var tabs = order.map(function(id){
      var on = cur === id;
      var label;
      if (id === 'Gangnam') {
        label = '<span class="dist-tab-l">' + esc(u.distTabGangnam || districtLabel('Gangnam')) + '</span>' +
          (u.distTabGangnamSub ? '<span class="dist-tab-s">' + esc(u.distTabGangnamSub) + '</span>' : '');
      } else {
        label = '<span class="dist-tab-l">' + esc(shortMap[id] || districtLabel(id)) + '</span>';
      }
      var openN = id === 'Gangnam' ? 0 : openRolesFor(id).length;
      return '<button type="button" class="dist-tab' + (on ? ' is-on' : '') + '" data-act="pick-district" data-district="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        label + (openN ? '<span class="dist-tab-dot" aria-hidden="true"></span>' : '') +
      '</button>';
    }).join('');
    var openNote = gnLine ? '' : openSlotNoteText(draft.district);
    return '<section class="step-dist" id="pkgDistrictStep">' +
      '<p class="eyebrow">' + esc(u.stepDistrictKicker) + '</p>' +
      '<h2 class="sec-title">' + esc(u.stepDistrictTitle) + '</h2>' +
      '<div class="dist-bar" role="group" aria-label="' + esc(u.reqDistrict) + '">' + tabs + '</div>' +
      '<p class="bk-note dist-note">' + esc(u.stepDistrictNote) + '</p>' +
      (gnLine ? gnInfoHTML() : walkInfoHTML()) +
      '<p class="dist-open-note" id="distOpenNote" role="status"' + (openNote ? '' : ' hidden') + '>' + esc(openNote) + '</p>' +
      '<div class="dist-preview" id="pkgVenuePreviewSlot">' + venuePreviewHTML(draft.district) + '</div>' +
    '</section>';
  }

  /* ---------- Package · live booking summary (copy · WhatsApp · Email) ----------
     Assembled in the guest's language from the exact live choices: package, guest count,
     district, add-ons (ADDON_FLAT.airport = one flat ₩110,000 per car, never multiplied by
     guests), preferred date / note and the calculated total. The fields below write into
     the same draft the request sheet uses, so both stay in step. */
  var RSV_WA = '821048510451';
  var RSV_MAIL = 'hello@seoulglowtrip.com';
  var rsvCopyT = null;
  function rsvMessage(){
    var u = L().ui;
    var f = L().form || {};
    var t = totalFor(draft.guests);
    var pk = currentPkg();
    var adds = checkedAddons();
    var out = [];
    out.push(u.rsvHead || 'SEOUL GLOW TRIP — Booking summary');
    out.push('');
    if (draft.name) out.push(u.reqName + ': ' + draft.name);
    out.push(u.reqPkg + ': ' + pk.name + ' · ' + (t.flatPkg ? (((String(pk.priceTpl || '{p}').split('{p}')[0] || '') + moneyDualText(PRICE[state.pkg]) + (String(pk.priceTpl || '{p}').split('{p}')[1] || ''))) + ' (' + u.pkgFlatUnit + ')' : moneyDualText(PRICE[state.pkg]) + ' ' + u.perPerson));
    out.push(u.reqGuests + ': ' + guestLabel(t.guests));
    out.push(u.reqDistrict + ': ' + districtLabel(draft.district));
    var pcn = pcStudioName(draft.district);
    if (pcn) out.push((((L().venueDetail || {}).choiceShort) || 'Personal colour studio') + ': ' + pcn);
    var sln = studioLangNote(draft.district, state.pkg);
    if (sln) out.push((u.rsvLangLine || 'Studio language') + ': ' + sln);
    out.push(u.reqAddons + ': ' + (adds.length ? adds.map(function(id){
      var fu = ADDON_FLAT[id] ? flatUnitsFor(id, t.guests) : 1;
      return addonName(id) + ' (' + moneyText(ADDON_PRICE[id] * fu) + (ADDON_FLAT[id] ? (id === 'airport' ? ' ' + u.flatNote : '') : ' ' + u.perPerson) + (fu > 1 ? ' × ' + fu : '') + ')';
    }).join(', ') : u.noneSelected));
    if (draft.date) out.push(u.reqDate + ': ' + fmtDate(draft.date) + (draft.date < todayIso() ? ' — ' + u.pastDateWarn : (isNearDate(draft.date) ? ' — ' + (u.nearDateWarn || '') : '')));
    out.push(u.reqTime1 + ': ' + (draft.time1 || u.rsvFlex));
    if (draft.time2) out.push(u.reqTime2 + ': ' + draft.time2);
    if (draft.note) out.push((u.reqMemoLabel || u.rsvNote || f.note || 'Note') + ': ' + String(draft.note).replace(/\s*\n\s*/g, ' / '));
    out.push(draft.photoOk ? u.rsvPhotoYes : u.rsvPhotoNo);
    if (state.ref && !(t.promo && t.discount > 0)) out.push(u.rsvRefLine + ': ' + state.ref);
    if (t.promo && t.discount > 0) out.push(promoLineText(t.promo, t));
    var utmBits = [];
    if (state.utm.source) utmBits.push('utm_source=' + state.utm.source);
    if (state.utm.campaign) utmBits.push('utm_campaign=' + state.utm.campaign);
    if (utmBits.length) out.push(u.rsvUtmLine + ': ' + utmBits.join(' · '));
    out.push('');
    out.push(u.reqTotal + ': ' + moneyDualText(t.total));
    if (t.flatPkg) out.push('· ' + pk.name + ' — ' + fmtMoney(t.base) + ' (' + u.pkgFlatUnit + ')');
    else out.push('· ' + pk.name + ' — ' + fmtMoney(PRICE[state.pkg]) + ' × ' + guestLabel(t.guests) + ' = ' + fmtMoney(PRICE[state.pkg] * t.guests));
    adds.forEach(function(id){
      var price = ADDON_PRICE[id] || 0;
      if (ADDON_FLAT[id]) {
        var fu = flatUnitsFor(id, t.guests);
        out.push('· ' + addonName(id) + ' — ' + fmtMoney(price) + (fu > 1 ? ' × ' + fu + ' = ' + fmtMoney(price * fu) : (id === 'airport' ? ' ' + u.flatNote : '')));
      }
      else out.push('· ' + addonName(id) + ' — ' + fmtMoney(price) + ' × ' + guestLabel(t.guests) + ' = ' + fmtMoney(price * t.guests));
    });
    if (t.discount) out.push('· ' + (t.promo ? t.promo.code : 'Promo') + ' — ' + fmtDiscount(t.discount, t));
    out.push('');
    out.push((u.payRefLine || 'Payment reference') + ': ' + (u.payRefPh || ''));
    out.push(u.rsvUsdNote || '');
    return out.join('\n');
  }
  function rsvWaHref(msg){ return 'https://wa.me/' + RSV_WA + '?text=' + encodeURIComponent(msg); }
  function rsvMailHref(msg, subj){
    var u = L().ui;
    return 'mailto:' + RSV_MAIL + '?subject=' + encodeURIComponent(subj || u.rsvMailSubj || 'Booking request — SEOUL GLOW TRIP') + '&body=' + encodeURIComponent(msg);
  }
  /* 2027-01-02 · post-payment WhatsApp message: the guest taps WhatsApp right after paying;
     the text carries the full booking summary (package · district · studio incl. 분칠하는 고양이 when chosen · date · guests · total)
     plus the booking reference and a placeholder for the PayPal receipt number. */
  function postPayMessage(rec){
    var u = L().ui;
    var pk = pkgById(rec.pkg);
    var out = [];
    out.push(u.payWaHead || 'Hello SEOUL GLOW TRIP! I have just paid for my booking.');
    out.push('');
    out.push(u.reqRef + ': ' + rec.ref);
    /* creator / referral code — kept in the post-payment WhatsApp confirmation so the attribution is never lost */
    if (rec.promo && (rec.discount || 0) > 0) out.push(promoLineText({ code: rec.promo, discount: rec.discount || 0 }, rec));
    else if (rec.promo || rec.refCode) out.push(u.rsvRefLine + ': ' + (rec.promo || rec.refCode));
    out.push(u.reqPkg + ': ' + pk.name + ' · ' + moneyDualText(rec.total));
    out.push(u.reqDistrict + ': ' + districtLabel(rec.district));
    if (rec.pc) out.push((((L().venueDetail || {}).choiceShort) || 'Personal colour studio') + ': ' + pcStudioNameById(rec.pc));
    out.push(u.reqDate + ': ' + (rec.date ? fmtDate(rec.date) : u.rsvFlex));
    out.push(u.reqTime1 + ': ' + (rec.time1 || u.rsvFlex));
    if (rec.time2) out.push(u.reqTime2 + ': ' + rec.time2);
    out.push(u.reqGuests + ': ' + guestLabel(rec.guests));
    if (rec.addons && rec.addons.length) out.push(u.reqAddons + ': ' + rec.addons.map(addonName).join(', '));
    out.push(u.reqTotal + ': ' + moneyDualText(rec.total));
    out.push('');
    out.push((u.payRefLine || 'Payment reference') + ': ' + (u.payRefPh || ''));
    out.push(u.payWaAsk || '');
    return out.join('\n');
  }
  function rsvHTML(){
    var u = L().ui;
    var f = L().form || {};
    var msg = rsvMessage();
    var rsvTot = totalFor(draft.guests);
    var rsvTotal = rsvTot.total;
    var rsvPP = paypalCheckoutInfo(state.pkg, rsvTotal, draft.guests, checkedAddons(), rsvTot.promo ? rsvTot.promo.code : '', rsvTot.discount);
    var msgNote = draft.note || '';
    var moreOpen = !!state.rsvMore;
    var noteOpen = !!state.rsvNoteMore;
    /* 2026-12-31 · conversion pass — the five required fields (name · contact · date · times · guests) sit up top;
       the optional note folds under "Additional requests (optional)"; promo code and photo consent stay under "Add details". */
    return '<section class="rsv" id="rsvSec">' +
      '<div class="tool-row"><p class="eyebrow">' + esc(u.rsvKicker) + '</p>' + curSwBlockHTML() + '</div>' +
      '<h2 class="sec-title">' + esc(u.rsvTitle) + '</h2>' +
      '<p class="bk-note">' + esc(u.rsvLede) + '</p>' +
      '<div class="rsv-fields">' +
        '<div class="field"><label class="field-label" for="rsvName">' + esc(u.reqName) + '</label>' +
          '<input type="text" id="rsvName" name="rsvName" autocomplete="name" maxlength="60" value="' + esc(draft.name) + '" placeholder="' + esc(u.namePh) + '"></div>' +
        '<div class="field"><label class="field-label" for="rsvContact">' + esc(u.reqContact) + '</label>' +
          '<input type="text" id="rsvContact" name="rsvContact" inputmode="email" autocomplete="off" maxlength="80" value="' + esc(draft.contact) + '" placeholder="' + esc(u.contactPh) + '"></div>' +
        '<div class="field"><label class="field-label" for="rsvDate">' + esc(u.reqDate) + '</label>' +
          '<input type="date" id="rsvDate" name="rsvDate" value="' + esc(draft.date) + '">' +
          '<p class="field-hint" id="rsvLeadNote">' + esc(leadNoteText()) + '</p></div>' +
        '<div class="time-pair">' +
          '<div class="field"><label class="field-label" for="rsvTime1">' + esc(u.reqTime1) + '</label>' +
            '<select class="time-select" id="rsvTime1" name="rsvTime1">' + timeOptionsHTML(draft.time1, u.rsvFlex) + '</select></div>' +
          '<div class="field"><label class="field-label" for="rsvTime2">' + esc(u.reqTime2) + '</label>' +
            '<select class="time-select" id="rsvTime2" name="rsvTime2">' + timeOptionsHTML(draft.time2, u.rsvNone) + '</select></div>' +
        '</div>' +
        '<fieldset class="field"><legend class="field-label">' + esc(u.reqGuests) + '</legend>' +
          '<div class="chips">' + [1, 2, 3, 4].map(function(n){
            var on = String(n) === String(draft.guests);
            return '<label class="chip"><input type="radio" name="rsvGuests" value="' + n + '"' + (on ? ' checked' : '') + '><span>' + n + '</span></label>';
          }).join('') + '</div></fieldset>' +
      '</div>' +
      '<button type="button" class="more-btn" id="rsvNoteBtn" data-act="rsv-note-more" aria-expanded="' + (noteOpen ? 'true' : 'false') + '" aria-controls="rsvNoteWrap"><span>' + esc(u.reqExtra || 'Additional requests (optional)') + '</span><span class="more-ico" aria-hidden="true">▾</span></button>' +
      '<div class="more-wrap" id="rsvNoteWrap"' + (noteOpen ? '' : ' hidden') + '>' +
        '<div class="field"><label class="field-label" for="rsvNote">' + esc(u.reqMemoLabel) + '</label>' +
          '<textarea id="rsvNote" name="rsvNote" rows="2" placeholder="' + esc(u.reqMemoPh) + '">' + esc(msgNote) + '</textarea></div>' +
      '</div>' +
      '<button type="button" class="more-btn more-btn-stack" id="rsvMoreBtn" data-act="rsv-more" aria-expanded="' + (moreOpen ? 'true' : 'false') + '" aria-controls="rsvMore"><span>' + esc(u.moreOpts) + '</span><span class="more-ico" aria-hidden="true">▾</span></button>' +
      '<div class="more-wrap" id="rsvMore"' + (moreOpen ? '' : ' hidden') + '>' +
        '<div class="field"><label class="field-label" for="refCodeInput">' + esc(u.refCodeLabel) + '</label>' +
          '<input type="text" id="refCodeInput" name="refCode" autocomplete="off" maxlength="40" value="' + esc(state.ref) + '" placeholder="' + esc(u.refCodePh) + '" aria-describedby="promoStatusRsv">' +
          '<p class="' + promoStatusClass() + '" id="promoStatusRsv" role="status" aria-live="polite">' + esc(promoStatusText()) + '</p></div>' +
        '<div class="field"><label class="consent-line"><input type="checkbox" id="rsvPhotoConsent" name="photoConsent"' + (draft.photoOk ? ' checked' : '') + '><span>' + esc(u.photoConsentLabel) + '</span></label>' +
          '<p class="field-hint">' + esc(u.photoConsentHint) + '</p></div>' +
      '</div>' +
      '<p class="rsv-warn" id="rsvWarn" role="alert" hidden></p>' +
      '<div class="rsv-card"><pre class="rsv-text" id="rsvText">' + esc(msg) + '</pre></div>' +
      guaranteeInlineHTML('guarBook') +
      '<div class="paystep paystep-main">' +
      '<p class="paystep-k">' + esc(u.payStep1 || '') + '</p>' +
      '<p class="rsv-hint" id="rsvPayNote">' + esc(u.rsvPayNote) + '</p>' +
      '<div class="rsv-paypal" id="rsvPaypalBox"><p class="paygate"><span class="paygate-badge">' + esc(u.paypalGate || '') + '</span></p><p class="rsv-paypal-link"><a class="u-link" id="rsvPaypalLink" href="' + esc(rsvPP.href) + '" target="_blank" rel="noopener">' + esc(paypalCheckoutLabel(rsvPP)) + ' <span aria-hidden="true">→</span></a></p><span class="rsv-paypal-note" id="rsvPaypalOfficialNote"' + (rsvPP.official ? '' : ' hidden') + '>' + esc(paypalOfficialNoteText(state.pkg)) + '</span><span class="rsv-paypal-note">' + esc(u.paypalRefNote || '') + '</span><span class="rsv-paypal-note">' + esc(u.paypalNote || '') + '</span></div>' +
      '</div>' +
      '<div class="paystep paystep-next"><p class="paystep-k">' + esc(u.payStep2 || '') + '</p>' +
      '<p class="rsv-hint">' + esc(u.payStep2Note || '') + '</p>' +
      '<div class="rsv-acts">' +
        '<a class="rsv-btn rsv-wa" id="rsvWa" href="' + esc(rsvWaHref(msg)) + '" target="_blank" rel="noopener">' + esc(u.rsvWa) + ' <span aria-hidden="true">↗</span></a>' +
        '<a class="rsv-btn rsv-mail" id="rsvMail" href="' + esc(rsvMailHref(msg)) + '">' + esc(u.rsvMail) + ' <span aria-hidden="true">↗</span></a>' +
        '<button type="button" class="rsv-btn rsv-copy" id="rsvCopy" data-act="rsv-copy" aria-label="' + esc(u.rsvCopy) + '">' + esc(u.rsvCopy) + '</button>' +
      '</div>' +
      '<p class="rsv-hint">' + esc(u.payDoneHint || '') + '</p></div>' +
      '<p class="rsv-interp">' + esc(u.interpNote || '') + '</p>' +
      '<p class="rsv-policy"><button type="button" class="u-link" id="rsvPolicy" data-act="policy-go">' + esc((L().policy || {}).linkLabel || '') + ' <span aria-hidden="true">→</span></button></p>' +
    '</section>';
  }
  function syncRsvInputs(){
    var radios = document.querySelectorAll('input[name="rsvGuests"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = (radios[i].value === String(draft.guests));
    var rc = document.getElementById('refCodeInput');
    if (rc && rc.value !== state.ref) rc.value = state.ref;
    var sc = document.getElementById('sheetRefCode');
    if (sc && sc.value !== state.ref) sc.value = state.ref;
    syncPromoUI();
    var pc = document.getElementById('rsvPhotoConsent');
    if (pc) pc.checked = !!draft.photoOk;
    var pcf = document.getElementById('fPhotoConsent');
    if (pcf) pcf.checked = !!draft.photoOk;
    syncNameInputs();
    syncContactInputs();
    syncTimeInputs();
  }
  function syncNameInputs(){
    var a = document.getElementById('rsvName'), b = document.getElementById('fName');
    if (a && a.value !== draft.name) a.value = draft.name;
    if (b && b.value !== draft.name) b.value = draft.name;
  }
  function syncContactInputs(){
    var a = document.getElementById('rsvContact'), b = document.getElementById('fContact');
    if (a && a.value !== draft.contact) a.value = draft.contact;
    if (b && b.value !== draft.contact) b.value = draft.contact;
  }
  function syncChannelChips(){
    var radios = document.querySelectorAll('#sheet input[name="channel"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = (radios[i].value === draft.channel);
  }
  function syncTimeInputs(){
    var pairs = [['rsvTime1', 'fTime1', draft.time1], ['rsvTime2', 'fTime2', draft.time2]];
    for (var i = 0; i < pairs.length; i++) {
      for (var j = 0; j < 2; j++) {
        var el = document.getElementById(pairs[i][j]);
        if (el && el.value !== pairs[i][2]) el.value = pairs[i][2];
      }
    }
  }
  function syncPromoUI(){
    var st = promoStatusText();
    var cls = promoStatusClass();
    $$('.promo-status').forEach(function(el){ el.textContent = st; el.className = cls; });
    var rc = document.getElementById('refCodeInput');
    if (rc && rc.value !== state.ref) rc.value = state.ref;
    var sc = document.getElementById('sheetRefCode');
    if (sc && sc.value !== state.ref) sc.value = state.ref;
  }
  function syncRsvUI(){
    var u = L().ui;
    syncPromoUI();
    /* 2027-01-02 · payment-first: checkout needs a date at least 2 days ahead (KST).
       Empty, past, today/tomorrow (D+0/D+1) and beyond-14-days dates all block the payment link. */
    var st = dateLeadState(draft.date);
    var blocked = st !== '';
    var wt = dateWarnText(draft.date);
    var warn = document.getElementById('rsvWarn');
    if (warn) { warn.hidden = !wt; warn.textContent = wt; }
    var fw = document.getElementById('fDateWarn');
    if (fw) { fw.hidden = !wt; fw.textContent = wt; }
    var pre = document.getElementById('rsvText');
    if (!pre) return;
    var msg = rsvMessage();
    pre.textContent = msg;
    /* keep the PayPal link in step with the live total (promo code, guests, add-ons):
       official NCP link for a standard package booking, paypal.me amount prefill otherwise */
    var pp = document.getElementById('rsvPaypalLink');
    if (pp) {
      var pt = totalFor(draft.guests);
      var pinfo = paypalCheckoutInfo(state.pkg, pt.total, draft.guests, checkedAddons(), pt.promo ? pt.promo.code : '', pt.discount);
      if (blocked) { pp.removeAttribute('href'); pp.setAttribute('tabindex', '-1'); pp.setAttribute('aria-disabled', 'true'); pp.classList.add('is-off'); }
      else { pp.setAttribute('href', pinfo.href); pp.removeAttribute('tabindex'); pp.removeAttribute('aria-disabled'); pp.classList.remove('is-off'); }
      pp.innerHTML = esc(paypalCheckoutLabel(pinfo)) + ' <span aria-hidden="true">→</span>';
      var pon = document.getElementById('rsvPaypalOfficialNote');
      if (pon) { pon.hidden = !pinfo.official; pon.textContent = paypalOfficialNoteText(state.pkg); }
    }
    var wa = document.getElementById('rsvWa');
    if (wa) {
      if (blocked) { wa.removeAttribute('href'); wa.classList.add('is-off'); wa.setAttribute('aria-disabled', 'true'); }
      else { wa.setAttribute('href', rsvWaHref(msg)); wa.classList.remove('is-off'); wa.removeAttribute('aria-disabled'); }
    }
    var ml = document.getElementById('rsvMail');
    if (ml) {
      if (blocked) { ml.removeAttribute('href'); ml.classList.add('is-off'); ml.setAttribute('aria-disabled', 'true'); }
      else { ml.setAttribute('href', rsvMailHref(msg)); ml.classList.remove('is-off'); ml.removeAttribute('aria-disabled'); }
    }
    var cp = document.getElementById('rsvCopy');
    if (cp) {
      cp.disabled = blocked;
      cp.classList.toggle('is-off', blocked);
      if (!cp.classList.contains('is-done')) cp.textContent = u.rsvCopy;
    }
  }
  function rsvCopied(){
    var btn = document.getElementById('rsvCopy');
    if (!btn) return;
    btn.textContent = L().ui.rsvCopied || 'Copied ✓';
    btn.classList.add('is-done');
    clearTimeout(rsvCopyT);
    rsvCopyT = setTimeout(function(){
      var b = document.getElementById('rsvCopy');
      if (b) { b.classList.remove('is-done'); b.textContent = L().ui.rsvCopy; }
    }, 2200);
  }
  function copyPlain(text, done){
    var fallback = function(){
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) {}
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      if (ok) done(); else toast(L().ui.rsvCopyFail || 'Copy is blocked here.');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
        return;
      }
    } catch (e) {}
    fallback();
  }
  function copyKakao(){
    copyPlain('+82 10-4851-0451', function(){ toast(L().ui.rsvCopied || 'Copied ✓'); });
  }
  function rsvCopy(){
    if (dateLeadState(draft.date) !== '') { toast(dateWarnText(draft.date) || (L().form || {}).errDate || ''); return; }
    var msg = rsvMessage();
    var fallback = function(){
      var ok = false;
      try {
        var ta = document.createElement('textarea');
        ta.value = msg;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        try { ta.setSelectionRange(0, msg.length); } catch (e) {}
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      if (ok) rsvCopied(); else toast(L().ui.rsvCopyFail || 'Copy is blocked here.');
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(rsvCopied, fallback);
        return;
      }
    } catch (e) {}
    fallback();
  }
  function bookingFlowHTML(){
    var b = L().bkFlow || {};
    if (!b.s1t) return '';
    var steps = [
      ['①', 'STEP 01', b.s1t, b.s1d],
      ['②', 'STEP 02', b.s2t, b.s2d],
      ['③', 'STEP 03', b.s3t, b.s3d]
    ];
    return '<section class="bkflow" id="bkFlow" aria-label="' + esc(b.aria || '') + '">' +
      '<p class="bkflow-k">' + esc(b.kicker || '') + '</p>' +
      '<ol class="bkflow-list">' + steps.map(function(x){
        return '<li class="bkflow-step"><span class="bkflow-no" aria-hidden="true">' + x[0] + '</span>' +
          '<div class="bkflow-body"><p class="bkflow-k2">' + x[1] + '</p>' +
          '<p class="bkflow-t">' + esc(x[2] || '') + '</p>' +
          '<p class="bkflow-d">' + esc(x[3] || '') + '</p></div></li>';
      }).join('') + '</ol></section>';
  }
  function renderBooking(){
    var p = L().pages.booking;
    var u = L().ui;
    var pk = currentPkg();
    var gnLine = isGangnamPkg(state.pkg);
    var html = tabHeroHTML('booking') + pageHead(p.label, p.title, p.lede) +
      '<div class="wrap">' + bookingFlowHTML() + '</div>' +
      '<div class="wrap">' + districtStepHTML() + '</div>' +
      '<div class="wrap">' +
      '<div class="bk">' +
        '<div class="bk-main">' +
          '<section class="step-pkg">' +
            '<div class="tool-row"><p class="eyebrow">' + esc(u.stepPkgKicker) + '</p>' + curSwBlockHTML() + '</div>' +
            '<h2 class="sec-title">' + esc(u.pkgSelect) + '</h2>' +
            '<p class="bk-note">' + esc(u.pkgSelectNote) + '</p>' +
            '<p class="bk-note bk-perk">' + esc(u.directPerk) + '</p>' +
            pkgSelectHTML() +
          '</section>' +
          '<article class="pkg-card-detail" style="margin-top:20px">' +
            '<p class="label">' + esc(u.includesTitle) + '</p>' +
            '<p class="pkg-amount">' + pkgPriceHTML(pk.id) + '</p>' +
            '<p class="pkg-sub">' + esc(refSub(PRICE[pk.id], pk.usd)) + ' · ' + esc(gnLine ? u.pkgFlatUnit : u.perPerson) + ' · ' + esc(pk.hours) + '</p>' +
            (gnLine ? pwPayBoxHTML({ kind: 'pkg', id: 'pwBoxPkg', act: 'open-book', pkg: state.pkg }) : '') +
            '<p class="pkg-plede">' + esc(pk.lede) + '</p>' +
            (pk.retouched ? '<p class="pkg-retouched">' + esc(pk.retouched) + '</p>' : '') +
            '<ul class="pkg-inc">' + pk.includes.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
            ((pk.notes && pk.notes.length) ? '<ul class="pkg-inc is-notes">' + pk.notes.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
            (pk.photoNote ? '<p class="gn-dress-n pkg-photo-note">' + esc(pk.photoNote) + '</p>' : '') +
            '<div id="pkgStudioSlot">' + studioNoteHTML() + '</div>' +
            '<div class="pkg-leave" id="pkgLeave">' + leaveDetailHTML(pk) + '</div>' +
          '</article>' +
          '<section class="addons">' +
            '<p class="eyebrow">' + esc(u.stepAddonsKicker) + '</p>' +
            '<h2 class="sec-title">' + esc(u.addonsTitle) + '</h2>' +
            '<p class="note">' + esc(u.addonsNote) + '</p>' +
            '<p class="addon-for" id="addonFor">' + esc(fill(u.addonsFor, { d: districtLabel(draft.district) })) + '</p>' +
            '<div class="addon-list" id="addonList">' + pkgAddonsHTML() + '</div>' +
          '</section>' +
          '<section class="pay"><p class="label">' + esc(u.paymentTitle) + '</p><ul>' +
            L().pay.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') +
          '</ul></section>' +
          rsvHTML() +
        '</div>' +
        '<div class="bk-side">' + quotePanelHTML() + '</div>' +
      '</div>' +
      leaveHTML() +
    '</div>';
    $('#view-booking').innerHTML = html;
    var rsvD = document.getElementById('rsvDate');
    if (rsvD) { rsvD.min = earliestIso(); rsvD.max = latestIso(); }
    armTabHero($('#view-booking'));
    applyFaceFrames($('#view-booking'));
  }

  /* ---------- selection ---------- */
  function refreshAddonUI(){
    var box = document.getElementById('addonList');
    if (box) box.innerHTML = pkgAddonsHTML();
    var af = document.getElementById('addonFor');
    if (af) af.textContent = fill(ui('addonsFor') || '{d}', { d: districtLabel(draft.district) });
    var mbox = document.getElementById('reqAddons');
    if (mbox) mbox.innerHTML = sheetAddonsHTML();
    if (state.addonDetail) renderAddonDetail();
    if (state.reel) paintReelFoot();
    refreshVenueUI();
    applyFaceFrames(document.getElementById('view-booking'));
    applyFaceFrames(document.getElementById('sheet'));
    syncQuoteAll();
  }

  function saveAddons(){
    try { sessionStorage.setItem(K_ADD, JSON.stringify(state.addons)); } catch (e) {}
  }

  function syncDistrictUI(){
    var radios = document.querySelectorAll('input[name="district"]');
    for (var i = 0; i < radios.length; i++) { radios[i].checked = (radios[i].value === draft.district); }
    var btns = document.querySelectorAll('[data-act="pick-district"]');
    for (var j = 0; j < btns.length; j++) {
      var on = btns[j].getAttribute('data-district') === draft.district;
      btns[j].classList.toggle('is-on', on);
      btns[j].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var note = openSlotNoteText(draft.district);
    var fdo = document.getElementById('fDistOpen');
    if (fdo) {
      var fNote = isGangnamPkg(state.pkg) ? gnNoteFor(state.pkg) : note;
      fdo.textContent = fNote;
      fdo.hidden = !fNote;
    }
    var don = document.getElementById('distOpenNote');
    if (don) { don.textContent = note; don.hidden = !note; }
  }

  /* The single district picker on the Booking page: Myeongdong · Seongsu · Jongno · Gangnam (Cheongdam).
     Gangnam (Cheongdam) switches the package line to Pre-Wedding (V9 Hair & Makeup + Seoul Forest · Leejane) and back to the
     last Gangbuk package + district when another district is picked. */
  function setDistrict(value){
    if (value !== 'Seongsu' && value !== 'Myeongdong' && value !== 'Jongno' && value !== 'Gangnam') return;
    state.chosen = true;
    var changed = (value !== draft.district) || ((value === 'Gangnam') !== isGangnamPkg(state.pkg));
    if (value === 'Gangnam') {
      if (draft.district !== 'Gangnam') state.gangbukDist = draft.district;
      if (!isGangnamPkg(state.pkg)) state.gangbukPkg = state.pkg;
      var gnKeep = isGangnamPkg(state.pkg) ? state.pkg : 'prewedding';
      state.pkg = gnKeep;
      draft.guests = PKG_GUESTS[gnKeep] || '1';
    } else {
      if (isGangnamPkg(state.pkg)) {
        state.pkg = (state.gangbukPkg && !isGangnamPkg(state.gangbukPkg)) ? state.gangbukPkg : 'signature';
        draft.guests = '1';
      }
      state.gangbukDist = value;
    }
    draft.district = value;
    try { sessionStorage.setItem(K_DIST, draft.district); sessionStorage.setItem(K_PKG, state.pkg); } catch (e) {}
    state.addons = state.addons.filter(function(id){ return addonAllowed(addonById(id)); });
    saveAddons();
    if (state.sheet && !state.confirm) syncDraft();
    if (changed) {
      renderBooking();
      renderBar();
      syncQuoteAll();
      syncDistrictUI();
      refreshAddonUI();
      if (state.sheet && !state.confirm) renderSheet();
      snapPress(document.querySelector('.dist-tab.is-on'));
      return;
    }
    syncDistrictUI();
    refreshAddonUI();
    if (state.sheet && !state.confirm) renderSheet();
    snapPress(document.querySelector('.dist-tab.is-on'));
  }
  function bookGangnam(id){
    if (!GANGNAM_PKGS[id]) return;
    state.chosen = true;
    if (!isGangnamPkg(state.pkg)) state.gangbukPkg = state.pkg;
    if (draft.district !== 'Gangnam') state.gangbukDist = draft.district;
    state.pkg = id;
    draft.district = 'Gangnam';
    draft.guests = PKG_GUESTS[id] || '1';
    /* 2026-12-31 · unified add-ons: a Gangnam (Pre-Wedding) booking keeps every add-on the guest picked */
    try { sessionStorage.setItem(K_PKG, id); sessionStorage.setItem(K_DIST, 'Gangnam'); sessionStorage.setItem(K_ADD, JSON.stringify(state.addons)); } catch (e) {}
    go('booking');
    renderBar();
    syncQuoteAll();
    openSheet({ pkg: id, district: 'Gangnam' });
  }

  function toggleAddon(id){
    var a = addonById(id);
    if (!a || isIncluded(id)) return;
    var i = state.addons.indexOf(id);
    if (i === -1) {
      /* 2026-12-31 · unified add-ons: adding an add-on never switches the guest's district */
      state.addons.push(id);
    } else {
      state.addons.splice(i, 1);
    }
    saveAddons();
    refreshAddonUI();
    snapPress(document.querySelector('#addonList [data-act="addon"][data-id="' + id + '"]'));
    snapPress(document.querySelector('#reqAddons [data-act="sheet-addon"][data-id="' + id + '"]'));
    snapPress(document.querySelector('#addonDetail .ad-add[data-id="' + id + '"]'));
  }

  function pickPackage(id){
    if (!PRICE[id]) return;
    state.chosen = true;
    var wasGn = isGangnamPkg(state.pkg);
    var nowGn = isGangnamPkg(id);
    var lineChanged = wasGn !== nowGn;
    if (nowGn) {
      if (draft.district !== 'Gangnam') { state.gangbukDist = draft.district; draft.district = 'Gangnam'; try { sessionStorage.setItem(K_DIST, 'Gangnam'); } catch (e) {} }
      draft.guests = PKG_GUESTS[id] || draft.guests;
    } else {
      state.gangbukPkg = id;
      if (draft.district === 'Gangnam') { draft.district = state.gangbukDist || 'Jongno'; try { sessionStorage.setItem(K_DIST, draft.district); } catch (e) {} }
      if (lineChanged) draft.guests = '1';
    }
    state.pkg = id;
    state.addons = state.addons.filter(function(a){ return !isIncluded(a) && !!addonById(a) && addonAllowed(addonById(a)); });
    try { sessionStorage.setItem(K_PKG, id); sessionStorage.setItem(K_ADD, JSON.stringify(state.addons)); } catch (e) {}
    if (lineChanged || (wasGn && nowGn)) {
      renderBooking();
      renderBar();
      syncQuoteAll();
      syncDistrictUI();
      snapPress(document.querySelector('.pkg-opt.is-on'));
      return;
    }
    $$('.pkg-opt').forEach(function(btn){
      var on = btn.getAttribute('data-pkg') === id;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var pk = currentPkg();
    var amt = $('.pkg-card-detail .pkg-amount');
    if (amt) amt.innerHTML = pkgPriceHTML(pk.id);
    var sub = $('.pkg-card-detail .pkg-sub');
    if (sub) sub.textContent = refSub(PRICE[pk.id], pk.usd) + ' · ' + (nowGn ? ui('pkgFlatUnit') : ui('perPerson')) + ' · ' + pk.hours;
    var pl = $('.pkg-card-detail .pkg-plede');
    if (pl) pl.textContent = pk.lede;
    var prt = $('.pkg-card-detail .pkg-retouched');
    if (prt) prt.textContent = pk.retouched || '';
    var inc = $('.pkg-card-detail .pkg-inc:not(.pkg-leave-list):not(.is-notes)');
    if (inc) inc.innerHTML = pk.includes.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('');
    var nts = $('.pkg-card-detail .pkg-inc.is-notes');
    if (nts) nts.innerHTML = (pk.notes || []).map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('');
    var lvBox = document.getElementById('pkgLeave');
    if (lvBox) lvBox.innerHTML = leaveDetailHTML(pk);
    refreshAddonUI();
    syncCompareUI();
    snapPress(document.querySelector('.pkg-opt.is-on'));
  }

  /* keep the home comparison table's Select buttons in step with the chosen tier */
  function syncCompareUI(){
    var cmp = L().compare;
    if (!cmp) return;
    $$('.cmp-pick').forEach(function(btn){
      var on = btn.getAttribute('data-pkg') === state.pkg;
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var lab = btn.querySelector('.cmp-pick-k');
      if (lab) lab.textContent = on ? cmp.picked : cmp.pick;
    });
  }

  /* ---------- editorial polish: lookbook curtain, rise reveal, scroll hairline, image settle, price pop ---------- */
  var CURT_IN = 165, CURT_OUT = 215;
  var cur = { phase: '', view: null, t1: null, t2: null };
  var riseEls = [], riseTimer = null;
  var rvIO = null, rvBound = false;
  var revealIO = null;
  var progBar = null, progRaf = 0;
  var lastQuote = {};

  function prefersReduced(){
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  /* WhatsApp FAB shows only after the hero has scrolled away on the home view (and on the other views) */
  function syncFab(){
    var de = document.documentElement;
    if (!de) return;
    if (state.view !== 'home') { de.classList.add('fab-ready'); return; }
    var hero = document.getElementById('homeHero');
    var vh = window.innerHeight || 800;
    var past = hero ? (hero.getBoundingClientRect().bottom < vh * 0.72) : ((window.pageYOffset || document.documentElement.scrollTop || 0) > 300);
    de.classList.toggle('fab-ready', past);
  }

  function syncProg(){
    if (!progBar) progBar = document.getElementById('sprogBar');
    if (!progBar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || doc.scrollTop || 0;
    var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    progBar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }

  function onScrollFrame(){
    if (progRaf) return;
    progRaf = requestAnimationFrame(function(){ progRaf = 0; syncProg(); syncFab(); syncTimeline(); scanSettle(); scanReveal(); });
  }

  function fineHover(){ try { return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches); } catch (e) { return false; } }
  /* #dayPlan image accordion — fine-pointer hover and keyboard focus open a panel (click is in the delegated click handler) */
  document.addEventListener('mouseover', function(e){
    if (!fineHover()) return;
    var el = e.target;
    while (el && el !== document && !(el.classList && el.classList.contains('da-panel'))) el = el.parentNode;
    if (!el || el === document || !el.classList || !el.classList.contains('da-panel')) return;
    if (e.relatedTarget && el.contains(e.relatedTarget)) return;
    var host = el.parentNode;
    if (!host || !host.classList || !host.classList.contains('day-acc')) return;
    var panels = host.querySelectorAll('.da-panel');
    for (var k = 0; k < panels.length; k++) { if (panels[k] === el) { setDayAcc(k); break; } }
  });
  document.addEventListener('focusin', function(e){
    var el = e.target;
    if (!el || !el.classList || !el.classList.contains('da-panel')) return;
    var host = el.parentNode;
    if (!host || !host.classList || !host.classList.contains('day-acc')) return;
    var panels = host.querySelectorAll('.da-panel');
    for (var k = 0; k < panels.length; k++) { if (panels[k] === el) { setDayAcc(k); break; } }
  });

  /* day timeline: 1px rail fills down as the list scrolls through the viewport */
  function syncTimeline(){
    var fill = document.getElementById('tlFill');
    if (!fill) return;
    if (prefersReduced()) { fill.style.transform = 'scaleY(1)'; return; }
    var body = document.querySelector('#homeTimeline .tl-body');
    if (!body) return;
    var r = body.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    var denom = Math.max(1, r.height - vh * 0.35);
    var p = (vh * 0.72 - r.top) / denom;
    p = Math.max(0, Math.min(1, p));
    fill.style.transform = 'scaleY(' + p.toFixed(4) + ')';
  }

  /* scroll-reveal (fade + 18px rise, staggered via --rd). Only armed with JS + IO + motion allowed;
     anything already on screen is shown at once, and a scroll scan / print flush catches stragglers. */
  function revealIn(el){
    if (!el || el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    if (revealIO) { try { revealIO.unobserve(el); } catch (e) {} }
  }
  function armReveal(root){
    if (!root) return;
    var list = root.querySelectorAll('[data-reveal]');
    if (!list.length) return;
    if (prefersReduced() || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('js-reveal');
    if (revealIO === null) {
      revealIO = new IntersectionObserver(function(entries){
        for (var i = 0; i < entries.length; i++) { if (entries[i].isIntersecting) revealIn(entries[i].target); }
      }, { root: null, rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }
    var vh = window.innerHeight || 800;
    for (var j = 0; j < list.length; j++) {
      var el = list[j];
      if (el.getAttribute('data-rvup') === '1' || el.classList.contains('is-in')) continue;
      if (el.closest('[hidden]')) continue;
      el.setAttribute('data-rvup', '1');
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.92) { revealIn(el); continue; } /* already on screen: no hidden frame */
      revealIO.observe(el);
    }
  }
  function scanReveal(){
    if (!document.documentElement.classList.contains('js-reveal')) return;
    var list = document.querySelectorAll('[data-reveal]:not(.is-in)');
    if (!list.length) return;
    var vh = window.innerHeight || 800;
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (r.top < vh * 1.02) revealIn(list[i]);
    }
  }
  function revealAll(){
    var list = document.querySelectorAll('[data-reveal]:not(.is-in)');
    for (var i = 0; i < list.length; i++) revealIn(list[i]);
  }

  /* top-of-page content rise: only elements inside the opening viewport, never anything below the fold */
  var RISE_SEL = {
    home: ['#homeHero .split-copy > *', '#view-home > .wrap.home-walk > *', '#view-home > .split:not(.hero)', '#view-home > .opener'],
    locations: ['.page-head > *', '#view-locations > .wrap:not(.page-head) > *'],
    booking: ['.page-head > *', '#view-booking > .wrap:not(.page-head) > *', '#view-booking .bk-main > *', '#view-booking .qp > *'],
    partners: ['.page-head > *', '#view-partners > .wrap:not(.page-head) > .pch-bar', '#view-partners .pch:not([hidden]) > *'],
    gallery: ['.page-head > *', '#view-gallery > .wrap:not(.page-head) > .filters', '#view-gallery > .wrap:not(.page-head) > .grid > *'],
    reviews: ['#view-reviews .gv-intro > *', '#view-reviews .gv-bar', '#view-reviews .gv-list > *'],
    notice: ['.page-head > *', '#view-notice > .wrap:not(.page-head) > *']
  };
  function clearRise(){
    if (riseTimer) { clearTimeout(riseTimer); riseTimer = null; }
    for (var i = 0; i < riseEls.length; i++) {
      riseEls[i].classList.remove('rise');
      riseEls[i].style.animationDelay = '';
    }
    riseEls = [];
  }
  function playRise(){
    clearRise();
    if (prefersReduced()) return;
    var view = document.getElementById('view-' + state.view);
    var sels = RISE_SEL[state.view];
    if (!view || !sels) return;
    var vh = window.innerHeight || 800;
    var picked = [];
    for (var s = 0; s < sels.length && picked.length < 7; s++) {
      var nodes = view.querySelectorAll(sels[s]);
      for (var i = 0; i < nodes.length && picked.length < 7; i++) {
        var el = nodes[i];
        if (picked.indexOf(el) !== -1) continue;
        var r = el.getBoundingClientRect();
        if (r.height < 2 || r.top > vh * 0.94 || r.bottom < 70) continue;
        picked.push(el);
      }
    }
    for (var k = 0; k < picked.length; k++) {
      picked[k].style.animationDelay = (k * 55) + 'ms';
      picked[k].classList.add('rise');
      riseEls.push(picked[k]);
    }
    if (riseEls.length) riseTimer = setTimeout(clearRise, 340 + 55 * picked.length + 140);
  }

  /* scroll-reveal subtle image settle (below-fold photos only; safe fallbacks on scroll/print/transitionend) */
  function settleImg(img){
    if (!img || !img.classList.contains('rv')) return;
    if (rvIO) { try { rvIO.unobserve(img); } catch (e) {} }
    var onEnd = function(ev){ if (ev.target === img && ev.propertyName === 'transform') { clearTimeout(safeT); done(); } };
    var done = function(){ img.classList.remove('rv', 'rv-in'); img.removeEventListener('transitionend', onEnd); };
    var safeT = setTimeout(done, 800);
    img.addEventListener('transitionend', onEnd);
    img.classList.add('rv-in');
  }
  function scanSettle(){
    var list = document.querySelectorAll('img.rv');
    if (!list.length) return;
    var vh = window.innerHeight || 800;
    for (var i = 0; i < list.length; i++) {
      var r = list[i].getBoundingClientRect();
      if (r.top < vh * 1.02) settleImg(list[i]);
    }
  }
  function flushImages(){
    var list = document.querySelectorAll('img.rv');
    for (var i = 0; i < list.length; i++) {
      if (rvIO) { try { rvIO.unobserve(list[i]); } catch (e) {} }
      list[i].classList.remove('rv', 'rv-in');
    }
  }
  function armImages(root){
    if (!root || prefersReduced() || !('IntersectionObserver' in window)) return;
    if (rvIO === null) {
      rvIO = new IntersectionObserver(function(entries){
        for (var i = 0; i < entries.length; i++) { if (entries[i].isIntersecting) settleImg(entries[i].target); }
      }, { root: null, rootMargin: '0px 0px 6% 0px', threshold: 0.01 });
    }
    var vh = window.innerHeight || 800;
    var imgs = root.querySelectorAll('img');
    for (var j = 0; j < imgs.length; j++) {
      var img = imgs[j];
      if (img.getAttribute('data-rv') === '1' || img.classList.contains('rv')) continue;
      if (img.classList.contains('film-poster')) continue; /* home experience film poster stays steady (no settle zoom) */
      if (img.closest('[hidden]')) continue;
      var r = img.getBoundingClientRect();
      if (r.height < 2) continue;
      img.setAttribute('data-rv', '1');
      if (r.top < vh * 0.9) continue; /* already in view on arrival: no settle animation */
      img.classList.add('rv');
      rvIO.observe(img);
    }
  }

  /* ---------- hero loop video: play only while the hero is on screen; autoplay-blocked leaves the poster ---------- */
  var hvIO = null;
  function armHeroVideo(){
    if (hvIO) { try { hvIO.disconnect(); } catch (e) {} hvIO = null; }
    var v = document.querySelector('#homeHero .hero-vid-media');
    if (!v) return;
    if (prefersReduced()) { try { v.pause(); } catch (e) {} return; }
    var kick = function(){
      try { v.muted = true; } catch (e) {}
      if (v.paused) { try { var p = v.play(); if (p && p.catch) p.catch(function(){}); } catch (e) {} }
    };
    kick();
    v.addEventListener('canplay', kick, { once: true });
    if (!('IntersectionObserver' in window)) return;
    hvIO = new IntersectionObserver(function(entries){
      for (var i = 0; i < entries.length; i++) {
        var el = entries[i].target;
        if (entries[i].isIntersecting) kick();
        else if (!el.paused) { try { el.pause(); } catch (e) {} }
      }
    }, { root: null, threshold: 0.05 });
    hvIO.observe(v);
  }

  /* ---------- home experience film: poster first, clip only while the 16:9 frame is on screen ----------
     No <source> exists in the HTML, so nothing of the clip is requested on load. The first time the frame
     intersects the viewport armHomeFilm() adds the <source>, copies the same cached poster JPG onto the
     <video> (no flash), calls play() and keeps it looping while visible; scrolling it away pauses it.
     prefers-reduced-motion, Save-Data or 2G return before anything is attached — the still poster stays. */
  var filmIO = null;
  function pauseHomeFilm(){
    if (filmIO) { try { filmIO.disconnect(); } catch (e) {} filmIO = null; }
    var fv = document.querySelector('#homeFilm video.film-vid');
    if (fv && !fv.paused) { try { fv.pause(); } catch (e) {} }
  }
  function armHomeFilm(){
    if (filmIO) { try { filmIO.disconnect(); } catch (e) {} filmIO = null; }
    var v = document.querySelector('#homeFilm video.film-vid');
    if (!v) return;
    if (prefersReduced() || !('IntersectionObserver' in window)) return;
    var slow = false;
    try { var fc = navigator.connection || navigator.mozConnection || navigator.webkitConnection; slow = !!(fc && (fc.saveData || /(^|-)2g$/.test(String(fc.effectiveType || '')))); } catch (e) {}
    if (slow) return;
    var attached = false;
    var kick = function(){
      if (!attached) {
        var srcAttr = v.getAttribute('data-film-src');
        if (!srcAttr) return;
        var s = document.createElement('source');
        s.type = 'video/mp4';
        s.src = srcAttr;
        v.appendChild(s);
        var pp = v.getAttribute('data-film-poster');
        if (pp) v.setAttribute('poster', pp);
        attached = true;
        try { v.load(); } catch (e) {}
      }
      try { v.muted = true; } catch (e) {}
      if (v.paused) { try { var p = v.play(); if (p && p.catch) p.catch(function(){}); } catch (e) {} }
    };
    filmIO = new IntersectionObserver(function(entries){
      for (var i = 0; i < entries.length; i++) {
        var el = entries[i].target;
        if (entries[i].isIntersecting) kick();
        else if (!el.paused) { try { el.pause(); } catch (e) {} }
      }
    }, { root: null, rootMargin: '0px', threshold: 0.15 });
    filmIO.observe(v);
  }

  /* ---------- tab hero reels: poster first, clip only while the opened tab's plate is on screen ----------
     No chapter video sits on Home; each main nav tab (Package · Locations · Gallery · Reviews · Partners) carries
     one plate at its very top. armTabHero() runs only for the view that has just been rendered and is visible: an
     IntersectionObserver puts the poster on the <video> (same URL as the still <img>, already cached), calls play()
     while the plate is on screen and pauses it when the plate is scrolled away. pauseTabHeroes() runs on every view
     switch so leaving a tab pauses its clip. prefers-reduced-motion, Save-Data or 2G leave the still poster <img>
     untouched — the clip is never requested. */
  var tabHeroIO = null;
  function pauseTabHeroes(){
    if (tabHeroIO) { try { tabHeroIO.disconnect(); } catch (e) {} tabHeroIO = null; }
    var vids = $$('video.chp-vid');
    for (var i = 0; i < vids.length; i++) {
      if (!vids[i].paused) { try { vids[i].pause(); } catch (e) {} }
    }
  }
  function armTabHero(root){
    if (tabHeroIO) { try { tabHeroIO.disconnect(); } catch (e) {} tabHeroIO = null; }
    if (!root || root.hidden) return;
    var vids = $$('video.chp-vid', root);
    if (!vids.length) return;
    if (prefersReduced() || !('IntersectionObserver' in window)) return;
    var slow = false;
    try { var cc = navigator.connection || navigator.mozConnection || navigator.webkitConnection; slow = !!(cc && (cc.saveData || /(^|-)2g$/.test(String(cc.effectiveType || '')))); } catch (e) {}
    if (slow) return;
    var kick = function(v){
      if (!v.getAttribute('poster')) { var pp = v.getAttribute('data-chp-poster'); if (pp) v.setAttribute('poster', pp); }
      try { v.muted = true; } catch (e) {}
      if (v.paused) { try { var p = v.play(); if (p && p.catch) p.catch(function(){}); } catch (e) {} }
    };
    tabHeroIO = new IntersectionObserver(function(entries){
      for (var i = 0; i < entries.length; i++) {
        var el = entries[i].target;
        if (entries[i].isIntersecting) kick(el);
        else if (!el.paused) { try { el.pause(); } catch (e) {} }
      }
    }, { root: null, threshold: 0.01 });
    for (var m = 0; m < vids.length; m++) tabHeroIO.observe(vids[m]);
  }

  /* ---------- short films: play only while on screen (IntersectionObserver), solo sound toggle ---------- */
  var vidIO = null;
  function armVideos(root){
    if (!root) return;
    if (vidIO) { try { vidIO.disconnect(); } catch (e) {} vidIO = null; }
    var vids = $$('video.vid-el', root);
    if (!vids.length) return;
    var reduce = prefersReduced();
    for (var i = 0; i < vids.length; i++) {
      var vv = vids[i];
      vv.muted = true;
      vv.addEventListener('click', function(){
        if (this.paused) { try { var cp = this.play(); if (cp && cp.catch) cp.catch(function(){}); } catch (e) {} }
        else { try { this.pause(); } catch (e) {} }
      });
    }
    if (!('IntersectionObserver' in window)) {
      if (!reduce) for (var k = 0; k < vids.length; k++) { try { var pk = vids[k].play(); if (pk && pk.catch) pk.catch(function(){}); } catch (e) {} }
      return;
    }
    vidIO = new IntersectionObserver(function(entries){
      for (var j = 0; j < entries.length; j++) {
        var el = entries[j].target;
        if (entries[j].isIntersecting) {
          if (!reduce && el.paused) { try { var pp = el.play(); if (pp && pp.catch) pp.catch(function(){}); } catch (e) {} }
        } else if (!el.paused) { try { el.pause(); } catch (e) {} }
      }
    }, { root: null, rootMargin: '0px 0px -10% 0px', threshold: 0.35 });
    for (var m = 0; m < vids.length; m++) vidIO.observe(vids[m]);
  }
  function toggleVideoSound(btn){
    var view = document.getElementById('view-home');
    if (!view || !btn) return;
    var v = L().videos || {};
    var vids = $$('video.vid-el', view);
    var on = btn.getAttribute('aria-pressed') === 'true';
    for (var i = 0; i < vids.length; i++) {
      var vid = vids[i];
      var fig = vid.parentNode;
      var b = fig ? fig.querySelector('.vid-snd') : null;
      if (b === btn && !on) {
        vid.muted = false;
        try { vid.volume = 0.85; } catch (e) {}
        if (vid.paused) { try { var p1 = vid.play(); if (p1 && p1.catch) p1.catch(function(){}); } catch (e) {} }
        if (b) { b.setAttribute('aria-pressed', 'true'); b.setAttribute('aria-label', v.soundOff || 'Turn sound off'); b.setAttribute('title', v.soundOff || 'Turn sound off'); }
      } else {
        vid.muted = true;
        if (b) { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', v.soundOn || 'Turn sound on'); b.setAttribute('title', v.soundOn || 'Turn sound on'); }
      }
    }
  }

  /* tactile price pop + press snap */
  function numPop(el, key){
    if (!el) return;
    var txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    var prev = lastQuote[key];
    lastQuote[key] = txt;
    if (!prev || prev === txt || prefersReduced()) return;
    el.classList.remove('num-pop');
    void el.offsetWidth;
    el.classList.add('num-pop');
    if (el._popT) clearTimeout(el._popT);
    el._popT = setTimeout(function(){ el.classList.remove('num-pop'); }, 360);
  }
  function snapPress(el){
    if (!el || prefersReduced()) return;
    if (el.animate) {
      try { el.animate([{ transform: 'scale(.992)' }, { transform: 'scale(1)' }], { duration: 150, easing: 'cubic-bezier(.76,0,.24,1)' }); } catch (e) {}
    }
  }

  /* ---------- view switching ---------- */
  function showView(){
    var de = document.documentElement;
    if (de) de.classList.toggle('view-booking', state.view === 'booking');
    pauseTabHeroes(); /* leaving a tab pauses its hero clip; the render below arms the newly opened tab */
    pauseHomeFilm(); /* leaving Home pauses the 11s experience film; renderHome() arms it again */
    ['home', 'partners', 'notice', 'gallery', 'reviews', 'locations', 'booking'].forEach(function(v){
      var el = document.getElementById('view-' + v);
      if (el) el.hidden = (v !== state.view);
    });
    if (state.view === 'home') renderHome();
    else if (state.view === 'partners') renderPartners();
    else if (state.view === 'notice') renderNotice();
    else if (state.view === 'gallery') renderGallery();
    else if (state.view === 'reviews') renderReviews();
    else if (state.view === 'locations') renderLocations();
    else if (state.view === 'booking') renderBooking();
  }

  function swapView(view){
    state.view = view;
    gaPageView(view);
    renderNav();
    showView();
    if (state.jumpPolicy) {
      state.jumpPolicy = false;
      policyScroll();
    } else if (state.jumpVenue) {
      state.jumpVenue = false;
      venueScroll();
    } else if (state.jumpPkg) {
      state.jumpPkg = false;
      jumpPkgScroll();
    } else {
      window.scrollTo(0, 0);
    }
    renderBar();
    syncProg();
    syncFab();
    syncTimeline();
    playRise();
  }
  function curtainEl(){ return document.getElementById('curtain'); }
  function endCurtain(){
    if (cur.t1) { clearTimeout(cur.t1); cur.t1 = null; }
    if (cur.t2) { clearTimeout(cur.t2); cur.t2 = null; }
    cur.phase = '';
    var el = curtainEl();
    if (el) el.classList.remove('is-on', 'is-in', 'is-out', 'is-snap');
  }
  function go(view){
    var el = curtainEl();
    if (prefersReduced() || !el) { endCurtain(); swapView(view); return; }
    if (cur.phase === 'in') { cur.view = view; return; } /* swap to the latest tab at the cover frame */
    if (cur.phase === 'out') {
      /* tapped again mid-reveal: snap to cover, swap, sweep out again */
      if (cur.t2) { clearTimeout(cur.t2); cur.t2 = null; }
      cur.view = view;
      el.classList.add('is-snap');
      el.classList.remove('is-out');
      el.classList.add('is-in');
      void el.offsetHeight;
      el.classList.remove('is-snap');
      swapView(view);
      el.classList.remove('is-in');
      el.classList.add('is-out');
      cur.phase = 'out';
      cur.t2 = setTimeout(endCurtain, CURT_OUT);
      return;
    }
    cur.view = view;
    if (view === state.view) { swapView(view); return; } /* same tab: no sweep */
    el.classList.remove('is-in', 'is-out');
    el.classList.add('is-on');
    void el.offsetHeight;
    el.classList.add('is-in');
    cur.phase = 'in';
    cur.t1 = setTimeout(function(){
      cur.t1 = null;
      swapView(cur.view);
      el.classList.remove('is-in');
      el.classList.add('is-out');
      cur.phase = 'out';
      cur.t2 = setTimeout(endCurtain, CURT_OUT);
    }, CURT_IN);
  }

  /* ---------- notices / gallery ---------- */
  /* FAQ works as a single-open accordion: opening one answer closes the others. */
  function closeFaqOthers(id){
    var items = document.querySelectorAll('#homeFaq .faq-item');
    for (var i = 0; i < items.length; i++) {
      var b = items[i].querySelector('.faq-q');
      if (!b) continue;
      var bid = b.getAttribute('data-id');
      if (bid === id || !state.open[bid]) continue;
      state.open[bid] = false;
      items[i].classList.remove('is-open');
      b.setAttribute('aria-expanded', 'false');
      var ab = items[i].querySelector('.faq-a');
      if (ab) ab.setAttribute('aria-hidden', 'true');
    }
  }
  function toggleAcc(id){
    state.open[id] = !state.open[id];
    var btn = document.querySelector('[data-act="acc"][data-id="' + id + '"]');
    if (!btn) return;
    var article = btn.parentNode;
    var body = article.querySelector('.ntc-body, .faq-a');
    var open = !!state.open[id];
    if (body) {
      if (body.classList.contains('faq-a')) {
        body.setAttribute('aria-hidden', open ? 'false' : 'true'); /* CSS grid rows animate the height */
        if (open) closeFaqOthers(id);
      } else body.hidden = !open;
    }
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    article.classList.toggle('is-open', open);
  }

  function lbList(){
    if (state.lbSingle) return [state.lbSingle];
    return state.lbPartner ? partnerPhotos() : filteredGallery();
  }

  function showLbStage(){
    var lbEl = $('#lb');
    lbEl.hidden = false;
    lbEl.classList.remove('lb-in');
    void lbEl.offsetWidth; /* replay the entrance animation on every open */
    lbEl.classList.add('lb-in');
    document.documentElement.classList.add('lb-open');
  }
  function openLb(i){
    state.lbPartner = false;
    state.lbSingle = null;
    state.lb = i;
    paintLb();
    showLbStage();
  }
  function openPartnerLb(i){
    state.lbPartner = true;
    state.lbSingle = null;
    state.lb = i;
    paintLb();
    showLbStage();
  }
  function openVenueLb(el){
    var img = el && el.getAttribute('data-img');
    if (!img) return;
    var name = el.getAttribute('data-name') || '';
    state.lbPartner = false;
    state.lbSingle = { img: img, t: altFor(img, name), cap: name };
    state.lb = 0;
    paintLb();
    showLbStage();
  }
  function openAddonLb(id){
    var a = addonById(id);
    if (!a || !a.img) return;
    state.lbPartner = false;
    state.lbSingle = { img: a.img, t: a.alt || a.t, cap: a.t };
    state.lb = 0;
    paintLb();
    showLbStage();
  }
  function paintLb(){
    var list = lbList();
    if (!list.length) return;
    if (state.lb < 0) state.lb = list.length - 1;
    if (state.lb >= list.length) state.lb = 0;
    var item = list[state.lb];
    var img = $('#lbImg');
    img.src = imgSrc(item.img);
    img.alt = item.t;
    $('#lbCap').textContent = item.cap;
    var single = list.length === 1;
    $('#lbPrev').hidden = single;
    $('#lbNext').hidden = single;
    $('#lbCount').textContent = single ? '' : (state.lb + 1) + ' / ' + list.length;
  }
  function closeLb(){
    state.lb = -1;
    state.lbPartner = false;
    state.lbSingle = null;
    var lbEl = $('#lb');
    lbEl.hidden = true;
    lbEl.classList.remove('lb-in');
    document.documentElement.classList.remove('lb-open');
  }
  function stepLb(d){
    var list = lbList();
    if (!list.length) return;
    state.lb = (state.lb + d + list.length) % list.length;
    paintLb();
  }

  /* ---------- Studio Lookbook albums (2026-12-31) — pure-white full-screen swipeable photo book.
     Album DOM and album <img> tags are built ONLY when a guest taps a studio card / Lookbook button;
     the first slide + its neighbours load first, the rest load as you swipe. ---------- */
  var ALBUM_IDS = ['can-beauty','branme','bunchilcat','chung-studio','parkjun-seongsu-perfume','eyesu-studio','stickaround','sam-studio','daseebom','leejane','la-bonheur-nana','lroom-seongsu','v9-hairmakeup','leesle','manolab','skinspa','skinlounge','eorayeon'];
  var ALBUM_ADDON_IDS = ['leesle','manolab','skinspa','skinlounge','eorayeon'];
  var ALBUM_DISTRICT = { 'can-beauty':'Myeongdong','branme':'Jongno','chung-studio':'Myeongdong','parkjun-seongsu-perfume':'Seongsu','eyesu-studio':'Seongsu','stickaround':'Seongsu','sam-studio':'Jongno','daseebom':'Jongno','leejane':'Gangnam','la-bonheur-nana':'Gangnam','lroom-seongsu':'Seongsu','bunchilcat':'Seongsu','v9-hairmakeup':'Gangnam','leesle':'Jongno','manolab':'Jongno','skinspa':'Myeongdong','skinlounge':'Seongsu','eorayeon':'Jongno' };
  /* curated clean extras from the permission-checked manifest (2026-12-31) — c = [en, zh, zhtw, ja, ko] */
  var ALBUM_EXTRA = {"stickaround":[{"i":"stickaround-x1.jpg","c":["A white knit dress and fur hat, seated against a grey backdrop.","白色针织裙与毛绒帽，灰色背景前坐姿肖像。","白色針織裙與毛絨帽，灰色背景前坐姿肖像。","白いニットドレスとファー帽、グレーの背景に座るポートレート。","화이트 니트 드레스와 퍼 햇, 그레이 배경의 좌식 화보."]},{"i":"stickaround-x2.jpg","c":["An orange-striped knit, lying on the red floor with a small camera.","橙条纹毛衣，躺在红色地面上手拿小相机。","橘條紋毛衣，躺在紅色地面上手拿小相機。","オレンジのボーダーニットで、赤い床に寝そべり小さなカメラを手に。","오렌지 스트라이프 니트, 레드 바닥에 누워 작은 카메라를 들고."]},{"i":"stickaround-x3.jpg","c":["An orange knit sweater and a small camera against a yellow wall.","橙色针织衫，手拿小相机，黄色背景。","橘色針織衫，手拿小相機，黃色背景。","オレンジのニットに小さなカメラ、黄色い壁を背景に。","오렌지 니트에 작은 카메라, 노란 벽을 배경으로."]},{"i":"stickaround-x4.jpg","c":["Close-up with pearl strands held beside the face.","珍珠串饰贴近面颊的特写。","珍珠串飾貼近臉頰的特寫。","パールを顔の横に添えたクローズアップ。","진주 스트링을 얼굴 곁에 든 클로즈업."]},{"i":"stickaround-x5.jpg","c":["A sky-blue knit sweater, seated with a hand to the chin.","天蓝色针织衫，手托下巴坐姿。","天藍色針織衫，手托下巴坐姿。","スカイブルーのニットで、頬づえの座りポーズ。","스카이블루 니트, 턱을 괸 채 앉은 포즈."]},{"i":"stickaround-x6.jpg","c":["A deep navy ribbed knit, chin resting on a hand.","深海军蓝罗纹针织，手托下巴。","深海軍藍羅紋針織，手托下巴。","濃紺のリブニットで、手に顎をのせて。","짙은 네이비 골지 니트, 손에 턱을 대고."]},{"i":"stickaround-x7.jpg","c":["Silver hair, a black flower choker and green tones.","银发配黑色花朵颈饰，绿色光影。","銀髮配黑色花朵頸飾，綠色光影。","シルバーヘアに黒いフラワーチョーカー、グリーンの色調。","실버 헤어에 블랙 플라워 초커, 그린 톤."]},{"i":"stickaround-x8.jpg","c":["White hair with red eye makeup, a dark outfit.","白发配红色眼妆，深色造型。","白髮配紅色眼妝，深色造型。","白いヘアに赤いアイメイク、黒い衣装。","화이트 헤어에 레드 아이 메이크업, 블랙 의상."]},{"i":"stickaround-x9.jpg","c":["A black dress and hat against a red circle backdrop.","黑色裙装与礼帽，红色圆形背景。","黑色裙裝與禮帽，紅色圓形背景。","黒いドレスとハット、赤い円のバックドロップ。","블랙 드레스와 모자, 레드 원형 배경."]},{"i":"stickaround-x10.jpg","c":["A black beret and satin top against a red backdrop.","黑色贝雷帽与缎面上衣，红色背景。","黑色貝雷帽與緞面上衣，紅色背景。","黒いベレー帽とサテンのトップス、赤い背景。","블랙 베레모와 새틴 상의, 레드 배경."]},{"i":"stickaround-x11.jpg","c":["A black leather jacket and white fur hat, seated.","黑色皮夹克与白色毛绒帽，坐姿。","黑色皮夾克與白色毛絨帽，坐姿。","黒いレザージャケットと白いファー帽で座る。","블랙 레더 재킷과 화이트 퍼 햇, 좌식."]},{"i":"stickaround/stickaround-old-1.jpg","c":["A soft grey knit against a warm grey backdrop — a frame from the STICKAROUND profile portfolio.","柔和的灰色针织衫，配暖灰背景——STICKAROUND 肖像作品集中的一帧。","柔和的灰色針織衫，配暖灰背景——STICKAROUND 肖像作品集中的一幀。","やわらかなグ⁠レ⁠ーのニ⁠ッ⁠トを、温かみのあるグ⁠レ⁠ーの背景で。STICKAROUND のポ⁠ー⁠ト⁠フ⁠ォ⁠リ⁠オから一枚。","따뜻한 회색 배경에 부드러운 회색 니트 — STICKAROUND 프로필 포트폴리오의 한 컷."]},{"i":"stickaround/stickaround-old-2.jpg","c":["Cobalt knit against a pale blue-white backdrop, hair swept over one shoulder.","钴蓝针织衫配浅蓝白背景，头发拨到一侧肩前。","鈷藍針織衫配淺藍白背景，頭髮撥到一側肩前。","コ⁠バ⁠ル⁠ト⁠ブ⁠ル⁠ーのニ⁠ッ⁠トに淡いブ⁠ル⁠ー⁠ホ⁠ワ⁠イ⁠トの背景、髪を片方の肩へ流して。","연한 블루 화이트 배경에 코발트 니트, 한쪽 어깨로 넘긴 머리."]},{"i":"stickaround/stickaround-old-3.jpg","c":["A straw hat and freckles in bright window light — a lighter, sunnier concept.","草帽、雀斑和明亮的窗边光——更轻快的一个概念。","草帽、雀斑和明亮的窗邊光——更輕快的一個概念。","麦わら帽子にそばかす、窓からの明るい光——軽やかなコ⁠ン⁠セ⁠プ⁠ト。","밝은 창가 빛 아래 밀짚모자와 주근깨 — 더 가볍고 햇살 같은 컨셉."]}],"daseebom":[{"i":"daseebom-x1.jpg","c":["A black knit top and short bob, close-up against white.","黑色针织上衣、短波波头，白色背景特写。","黑色針織上衣、短鮑伯頭，白色背景特寫。","黒いニットとショートボブ、白背景のクローズアップ。","블랙 니트와 짧은 단발, 화이트 배경 클로즈업."]},{"i":"daseebom-x2.jpg","c":["A pink knit top, seated against a grey backdrop.","粉色针织衫，灰色背景坐姿。","粉色針織衫，灰色背景坐姿。","ピンクのニットで、グレー背景に座る。","핑크 니트, 그레이 배경의 좌식 컷."]},{"i":"daseebom-x3.jpg","c":["A black blazer and a bright smile.","黑色西装外套与灿烂笑容。","黑色西裝外套與燦爛笑容。","黒いブレザーと弾ける笑顔。","블랙 블레이저와 환한 미소."]},{"i":"daseebom-x4.jpg","c":["A white shirt, close-up portrait.","白色衬衫特写肖像。","白色襯衫特寫肖像。","白いシャツのクローズアップポートレート。","화이트 셔츠 클로즈업 화보."]},{"i":"daseebom-x5.jpg","c":["A black turtleneck and midi skirt, in mid-dance.","黑色高领与迷迪裙，起舞瞬间。","黑色高領與迷地裙，起舞瞬間。","黒いタートルネックとミディスカートで踊る一瞬。","블랙 터틀넥과 미디 스커트, 춤추는 순간."]}],"leesle":[{"i":"leesle-x1.jpg","c":["Walls of thread tassels and drawers of beads at the Insadong atelier.","仁寺洞工坊里挂满线穗的墙面与珠饰抽屉。","仁寺洞工坊裡掛滿線穗的牆面與珠飾抽屜。","仁寺洞の工房、糸房が並ぶ壁とビーズの引き出し。","인사동 공방의 실 타래 벽면과 구슬 서랍."]},{"i":"leesle-x2.jpg","c":["Drawers of beads and charms, up close.","珠饰与挂饰抽屉特写。","珠飾與掛飾抽屜特寫。","ビーズと飾りパーツの引き出しをアップで。","구슬과 장식 재료 서랍 클로즈업."]},{"i":"leesle-x3.jpg","c":["Finished norigae samples on a wooden hanger.","木架上陈列的成品诺里开（佩饰）样品。","木架上陳列的成品諾里開（佩飾）樣品。","木のハンガーに並ぶ完成したノリゲの見本。","원목 행거에 걸린 완성 노리개 샘플."]}],"manolab":[{"i":"manolab-x1.jpg","c":["A group leather class around the atelier table.","工坊长桌旁的团体皮革课。","工坊長桌旁的團體皮革課。","アトリエのテーブルを囲むグループレッスン。","공방 테이블을 둘러싼 단체 가죽 클래스."]},{"i":"manolab-x2.jpg","c":["A student working a leather piece at the bench.","学员在工作台前打磨皮件。","學員在工作檯前打磨皮件。","作業台で革を仕上げる受講生。","작업대에서 가죽을 다듬는 수강생."]},{"i":"manolab-x3.jpg","c":["Two card wallets in olive and brown on white.","白色背景上的橄榄色与棕色两张卡包。","白色背景上的橄欖色與棕色兩張卡包。","白い背景に並ぶオリーブとブラウンのカードウォレット2点。","화이트 배경 위 올리브·브라운 카드지갑 2종."]},{"i":"manolab-x4.jpg","c":["Two leather AirPods cases.","两只皮革 AirPods 保护套。","兩只皮革 AirPods 保護套。","レザーのAirPodsケース2点。","가죽 에어팟 케이스 2종."]},{"i":"manolab-x5.jpg","c":["Four hexagonal leather coasters.","四片六边形皮革杯垫。","四片六邊形皮革杯墊。","六角形のレザーコースター4点。","육각형 가죽 코스터 4종."]},{"i":"manolab-x6.jpg","c":["Two checkerboard leather coasters.","两片棋盘格皮革杯垫。","兩片棋盤格皮革杯墊。","チェッカーのレザーコースター2点。","체커 가죽 코스터 2종."]}],"skinspa":[{"i":"skinspa-x1.jpg","c":["The director showing a guest the analyzer screen.","院长向客人展示皮肤分析仪屏幕。","院長向客人展示皮膚分析儀螢幕。","院長がゲストに肌分析器の画面を見せる。","원장이 고객에게 피부 분석기 화면을 설명."]},{"i":"skinspa-x2.jpg","c":["A cream cleansing and massage facial.","奶油洁面与按摩护理。","乳霜潔面與按摩護理。","クリームクレンジングとマッサージのフェイシャル。","크림 클렌징과 마사지 페이셜."]},{"i":"skinspa-x3.jpg","c":["A facial for two, side by side.","两人并排同做面部护理。","兩人並排同做臉部護理。","並んで受ける2人のフェイシャル。","나란히 받는 2인 페이셜."]},{"i":"skinspa-x4.jpg","c":["The consultation room interior.","咨询室内景。","諮詢室內景。","カウンセリングルームの内装。","상담실 내부."]},{"i":"skinspa-x5.jpg","c":["The entrance and a plant beside the door.","入口与门旁的绿植。","入口與門旁的植栽。","入口とドア脇の観葉植物。","입구와 문가의 화분."]},{"i":"skinspa-x6.jpg","c":["The lounge sofa corner.","休息区沙发一角。","休息區沙發一角。","ラウンジのソファコーナー。","라운지 소파 코너."]},{"i":"skinspa-x7.jpg","c":["A single treatment room with one bed.","单人护理室，一张护理床。","單人護理室，一張護理床。","ベッド1台の個室トリートメントルーム。","베드 1대의 단독 시술실."]},{"i":"skinspa-x8.jpg","c":["The two-bed treatment room with blue ceiling light.","带蓝色顶灯的双床护理室。","帶藍色頂燈的雙床護理室。","青い天井灯の2ベッドルーム。","푸른 천장 조명의 2베드 시술실."]},{"i":"skinspa-x9.jpg","c":["The vanity mirror and sofa corner.","梳妆镜与沙发一角。","梳妝鏡與沙發一角。","ドレッサー鏡とソファのコーナー。","화장대 거울과 소파 코너."]}],"skinlounge":[{"i":"skinlounge-x1.jpg","c":["The white showroom table at Rxpert Skin Lounge.","Rxpert Skin Lounge 的白色展示台。","Rxpert Skin Lounge 的白色展示台。","Rxpert Skin Lounge の白いショールームテーブル。","알엑스퍼트 스킨라운지의 화이트 쇼룸 테이블."]},{"i":"skinlounge-x2.jpg","c":["The corridor and lattice window.","走廊与格栅窗。","走廊與格柵窗。","廊下と格子窓。","복도와 격자 창."]},{"i":"skinlounge-x3.jpg","c":["The showroom testing table.","展示测试台。","展示測試台。","ショールームのテスティングテーブル。","쇼룸 테스트 테이블."]},{"i":"skinlounge-x4.jpg","c":["The Formula Journey wall and consultation desk.","Formula Journey 墙面与咨询台。","Formula Journey 牆面與諮詢台。","Formula Journey の壁とカウンセリングデスク。","포뮬러 저니 벽면과 상담 데스크."]},{"i":"skinlounge-x5.jpg","c":["The Rxpert Skin Lounge building in Seongsu.","圣水的 Rxpert Skin Lounge 建筑外观。","聖水的 Rxpert Skin Lounge 建築外觀。","聖水の Rxpert Skin Lounge の建物外観。","성수 알엑스퍼트 스킨라운지 건물 외관."]},{"i":"skinlounge-x6.jpg","c":["The window-side lab table.","靠窗的实验台。","靠窗的實驗台。","窓際のラボテーブル。","창가 랩 테이블."]},{"i":"skinlounge-x7.jpg","c":["The sign wall: where your skin formula begins.","写有 “Where your skin formula begins” 的墙面。","寫有 “Where your skin formula begins” 的牆面。","「Where your skin formula begins」のサインウォール。","“Where your skin formula begins” 사인 월."]},{"i":"skinlounge-x8.jpg","c":["The Formula Journey wall on the studio floor.","店内的 Formula Journey 墙。","店內的 Formula Journey 牆。","フロアの Formula Journey ウォール。","매장 안 포뮬러 저니 월."]}],"eorayeon":[{"i":"eorayeon-x1.jpg","c":["Finished seals with flowers and name cards.","与鲜花、名片摆在一起的成品印章。","與鮮花、名片擺在一起的成品印章。","花と名刺とともに並ぶ完成した印鑑。","꽃과 명함과 함께 놓인 완성 도장."]},{"i":"eorayeon-x2.jpg","c":["Finished seals in red and pink silk pouches.","装在红色与粉色丝绸袋里的成品印章。","裝在紅色與粉色絲綢袋裡的成品印章。","赤とピンクの巾着に入った完成した印鑑。","붉은색·분홍 실크 주머니에 담긴 완성 도장."]},{"i":"eorayeon-x3.jpg","c":["Finished seals in purple and red pouches, with two figurines.","紫色与红色袋中的成品印章，配两只小摆件。","紫色與紅色袋中的成品印章，配兩隻小擺件。","紫と赤の巾着に入った完成した印鑑と、小さな置物2つ。","보라·빨강 주머니의 완성 도장과 작은 피규어 2점."]}],"eyesu-studio":[{"i":"eyesu-x1.jpg","c":["A white fur hat concept portrait at EYES'U Studio.","EYES'U Studio 白色毛绒帽概念写真。","EYES'U Studio 白色毛絨帽概念寫真。","EYES'U Studio の白いファー帽コンセプトポートレート。","EYES'U 스튜디오 화이트 퍼 햇 콘셉트 화보."]},{"i":"eyesu-x2.jpg","c":["A stage-concept portrait.","舞台概念写真。","舞台概念寫真。","ステージコンセプトのポートレート。","무대 콘셉트 화보."]},{"i":"eyesu-x3.jpg","c":["The makeup table of products in the makeup room.","化妆间里的彩妆产品台。","化妝間裡的彩妝產品台。","メイクルームのコスメが並ぶテーブル。","메이크업룸의 화장품 테이블."]},{"i":"eyesu-x4.jpg","c":["A white fur hat look, close-up.","白色毛绒帽造型特写。","白色毛絨帽造型特寫。","白いファー帽のルックをアップで。","화이트 퍼 햇 룩 클로즈업."]},{"i":"eyesu-x5.jpg","c":["A blonde-wave look with soft pink makeup.","金色卷发与柔粉妆容造型。","金色捲髮與柔粉妝容造型。","ブロンドウェーブとやわらかなピンクメイクのルック。","블론드 웨이브와 소프트 핑크 메이크업 룩."]},{"i":"eyesu-x6.jpg","c":["A groomed, editorial look for him.","男士精致妆发造型。","男士精緻妝髮造型。","メンズのヘアメイクルック。","남성 그루밍 화보 룩."]}],"leejane":[{"i":"leejane-x1.jpg","c":["Veil and earring, close-up.","头纱与耳环特写。","頭紗與耳環特寫。","ベールとイヤリングのクローズアップ。","베일과 귀걸이 클로즈업."]},{"i":"leejane-x2.jpg","c":["The couple in the flower garden.","花丛中的新人。","花叢中的新人。","花畑に立つカップル。","꽃밭에 선 커플."]},{"i":"leejane-x3.jpg","c":["The bride with pink tulips.","手捧粉色郁金香的新娘。","手捧粉色鬱金香的新娘。","ピンクのチューリップを抱えた花嫁。","분홍 튤립을 든 신부."]},{"i":"leejane-x4.jpg","c":["The bride by the pond pavilion.","池塘亭阁前的新娘。","池塘亭閣前的新娘。","池の東屋の前の花嫁。","연못 정자 앞의 신부."]},{"i":"leejane-x5.jpg","c":["The couple walking in the park.","在林间小路上并肩的新人。","在林間小路上並肩的新人。","公園の小道を歩くカップル。","공원 산책로를 걷는 커플."]},{"i":"leejane-x6.jpg","c":["The groom adjusting his tie.","整理领带的新郎。","整理領帶的新郎。","ネクタイを直す新郎。","넥타이를 매만지는 신랑."]},{"i":"leejane-x7.jpg","c":["The groom kissing the bride's forehead.","新郎轻吻新娘额头。","新郎輕吻新娘額頭。","花嫁の額にキスをする新郎。","신부 이마에 입 맞추는 신랑."]},{"i":"leejane-x8.jpg","c":["Walking past the garden pavilion.","走过庭园亭阁。","走過庭園亭閣。","庭園の東屋の前を通る2人。","정원 정자 앞을 지나는 두 사람."]},{"i":"leejane-x9.jpg","c":["The couple on the garden steps.","庭园台阶上的新人。","庭園階梯上的新人。","庭園の階段に立つカップル。","정원 계단에 선 커플."]},{"i":"leejane-x10.jpg","c":["The groom lifting the bride.","新郎抱起新娘。","新郎抱起新娘。","花嫁を抱き上げる新郎。","신부를 안아 든 신랑."]},{"i":"leejane-x11.jpg","c":["A kiss in the sunset light.","夕阳逆光中的一吻。","夕陽逆光中的一吻。","夕日の逆光にキス。","노을 역광 속 입맞춤."]},{"i":"leejane-x12.jpg","c":["The couple in the tall grass.","高草丛中的新人。","高草叢中的新人。","草むらに佇むカップル。","풀숲에 선 커플."]}]};
  var ALBUM_V9_CAP = {"5":["A finished blonde-wave look at V9 Hair & Makeup, Cheongdam.","清潭 V9 Hair & Makeup 完成的金色卷发造型。","清潭 V9 Hair & Makeup 完成的金色捲髮造型。","清潭 V9 Hair & Makeup で仕上げたブロンドウェーブのルック。","청담 V9 Hair & Makeup에서 완성한 블론드 웨이브 룩."],"6":["A finished dark-hair look at V9 Hair & Makeup, Cheongdam.","清潭 V9 Hair & Makeup 完成的深发色造型。","清潭 V9 Hair & Makeup 完成的深髮色造型。","清潭 V9 Hair & Makeup で仕上げたダークヘアのルック。","청담 V9 Hair & Makeup에서 완성한 다크 헤어 룩."]};
  /* live partner photos that sit in the gallery only (SAM STUDIO 05–08) — pulled into the studio album with their gallery captions */
  var ALBUM_MORE = { 'sam-studio': ['sam-studio-portrait-5.jpg', 'sam-studio-portrait-6.jpg', 'sam-studio-portrait-7.jpg', 'sam-studio-portrait-8.jpg'] };
  function albumGalleryItem(img){
    var g = L().gallery || [];
    for (var i = 0; i < g.length; i++) { if (g[i] && g[i].img === img) return { img: img, t: g[i].t || '', cap: g[i].cap || g[i].t || '' }; }
    return null;
  }
  function albumPartner(id){
    var l = partnerList();
    for (var i = 0; i < l.length; i++) { if (l[i] && l[i].id === id) return l[i]; }
    return null;
  }
  function albumLangIdx(){ var i = LANGS.indexOf(state.lang); return i < 0 ? 0 : i; }
  function albumExtraCap(e){ return e.c[albumLangIdx()]; }
  function albumTitle(id){
    if (id === 'v9-hairmakeup') return 'V9 Hair & Makeup';
    var p = albumPartner(id); if (p) return p.name;
    var sp = addonDetailById(id); if (sp) return sp.title;
    return '';
  }
  function albumMeta(id){
    var lines = [];
    if (id === 'v9-hairmakeup') {
      var v = (L().upcoming && L().upcoming.venue) || {};
      if (v.address) lines.push(v.address);
      if (v.hours) lines.push(v.hours);
      return lines;
    }
    var p = albumPartner(id);
    if (p) {
      var fs = p.facts || [];
      if (fs[1] && fs[1].v) lines.push(fs[1].v);
      for (var i = 0; i < fs.length; i++) {
        if (/^(Hours|营业时间|營業時間|営業時間|운영 시간)$/.test(fs[i].k || '')) lines.push(fs[i].v);
      }
      return lines;
    }
    var a = addonById(id) || {};
    if (a.w) lines.push(a.w);
    if (a.x) lines.push(a.x);
    return lines;
  }
  function albumCollab(id){ var p = albumPartner(id); return (p && p.collab) ? p.collab : []; }
  function albumCredit(id){
    var s = fill(ui('albumCredit'), { s: albumTitle(id) });
    if (id === 'eyesu-studio') s += ' · @eyesu.official';
    if (id === 'stickaround') s += ' · 스틱어라운드';
    if (id === 'bunchilcat') s += ' · Photos: @bunchilcat';
    return s;
  }
  function albumPhotos(id){
    var out = [];
    var p = albumPartner(id);
    if (p) {
      var arr = [p.hero].concat(p.grid || [], p.work || []);
      for (var i = 0; i < arr.length; i++) {
        if (arr[i] && arr[i].img) out.push({ img: arr[i].img, t: arr[i].t || '', cap: arr[i].cap || arr[i].t || '' });
      }
      var more = ALBUM_MORE[id] || [];
      for (var gm = 0; gm < more.length; gm++) { var gi = albumGalleryItem(more[gm]); if (gi) out.push(gi); }
    } else if (id === 'v9-hairmakeup') {
      var up = L().upcoming || {};
      var shots = (up.salon && up.salon.shots) || [];
      for (var k = 0; k < 4; k++) out.push({ img: 'assets/albums/v9-' + (k + 1) + '.jpg', t: shots[k] || '', cap: shots[k] || '' });
      for (var m = 5; m <= 6; m++) {
        var vc = ALBUM_V9_CAP[String(m)] || [];
        var vt = vc[albumLangIdx()] || vc[0] || '';
        out.push({ img: 'assets/albums/v9-' + m + '.jpg', t: vt, cap: vt });
      }
      var perk = up.perk || {};
      out.push({ img: 'assets/albums/v9-7.jpg', t: perk.imgAlt || perk.caption || '', cap: perk.imgAlt || perk.caption || '' });
    } else {
      var sp = addonDetailById(id);
      if (sp) {
        var media = sp.media || [], alts = sp.alts || [];
        for (var j = 0; j < media.length; j++) out.push({ img: media[j], t: alts[j] || '', cap: alts[j] || '' });
        if (id === 'skinspa') {
          out.push({ img: 'skinspa-reception-wide.jpg', t: alts[1] || '', cap: alts[1] || '' });
          for (var a1 = 1; a1 <= 3; a1++) out.push({ img: 'assets/albums/skinspa-s' + a1 + '.jpg', t: alts[a1 + 1] || '', cap: alts[a1 + 1] || '' });
        } else if (id === 'skinlounge') {
          for (var a2 = 1; a2 <= 7; a2++) out.push({ img: 'assets/albums/skinlounge-s' + a2 + '.jpg', t: alts[a2] || '', cap: alts[a2] || '' });
        } else if (id === 'eorayeon') {
          out.push({ img: 'assets/albums/eorayeon-s1.jpg', t: alts[3] || '', cap: alts[3] || '' });
          out.push({ img: 'assets/albums/eorayeon-s2.jpg', t: alts[4] || '', cap: alts[4] || '' });
        }
      }
    }
    var ex = ALBUM_EXTRA[id] || [];
    for (var e = 0; e < ex.length; e++) { var c = albumExtraCap(ex[e]); out.push({ img: 'assets/albums/' + ex[e].i, t: c, cap: c }); }
    return out;
  }
  function albumCount(id){ return albumPhotos(id).length; }

  var alb = { id: null, idx: 0, photos: [], root: null, track: null, raf: 0, lastFocus: null };
  function albumPad(n){ return (n < 10 ? '0' : '') + n; }
  function albumCtaLabel(id){ return ui(ALBUM_ADDON_IDS.indexOf(id) !== -1 ? 'albumAdd' : 'albumBook'); }
  function albumOpen(id, startIdx){
    var photos = albumPhotos(id);
    if (!photos.length) return;
    if (alb.root) albumClose(true);
    alb.id = id; alb.photos = photos;
    alb.idx = Math.max(0, Math.min(photos.length - 1, parseInt(startIdx, 10) || 0));
    var u = L().ui;
    var title = albumTitle(id);
    var meta = albumMeta(id);
    var collab = albumCollab(id);
    var root = document.createElement('div');
    root.className = 'alb';
    root.id = 'albumModal';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'albName');
    var slides = '';
    for (var i = 0; i < photos.length; i++) {
      slides += '<section class="alb-slide" data-i="' + i + '">' +
        '<figure class="alb-frame"><img data-src="' + esc(imgSrc(photos[i].img)) + '" alt="' + esc(photos[i].t || '') + '" decoding="async"></figure>' +
        '<p class="alb-cap">' + esc(photos[i].cap || photos[i].t || '') + '</p>' +
      '</section>';
    }
    root.innerHTML =
      '<div class="alb-bar">' +
        '<span class="alb-brand">' + esc(title) + '</span>' +
        '<span class="alb-count" id="albCount" aria-live="polite">' + albumPad(alb.idx + 1) + ' / ' + albumPad(photos.length) + '</span>' +
        '<button type="button" class="alb-x" data-act="album-close" aria-label="' + esc(u.albumClose) + '">✕</button>' +
      '</div>' +
      '<div class="alb-body">' +
        '<div class="alb-track" id="albTrack" tabindex="0" aria-label="' + esc(title) + '">' + slides + '</div>' +
        '<button type="button" class="alb-arrow is-prev" data-act="album-prev" aria-label="' + esc(u.albumPrev) + '"' + (photos.length < 2 ? ' disabled' : '') + '>←</button>' +
        '<button type="button" class="alb-arrow is-next" data-act="album-next" aria-label="' + esc(u.albumNext) + '"' + (photos.length < 2 ? ' disabled' : '') + '>→</button>' +
      '</div>' +
      '<div class="alb-foot">' +
        '<div class="alb-meta">' +
          '<p class="alb-name" id="albName">' + esc(title) + '</p>' +
          (meta.length ? '<p class="alb-info">' + esc(meta.join(' · ')) + '</p>' : '') +
          (collab.length ? '<div class="alb-collab" role="note">' + collab.map(function(c){ return '<span>' + esc(c) + '</span>'; }).join('') + '</div>' : '') +
          '<p class="alb-credit">' + esc(albumCredit(id)) + '</p>' +
        '</div>' +
        '<button type="button" class="alb-cta" data-act="album-book" data-id="' + esc(id) + '">' + esc(albumCtaLabel(id)) + '</button>' +
      '</div>';
    alb.lastFocus = document.activeElement;
    document.body.appendChild(root);
    alb.root = root;
    alb.track = root.querySelector('#albTrack');
    document.documentElement.classList.add('alb-open');
    var track = alb.track;
    track.addEventListener('scroll', function(){
      if (alb.raf) return;
      alb.raf = window.requestAnimationFrame(function(){ alb.raf = 0; if (alb.root === root) albumSync(); });
    }, { passive: true });
    window.requestAnimationFrame(function(){
      if (alb.root !== root) return;
      track.scrollLeft = alb.idx * track.clientWidth;
      root.classList.add('is-in');
      albumSync();
      try { var xb = root.querySelector('.alb-x'); if (xb) xb.focus({ preventScroll: true }); } catch (e) {}
    });
  }
  function albumLoad(idx){
    if (!alb.root || idx < 0 || idx >= alb.photos.length) return;
    var slides = alb.root.querySelectorAll('.alb-slide');
    for (var k = idx - 1; k <= idx + 1; k++) {
      if (k < 0 || k >= slides.length) continue;
      var img = slides[k].querySelector('img');
      if (!img) continue;
      var src = img.getAttribute('data-src');
      if (src && !img.getAttribute('src')) {
        img.onload = (function(im){ return function(){
          if (im.naturalWidth > im.naturalHeight) im.classList.add('is-land');
          var sl = im.parentNode && im.parentNode.parentNode;
          if (sl) applyFaceFrames(sl);
        }; })(img);
        img.setAttribute('src', src);
      }
    }
  }
  function albumSync(){
    if (!alb.root || !alb.track) return;
    var w = alb.track.clientWidth || 1;
    var idx = Math.round(alb.track.scrollLeft / w);
    if (idx < 0) idx = 0;
    if (idx > alb.photos.length - 1) idx = alb.photos.length - 1;
    if (idx !== alb.idx) {
      alb.idx = idx;
      var c = document.getElementById('albCount');
      if (c) c.textContent = albumPad(idx + 1) + ' / ' + albumPad(alb.photos.length);
    }
    albumLoad(idx);
  }
  function albumGo(idx){
    if (!alb.root) return;
    var n = alb.photos.length;
    if (n < 1) return;
    idx = ((idx % n) + n) % n;
    var w = alb.track.clientWidth || 1;
    try { alb.track.scrollTo({ left: idx * w, behavior: prefersReduced() ? 'auto' : 'smooth' }); } catch (e) { alb.track.scrollLeft = idx * w; }
  }
  function albumStep(d){
    if (!alb.root || alb.photos.length < 2) return;
    albumGo(alb.idx + d);
  }
  function albumClose(silent){
    if (!alb.root) return;
    var root = alb.root;
    alb.root = null; alb.track = null; alb.id = null; alb.photos = [];
    document.documentElement.classList.remove('alb-open');
    if (root.parentNode) root.parentNode.removeChild(root);
    if (!silent && alb.lastFocus && alb.lastFocus.focus && document.body.contains(alb.lastFocus)) {
      try { alb.lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    alb.lastFocus = null;
  }
  function albumBook(id){
    var dist = ALBUM_DISTRICT[id] || 'Jongno';
    var isAdd = ALBUM_ADDON_IDS.indexOf(id) !== -1;
    albumClose(true);
    if (isAdd && state.addons.indexOf(id) === -1 && !isIncluded(id)) {
      state.addons.push(id);
      saveAddons();
    }
    state.chosen = true;
    setDistrict(dist);
    if (isAdd) refreshAddonUI();
    go('booking');
  }

  /* ---------- 30-second reel sample modal (reel15 add-on) ---------- */
  var REEL_SRC = 'assets/videos/seoul-glow-reel-en-30s.mp4';

  function reelAddon(){ return addonById('reel15') || {}; }

  function paintReelHead(){
    var a = reelAddon();
    var u = L().ui;
    var k = document.getElementById('reelKicker');
    var t = document.getElementById('reelTitle');
    var x = document.querySelector('#reelModal .sheet-x');
    if (k) k.textContent = (u.reelKicker || '') + ' · 0:30';
    if (t) t.textContent = a.t || '';
    if (x) x.setAttribute('aria-label', u.reqClose || u.close || 'Close');
    var ft = document.getElementById('reelFallbackText');
    var fl = document.getElementById('reelFallbackLink');
    if (ft) ft.textContent = u.reelFallback || '';
    if (fl) fl.textContent = u.reelFallbackLink || '';
  }

  function paintReelFoot(){
    var a = reelAddon();
    var u = L().ui;
    var host = document.getElementById('reelFoot');
    if (!host) return;
    var on = isIncluded(a.id) || state.addons.indexOf(a.id) !== -1;
    var ico = on ? '<svg viewBox="0 0 12 12" width="9" height="9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 6.4l2.8 2.8L10.5 3"/></svg>' : '<span aria-hidden="true">+</span>';
    host.innerHTML =
      '<p class="reelm-note">' + esc(u.reelNote || '') + '</p>' +
      '<div class="reelm-buy">' +
        '<span class="reelm-price">' + fmtCurHTML(ADDON_PRICE.reel15) + '<small>' + esc(a.m || '') + '</small></span>' +
        '<button type="button" class="arow-add reelm-add' + (on ? ' is-on' : '') + '" data-act="reel-add" data-id="reel15" aria-pressed="' + (on ? 'true' : 'false') + '">' + ico + esc(on ? u.addedBtn : u.addBtn) + '</button>' +
      '</div>';
  }

  function openReel(){
    var host = document.getElementById('reelModal');
    if (!host) return;
    state.reel = true;
    var fbOn = document.getElementById('reelFallback');
    if (fbOn) fbOn.hidden = true;
    paintReelHead();
    paintReelFoot();
    var stage = document.getElementById('reelStage');
    if (stage && !stage.querySelector('video')) {
      var a = reelAddon();
      /* preload="none" in the markup: the 3.8 MB file is attached only now that the modal is open, never during page load. */
      stage.innerHTML = '<video id="reelVideo" class="reelm-video" controls playsinline preload="none" width="720" height="1280" src="' + esc(REEL_SRC) + '" aria-label="' + esc((a.t || '') + ' · 0:30') + '"></video>';
      var v = stage.querySelector('video');
      if (v) {
        /* If the file cannot load, offer the website link instead. */
        v.addEventListener('error', function(){
          try { v.style.display = 'none'; } catch (e) {}
          var f = document.getElementById('reelFallback');
          if (f && state.reel) f.hidden = false;
        });
        try { v.load(); } catch (e) {}
      }
    }
    host.hidden = false;
    document.documentElement.classList.add('reel-open');
    window.setTimeout(function(){
      var p = document.querySelector('#reelModal .reelm-panel');
      if (p) { try { p.focus({ preventScroll: true }); } catch (e) { p.focus(); } }
    }, 30);
  }

  function closeReel(){
    if (!state.reel) return;
    state.reel = false;
    var host = document.getElementById('reelModal');
    var v = host ? host.querySelector('video') : null;
    if (v) {
      try { v.pause(); } catch (e) {}
      try {
        v.removeAttribute('src');
        var s = v.querySelector('source');
        if (s) s.removeAttribute('src');
        v.load();
      } catch (e) {}
    }
    var stage = document.getElementById('reelStage');
    if (stage) stage.innerHTML = '';
    var fb = document.getElementById('reelFallback');
    if (fb) fb.hidden = true;
    if (host) host.hidden = true;
    document.documentElement.classList.remove('reel-open');
  }

  /* ---------- Privacy Policy & Terms of Service modal (5 languages, L().legal) ---------- */
  function legalDocHTML(kind){
    var lg = L().legal || {};
    var doc = lg[kind];
    if (!doc) return '';
    var h = '<p class="legalm-intro">' + esc(doc.intro || '') + '</p>';
    h += (doc.items || []).map(function(it){
      return '<section class="legalm-sec"><h3>' + esc(it.h || '') + '</h3><p>' + esc(it.p || '') + '</p></section>';
    }).join('');
    if (doc.contact) h += '<p class="legalm-contact">' + esc(doc.contact) + '</p>';
    return h;
  }
  function openLegal(kind){
    var lg = L().legal || {};
    var doc = lg[kind];
    if (!doc) return;
    state.legal = kind;
    var k = document.getElementById('legalKicker');
    var t = document.getElementById('legalTitle');
    var up = document.getElementById('legalUpdated');
    var b = document.getElementById('legalBody');
    var x = document.querySelector('#legalModal .sheet-x');
    if (k) k.textContent = lg.kicker || '';
    if (t) t.textContent = doc.title || '';
    if (up) up.textContent = lg.updated || '';
    if (b) b.innerHTML = legalDocHTML(kind);
    if (x) x.setAttribute('aria-label', L().ui.close || 'Close');
    var host = document.getElementById('legalModal');
    if (!host) return;
    lastFocus = document.activeElement;
    host.hidden = false;
    document.documentElement.classList.add('legal-open');
    window.setTimeout(function(){
      var p = host.querySelector('.legalm-panel');
      if (p) { try { p.focus({ preventScroll: true }); } catch (e) { p.focus(); } }
    }, 30);
  }
  function closeLegal(){
    if (!state.legal) return;
    state.legal = null;
    var host = document.getElementById('legalModal');
    if (host) host.hidden = true;
    document.documentElement.classList.remove('legal-open');
    if (lastFocus && lastFocus.focus && document.body.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  /* ---------- WeChat ID pop-up (reachable only while CONTACT_MESSENGERS.wechatId is set) ---------- */
  function openMsgModal(){
    var m = messengerFor(state.lang);
    if (!m) return;
    var u = L().ui;
    var host = document.getElementById('msgModal');
    if (!host) return;
    state.msg = m.kind;
    var k = document.getElementById('msgKicker'), t = document.getElementById('msgTitle'), id = document.getElementById('msgId'), how = document.getElementById('msgHow'), cp = document.getElementById('msgCopy'), x = host.querySelector('.sheet-x');
    if (k) k.textContent = u.contactTitle || '';
    if (t) t.textContent = m.kind === 'wechat' ? (u.wechatTitle || 'Add us on WeChat') : (u.lineTitle || 'Add us on LINE');
    if (id) id.textContent = m.id;
    if (how) how.textContent = m.kind === 'wechat' ? (u.wechatHow || '') : (u.lineHow || '');
    if (cp) { cp.textContent = m.kind === 'wechat' ? (u.msgCopyId || 'Copy ID') : (u.lineCopyId || 'Copy LINE ID'); cp.classList.remove('is-done'); }
    var ol = document.getElementById('msgOpenLink');
    if (ol) {
      if (m.kind === 'line') { ol.hidden = false; ol.setAttribute('href', lineUrlFor(m.id)); ol.textContent = (u.lineOpen || 'Open LINE') + ' ↗'; }
      else { ol.hidden = true; ol.removeAttribute('href'); ol.textContent = ''; }
    }
    if (x) x.setAttribute('aria-label', u.close || 'Close');
    lastFocus = document.activeElement;
    host.hidden = false;
    document.documentElement.classList.add('msg-open');
    window.setTimeout(function(){
      var p = host.querySelector('.legalm-panel');
      if (p) { try { p.focus({ preventScroll: true }); } catch (e) { p.focus(); } }
    }, 30);
  }
  function closeMsgModal(){
    if (!state.msg) return;
    state.msg = null;
    var host = document.getElementById('msgModal');
    if (host) host.hidden = true;
    document.documentElement.classList.remove('msg-open');
    if (lastFocus && lastFocus.focus && document.body.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  var msgCopyT = null;
  function msgCopyLabel(){ var m = messengerFor(state.lang); return !m ? '' : (m.kind === 'wechat' ? (L().ui.msgCopyId || 'Copy ID') : (L().ui.lineCopyId || 'Copy LINE ID')); }
  function msgCopyId(){
    var m = messengerFor(state.lang);
    if (!m) return;
    copyPlain(m.id, function(){
      var done = L().ui.rsvCopied || 'Copied ✓';
      toast(done);
      var b = document.getElementById('msgCopy');
      if (b) {
        b.textContent = done; b.classList.add('is-done');
        clearTimeout(msgCopyT);
        msgCopyT = setTimeout(function(){ var bb = document.getElementById('msgCopy'); if (bb) { bb.classList.remove('is-done'); bb.textContent = msgCopyLabel(); } }, 2200);
      }
    });
  }

  /* ---------- language ---------- */
  function setCurrency(code){
    if (CURRENCIES.indexOf(code) === -1) return;
    state.cur = code;
    try { localStorage.setItem(K_CUR, code); } catch (e) {}
    if (state.sheet && !state.confirm) syncDraft();
    showView();
    renderBar();
    if (state.sheet) renderSheet();
    if (state.addonDetail) renderAddonDetail();
    if (state.reel) paintReelFoot();
    syncProg(); syncTimeline(); scanReveal();
  }
  /* load another language's dictionary on demand, then switch */
  function ensureLang(code, cb){
    if (C[code] || !LANG_FILE[code]) { cb(); return; }
    if (langPending[code]) { langPending[code].push(cb); return; }
    langPending[code] = [cb];
    var s = document.createElement('script');
    s.src = LANG_FILE[code];
    s.async = true;
    s.onload = function(){
      var cbs = langPending[code] || [];
      langPending[code] = null;
      if (!C[code]) return;
      for (var i = 0; i < cbs.length; i++) { try { cbs[i](); } catch (e) {} }
    };
    s.onerror = function(){ langPending[code] = null; };
    document.head.appendChild(s);
  }
  function setLang(next){
    if (!LANG_PATH[next]) return;
    if (!C[next]) { ensureLang(next, function(){ setLang(next); }); return; }
    if (next === state.lang) return;
    var gaPrevLang = LANG_TAG[state.lang] || state.lang;
    if (rsvCopyT) { clearTimeout(rsvCopyT); rsvCopyT = null; }
    if (state.sheet && !state.confirm) syncDraft();
    state.lang = next;
    try { sessionStorage.setItem(K_LANG, next); } catch (e) {}
    try { localStorage.setItem(K_LANG, next); } catch (e) {}
    syncLangUrl(next);
    renderChrome();
    showView();
    if (state.lb > -1) paintLb();
    if (state.sheet) renderSheet();
    if (state.addonDetail) renderAddonDetail();
    if (state.reel) { paintReelHead(); paintReelFoot(); }
    if (state.legal) openLegal(state.legal);
    gaSetUserProps();
    gaEvent('language_change', { previous_language: gaPrevLang });
  }

  /* language in the address bar: / · /zh/ · /zh-hant/ · /ja/ · /ko/ (keeps ?ref= / utm_ / code= and the hash) */
  function syncLangUrl(code){
    try {
      if (!window.history || !window.history.replaceState) return;
      var parts = String(window.location.search || '').replace(/^\?/, '').split('&').filter(function(x){ return x && !/^lang=/.test(x); });
      var url = (LANG_PATH[code] || '/') + (parts.length ? '?' + parts.join('&') : '') + (window.location.hash || '');
      window.history.replaceState(null, '', url);
    } catch (e) {}
  }

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg){
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ el.classList.remove('show'); }, 3200);
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function(e){
    var t = e.target;
    if (state.legal && t && t.id === 'legalModal') { closeLegal(); return; }
    if (state.reel && t && t.id === 'reelModal') { closeReel(); return; }
    if (state.addonDetail && t && t.id === 'addonDetail') { closeAddonDetail(); return; }
    if (state.sheet && t && t.id === 'sheet') { closeSheet(); return; }
    if (state.msg && t && t.id === 'msgModal') { closeMsgModal(); return; }
    while (t && t !== document && !(t.getAttribute && t.getAttribute('data-act'))) {
      t = t.parentNode;
    }
    if (!t || t === document || !t.getAttribute) return;
    var act = t.getAttribute('data-act');

    if (act === 'lang') { setLang(t.getAttribute('data-lang')); }
    else if (act === 'cur') { setCurrency(t.getAttribute('data-cur')); }
    else if (act === 'qa-chip') { askQa((L().qa && L().qa.chips && L().qa.chips[t.getAttribute('data-id')]) || '', t.getAttribute('data-id')); }
    else if (act === 'nav') { go(t.getAttribute('data-view')); }
    else if (act === 'home-logo') { e.preventDefault(); go('home'); }
    else if (act === 'acc') { toggleAcc(t.getAttribute('data-id')); }
    else if (act === 'filter') { state.filter = t.getAttribute('data-cat'); renderGallery(); }
    else if (act === 'pfilter') { state.pfilter = t.getAttribute('data-cat'); renderPartners(); }
    else if (act === 'rvfilter') { state.rfilter = t.getAttribute('data-cat'); renderReviews(); }
    else if (act === 'rv-orig') { toggleReviewOrig(t.getAttribute('data-id')); }
    else if (act === 'rv-more') { toggleReviewMore(t.getAttribute('data-id')); }
    else if (act === 'pick-district') { setDistrict(t.getAttribute('data-district')); }
    else if (act === 'pick-pc') { setPcStudio(t.getAttribute('data-id')); }
    else if (act === 'gn-book') { bookGangnam(t.getAttribute('data-pkg')); }
    else if (act === 'photo') { openLb(parseInt(t.getAttribute('data-i'), 10)); }
    else if (act === 'pphoto') { openPartnerLb(parseInt(t.getAttribute('data-i'), 10)); }
    else if (act === 'album-open') { albumOpen(t.getAttribute('data-id'), parseInt(t.getAttribute('data-i'), 10) || 0); }
    else if (act === 'album-close') { albumClose(); }
    else if (act === 'album-prev') { albumStep(-1); }
    else if (act === 'album-next') { albumStep(1); }
    else if (act === 'album-book') { albumBook(t.getAttribute('data-id')); }
    else if (act === 'lb-close') { closeLb(); }
    else if (act === 'lb-prev') { stepLb(-1); }
    else if (act === 'lb-next') { stepLb(1); }
    else if (act === 'addon') { toggleAddon(t.getAttribute('data-id')); }
    else if (act === 'addon-open') { openAddonDetail(t.getAttribute('data-id')); }
    else if (act === 'addon-view') { openAddonLb(t.getAttribute('data-id')); }
    else if (act === 'venue-photo') { openVenueLb(t); }
    else if (act === 'reel-play') { openReel(); }
    else if (act === 'vid-snd') { toggleVideoSound(t); }
    else if (act === 'reel-close') { closeReel(); }
    else if (act === 'reel-add') { toggleAddon(t.getAttribute('data-id')); }
    else if (act === 'ad-close') { closeAddonDetail(); }
    else if (act === 'ad-add') { toggleAddon(t.getAttribute('data-id')); }
    else if (act === 'pick-pkg') { pickPackage(t.getAttribute('data-pkg')); }
    else if (act === 'book-pkg') {
      var bpId = t.getAttribute('data-pkg');
      if (PRICE[bpId]) {
        state.chosen = true;
        if (isGangnamPkg(bpId)) { bookGangnam(bpId); return; }
        state.pkg = bpId;
        state.gangbukPkg = bpId;
        if (draft.district === 'Gangnam') { draft.district = state.gangbukDist || 'Jongno'; draft.guests = '1'; try { sessionStorage.setItem(K_DIST, draft.district); } catch (err) {} }
        try { sessionStorage.setItem(K_PKG, state.pkg); } catch (err) {}
      }
      go('booking');
      renderBar();
      syncQuoteAll();
    }
    else if (act === 'book-district') {
      setDistrict(t.getAttribute('data-district'));
      go('booking');
    }
    else if (act === 'daytab') {
      state.dayTab = t.getAttribute('data-id');
      renderLocations();
    }
    else if (act === 'dayacc') { setDayAcc(parseInt(t.getAttribute('data-i'), 10) || 0); }
    else if (act === 'venue-go') {
      var vdD = t.getAttribute('data-district');
      if (vdD === 'Seongsu' || vdD === 'Myeongdong' || vdD === 'Jongno') state.dayTab = vdD;
      state.jumpVenue = true;
      go('locations');
    }
    else if (act === 'venue-district') { setDistrict(t.getAttribute('data-district')); snapPress(t); }
    else if (act === 'venue-scroll') { venueScroll(); }
    else if (act === 'policy-go') { state.jumpPolicy = true; go('home'); }
    else if (act === 'legal-open') { openLegal(t.getAttribute('data-kind')); }
    else if (act === 'legal-close') { closeLegal(); }
    else if (act === 'rsv-copy') { rsvCopy(); }
    else if (act === 'copy-kakao') { copyKakao(); }
    else if (act === 'route-stop') { routeGo(t); }
    else if (act === 'book-start') { state.jumpPkg = true; if (state.view === 'booking') { jumpPkgScroll(); } else go('booking'); }
    else if (act === 'open-book') { if (state.view === 'booking') openSheet(); else { state.jumpPkg = true; go('booking'); } }
    else if (act === 'close-sheet') { closeSheet(); }
    else if (act === 'sheet-addon') { toggleAddon(t.getAttribute('data-id')); }
    else if (act === 'req-submit') { submitRequest(); }
    else if (act === 'req-more') { state.reqMore = !state.reqMore; setMore('reqMore', document.getElementById('reqMoreBtn'), state.reqMore); }
    else if (act === 'rsv-more') { state.rsvMore = !state.rsvMore; setMore('rsvMore', document.getElementById('rsvMoreBtn'), state.rsvMore); }
    else if (act === 'req-note-more') { state.reqNoteMore = !state.reqNoteMore; setMore('reqNoteWrap', document.getElementById('reqNoteBtn'), state.reqNoteMore); }
    else if (act === 'rsv-note-more') { state.rsvNoteMore = !state.rsvNoteMore; setMore('rsvNoteWrap', document.getElementById('rsvNoteBtn'), state.rsvNoteMore); }
    else if (act === 'msg-open') { openMsgModal(); }
    else if (act === 'msg-close') { closeMsgModal(); }
    else if (act === 'msg-copy') { msgCopyId(); }
    else if (act === 'req-copy') { reqCopy(); }
    else if (act === 'pay-go') {
      /* the PayPal anchor opens in a new tab; once tapped, the sheet switches to the post-payment WhatsApp screen */
      if (state.confirm) {
        var recPG = state.confirm;
        recPG.payOpenedAt = new Date().toISOString();
        try { localStorage.setItem('sgt.lastRequest', JSON.stringify(recPG)); } catch (errPG) {}
        gaEvent('checkout_pay_open', {
          package_id: recPG.pkg,
          package_name: (pkgById(recPG.pkg) || {}).name || recPG.pkg,
          guests: parseInt(recPG.guests, 10) || 1,
          district: recPG.district,
          currency: 'KRW',
          value: recPG.total,
          personal_colour_studio: recPG.pc ? (pcStudioNameById(recPG.pc) || recPG.pc) : null
        });
        window.setTimeout(function(){
          if (state.confirm !== recPG) return;
          state.paid = true;
          renderSheet();
          var hostPG = document.getElementById('sheet');
          var panelPG = hostPG ? hostPG.querySelector('.sheet-panel') : null;
          if (panelPG) panelPG.scrollTop = 0;
        }, 60);
      }
    }
    else if (act === 'paid-back') {
      state.paid = false;
      renderSheet();
      var hostPB = document.getElementById('sheet');
      var panelPB = hostPB ? hostPB.querySelector('.sheet-panel') : null;
      if (panelPB) panelPB.scrollTop = 0;
    }
    else if (act === 'req-edit') {
      var prev = state.confirm;
      if (prev) draft = { name: prev.name || '', date: prev.date, time1: prev.time1 || '', time2: prev.time2 || '', guests: prev.guests, district: prev.district, channel: prev.channel, contact: prev.contact, note: prev.note || '', photoOk: !!prev.photoOk };
      state.confirm = null;
      state.paid = false;
      renderSheet();
    }
  });

  /* inline validation on blur — name, date, contact (sheet form only) */
  document.addEventListener('focusout', function(e){
    var el = e.target;
    if (!el || !el.id || !state.sheet || state.confirm) return;
    if (el.id === 'fName') checkName();
    else if (el.id === 'fDate') checkDate();
    else if (el.id === 'fContact') checkContact();
  });

  document.addEventListener('submit', function(e){
    var f = e.target;
    if (!f || f.id !== 'qaForm') return;
    e.preventDefault();
    var inp = document.getElementById('qaInput');
    var q = inp ? String(inp.value || '').trim() : '';
    if (!q) { if (inp) { try { inp.focus(); } catch (err) {} } return; }
    askQa(q, qaMatch(q));
  });

  document.addEventListener('change', function(e){
    var el = e.target;
    var name = el && el.name;
    if (!name || state.confirm) return;
    if (name === 'guests' || name === 'rsvGuests') { draft.guests = el.value; syncQuoteAll(); }
    else if (name === 'sheetPkg') { sheetPickPkg(el.value); }
    else if (name === 'district') { setDistrict(el.value); }
    else if (name === 'channel') { draft.channel = el.value; applyContactField(); }
    else if (name === 'date' || name === 'rsvDate') { draft.date = el.value; syncRsvUI(); if (name === 'date' && el.getAttribute('aria-invalid') === 'true') checkDate(); }
    else if (name === 'time1' || name === 'rsvTime1') { draft.time1 = el.value; syncTimeInputs(); syncRsvUI(); }
    else if (name === 'time2' || name === 'rsvTime2') { draft.time2 = el.value; syncTimeInputs(); syncRsvUI(); }
    else if (name === 'photoConsent') { draft.photoOk = !!el.checked; syncRsvInputs(); syncRsvUI(); }
  });

  document.addEventListener('input', function(e){
    var el = e.target;
    var name = el && el.name;
    if (!name) return;
    if (name === 'contact') {
      draft.contact = el.value.trim();
      syncContactInputs();
      if (draft.channel === 'WhatsApp' || draft.channel === 'Email') {
        var autoCh = draft.contact.indexOf('@') !== -1 ? 'Email' : 'WhatsApp';
        if (autoCh !== draft.channel) { draft.channel = autoCh; syncChannelChips(); applyContactField(); }
      }
      if (el.getAttribute('aria-invalid') === 'true') checkContact();
    }
    else if (name === 'rsvContact') { draft.contact = el.value.trim(); syncContactInputs(); }
    else if (name === 'note') draft.note = el.value;
    else if (name === 'name') { draft.name = el.value; syncNameInputs(); syncRsvUI(); if (el.getAttribute('aria-invalid') === 'true') checkName(); }
    else if (name === 'rsvName') { draft.name = el.value; syncNameInputs(); syncRsvUI(); }
    else if (name === 'date' || name === 'rsvDate') { draft.date = el.value; syncRsvUI(); }
    else if (name === 'rsvNote') { draft.note = el.value; syncRsvUI(); }
    else if (name === 'refCode') { state.ref = cleanRef(el.value); saveRef(state.ref); syncQuoteAll(); gaRefCode(true); }
  });

  document.addEventListener('keydown', function(e){
    if (alb.root) {
      if (e.key === 'Escape') { e.preventDefault(); albumClose(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); albumStep(1); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); albumStep(-1); return; }
      if (e.key === 'Tab') {
        var ff = alb.root.querySelectorAll('button, [href], [tabindex="0"]');
        var fl = [];
        for (var fi = 0; fi < ff.length; fi++) if (!ff[fi].disabled && ff[fi].offsetParent !== null) fl.push(ff[fi]);
        if (fl.length) {
          var f0 = fl[0], f1 = fl[fl.length - 1];
          if (e.shiftKey && document.activeElement === f0) { e.preventDefault(); f1.focus(); return; }
          if (!e.shiftKey && document.activeElement === f1) { e.preventDefault(); f0.focus(); return; }
        }
      }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('data-act') === 'route-stop') { e.preventDefault(); routeGo(e.target); return; }
    if (e.key === 'Escape' && state.msg) { closeMsgModal(); return; }
    if (e.key === 'Escape' && state.legal) { closeLegal(); return; }
    if (e.key === 'Escape' && state.reel) { closeReel(); return; }
    if (e.key === 'Escape' && state.addonDetail) { closeAddonDetail(); return; }
    if (e.key === 'Escape' && state.sheet) { closeSheet(); return; }
    var lb = $('#lb');
    if (!lb || lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowRight') stepLb(1);
    else if (e.key === 'ArrowLeft') stepLb(-1);
  });

  /* ---------- start ---------- */
  /* language: the page path decides (/ · /zh/ · /zh-hant/ · /ja/ · /ko/) and each page loads only its own dictionary.
     Legacy /?lang=xx links are sent to their path by the small script in <head>; switching language fetches the other dictionary. */
  (function initLangAndRef(){
    var pathLang = langFromPath(window.location.pathname);
    var pageLang = pathLang || langFromTag(window.SGT_PAGE_LANG || '') || 'en';
    var qLangCode = langFromTag(qsParam('lang'));
    if (!pathLang && qLangCode && C[qLangCode]) {
      state.lang = qLangCode;
    } else {
      state.lang = C[pageLang] ? pageLang : (C.en ? 'en' : (LANGS.filter(function(c){ return !!C[c]; })[0] || 'en'));
    }
    try { localStorage.setItem(K_LANG, state.lang); } catch (e) {}
    try { sessionStorage.setItem(K_LANG, state.lang); } catch (e) {}
    /* keep the address in its language path (/zh/index.html → /zh/) and drop a leftover ?lang= */
    if (pathLang || qLangCode) syncLangUrl(state.lang);
    /* referral / promo code + UTM — the link you arrived on (?ref= / ?code=, e.g. CHERRY) is sanitised, normalised
       to upper case, saved for the session and 30 days (localStorage sgt.ref + sgt.ref.exp) and reused by language
       switches, guide ↔ home moves and return visits; UTM stays lightly in sessionStorage */
    var qRef = cleanRef(qsParam('ref') || qsParam('code') || '');
    var qPromo = promoFor(qRef);
    if (qPromo) qRef = qPromo.code;
    var qUs = qsParam('utm_source').slice(0, 80);
    var qUc = qsParam('utm_campaign').slice(0, 80);
    try {
      if (qRef) saveRef(qRef);
      if (qUs || qUc) sessionStorage.setItem(K_UTM, JSON.stringify({ source: qUs, campaign: qUc }));
      state.ref = (qRef || loadRef()).slice(0, 32);
      var su = JSON.parse(sessionStorage.getItem(K_UTM) || 'null');
      if (su && typeof su === 'object') state.utm = { source: String(su.source || '').slice(0, 80), campaign: String(su.campaign || '').slice(0, 80) };
    } catch (e) {}
  })();
  try {
    var savedCur = localStorage.getItem(K_CUR);
    if (savedCur && CURRENCIES.indexOf(savedCur) !== -1) state.cur = savedCur;
  } catch (e) {}
  try {
    var savedPkg = sessionStorage.getItem(K_PKG);
    if (savedPkg && PRICE[savedPkg]) { state.pkg = savedPkg; state.chosen = true; }
  } catch (e) {}
  try {
    var savedDist = sessionStorage.getItem(K_DIST);
    if (savedDist === 'Seongsu' || savedDist === 'Myeongdong' || savedDist === 'Jongno' || savedDist === 'Gangnam') { draft.district = savedDist; state.chosen = true; }
  } catch (e) {}
  try {
    var savedPc = sessionStorage.getItem(K_PC);
    if (savedPc === 'lroom' || savedPc === 'bunchilcat') state.pcChoice = savedPc;
  } catch (e) {}
  /* keep the package line and district in step (Gangnam · Cheongdam courses run only in Gangnam) */
  if (isGangnamPkg(state.pkg)) { draft.district = 'Gangnam'; draft.guests = PKG_GUESTS[state.pkg] || '1'; }
  else { if (draft.district === 'Gangnam') draft.district = 'Jongno'; state.gangbukPkg = state.pkg; state.gangbukDist = draft.district; }
  try {
    var savedAddons = JSON.parse(sessionStorage.getItem(K_ADD) || '[]');
    if (savedAddons && savedAddons.length) {
      state.addons = savedAddons.filter(function(x){ return typeof x === 'string' && !!addonById(x); });
    }
  } catch (e) {}

  var rvResizeT = null;
  window.addEventListener('resize', function(){
    clearTimeout(rvResizeT);
    rvResizeT = setTimeout(function(){ if (state.view === 'reviews') syncReviewClamps(); }, 120);
  });

  document.documentElement.classList.add('bar-open');
  renderChrome();
  showView();
  gaSetUserProps();
  gaRefCode(false);
  gaPageView(state.view, true);
  applyFaceFrames(document.getElementById('sgc'));
  syncProg();
  syncFab();
  syncTimeline();
  window.addEventListener('scroll', onScrollFrame, { passive: true });
  window.addEventListener('resize', onScrollFrame);
  var fpResizeT = null;
  window.addEventListener('resize', function(){
    clearTimeout(fpResizeT);
    fpResizeT = setTimeout(function(){
      applyFaceFrames(document.getElementById('view-' + state.view));
      applyFaceFrames(document.getElementById('sgc'));
    }, 140);
  });
  window.addEventListener('beforeprint', function(){ flushImages(); revealAll(); });
  try { if (window.ResizeObserver) new ResizeObserver(function(){ syncProg(); syncTimeline(); }).observe(document.body); } catch (e) {}
})();
