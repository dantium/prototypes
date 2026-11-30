/* ============================================================
   WMF shop prototype — shared runtime
   Pages set `window.PAGE = { kind: 'home' | 'plp', category, ... }`
   before loading this script. The catalog (assets/catalog.json) is
   fetched at runtime, so pages must be served over http.
   ============================================================ */
(function () {
  'use strict';

  var PAGE = window.PAGE || { kind: 'plp', category: 'frying-pans' };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var eur = function (n) {
    return LANG === 'de' ? n.toFixed(2).replace('.', ',') + ' €' : '€' + n.toFixed(2);
  };
  var eur0 = function (n) { return LANG === 'de' ? n + ' €' : '€' + n; };
  var img = function (sku) { return 'assets/products/' + sku + '.jpg'; };

  /* ---- language: EN default, DE via the locale switcher (?lang= wins once,
     then localStorage). Only EN and DE content exist. ---- */
  var LANG = (function () {
    var q = null;
    try { q = new URLSearchParams(location.search).get('lang'); } catch (e) {}
    if (q === 'de' || q === 'en') { try { localStorage.setItem('wmf_lang', q); } catch (e) {} }
    var l = 'en';
    try { l = localStorage.getItem('wmf_lang') || 'en'; } catch (e) {}
    return l === 'de' ? 'de' : 'en';
  })();
  var T = (LANG === 'de' && window.WMF_I18N_DE) || {};
  var t = function (s) { return T[s] || s; };
  document.documentElement.lang = LANG;

  /* shipping locales — only the languages we actually have (EN/DE); currency per market */
  var LOCALES = [
    { code: 'DE', name: 'Germany',     currency: 'EUR', langs: [['en', 'English'], ['de', 'Deutsch']] },
    { code: 'NL', name: 'Netherlands', currency: 'EUR', langs: [['en', 'English']] },
    { code: 'ES', name: 'Spain',       currency: 'EUR', langs: [['en', 'English']] },
    { code: 'AT', name: 'Austria',     currency: 'EUR', langs: [['de', 'Deutsch']] },
    { code: 'CH', name: 'Switzerland', currency: 'CHF', langs: [['de', 'Deutsch'], ['en', 'English']] }
  ];
  var COUNTRY = 'DE';
  try { COUNTRY = localStorage.getItem('wmf_locale') || 'DE'; } catch (e) {}
  var CUR_LOCALE = LOCALES.filter(function (l) { return l.code === COUNTRY; })[0] || LOCALES[0];
  var CURRENCY = CUR_LOCALE.currency;

  function flagSVG(code) {
    var f = {
      DE: '<rect width="3" height="2" fill="#000"/><rect y="0.667" width="3" height="1.333" fill="#D00"/><rect y="1.333" width="3" height="0.667" fill="#FFCE00"/>',
      NL: '<rect width="3" height="2" fill="#21468B"/><rect width="3" height="1.333" fill="#fff"/><rect width="3" height="0.667" fill="#AE1C28"/>',
      ES: '<rect width="3" height="2" fill="#AA151B"/><rect y="0.5" width="3" height="1" fill="#F1BF00"/>',
      AT: '<rect width="3" height="2" fill="#ED2939"/><rect y="0.667" width="3" height="0.667" fill="#fff"/>',
      CH: '<rect width="3" height="2" fill="#DA291C"/><rect x="1.3" y="0.4" width="0.4" height="1.2" fill="#fff"/><rect x="0.9" y="0.8" width="1.2" height="0.4" fill="#fff"/>'
    };
    return '<svg class="locale-flag" viewBox="0 0 3 2" aria-hidden="true">' + (f[code] || '') + '</svg>';
  }
  function curLangLabel() {
    var hit = CUR_LOCALE.langs.filter(function (l) { return l[0] === LANG; })[0];
    return (hit || CUR_LOCALE.langs[0])[1];
  }
  function localePanelHTML() {
    return '<div class="locale-overlay" id="localeOverlay" aria-hidden="true">' +
      '<div class="locale-scrim" data-locale-close></div>' +
      '<aside class="locale-panel" role="dialog" aria-label="' + t('Select Country') + '">' +
        '<div class="locale-head">' +
          '<button class="locale-back" data-locale-close aria-label="' + t('BACK') + '">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>' +
          '<span>' + t('Select Country') + '</span></div>' +
        '<div class="locale-body">' +
          '<p class="locale-note">' + t('Your current selected location is %c and your order will be billed in %cur.').replace('%c', t(CUR_LOCALE.name)).replace('%cur', CURRENCY) + '</p>' +
          '<div class="locale-current">' + flagSVG(CUR_LOCALE.code) + '<span>' + t(CUR_LOCALE.name) + '</span><em>' + curLangLabel() + '</em></div>' +
          '<h3>' + t('Choose your location') + '</h3>' +
          '<p class="locale-sub">' + t('WMF ships to the following areas:') + '</p>' +
          '<div class="locale-list">' +
            LOCALES.map(function (l) {
              return '<div class="locale-row">' + flagSVG(l.code) + '<span>' + t(l.name) + '</span>' +
                '<span class="locale-langs">' + l.langs.map(function (lg) {
                  return '<button data-set-locale="' + l.code + ':' + lg[0] + '">' + lg[1] + '</button>';
                }).join('') + '</span></div>';
            }).join('') +
          '</div></div></aside></div>';
  }

  /* catalog fields with a DE variant (from the de/de shop) */
  function nameOf(p) { return (LANG === 'de' && p.name_de) || p.name; }
  function descOf(p) { return (LANG === 'de' && p.description_de) || p.description; }

  /* static page copy: swap the tagged nodes (text nodes only, so icons inside
     buttons survive); data-i18n-html replaces markup via an explicit key */
  function translatePage() {
    if (LANG !== 'de') return;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var node = null;
      for (var n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 3 && n.nodeValue.trim()) { node = n; break; }
      }
      var key = (el.getAttribute('data-i18n') || (node ? node.nodeValue : el.textContent)).trim();
      if (!T[key]) return;
      if (node) node.nodeValue = node.nodeValue.replace(key, T[key]);
      else el.textContent = T[key];
    });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-html');
      if (T[key]) el.innerHTML = T[key];
    });
    document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
      var key = (el.getAttribute('data-i18n-alt') || el.alt).trim();
      if (T[key]) el.alt = T[key];
    });
    document.title = t(document.title);
  }

  /* ============================================================
     CHROME — header + megamenu + nav drawer + search overlay + footer
     Rendered from one source so all pages stay in sync.
     ============================================================ */
  var WMF_LOGO = '<svg viewBox="0 0 49.995 61.999" fill="currentColor" aria-hidden="true"><path d="M 43.096 42.17 L 48.3 42.17 L 48.3 46.449 L 43.096 46.449 L 43.096 61.896 L 34.895 61.896 L 34.895 36.121 L 39.696 27.562 L 48.995 27.562 L 48.995 36.121 L 43.196 36.121 L 43.196 42.176 L 43.096 42.17 Z M 9.495 0 L 19.595 18.265 L 27.295 4.274 L 34.996 18.265 L 45.196 0 L 49.995 0 L 32.696 31.209 L 24.995 17.218 L 17.295 31.209 L 0 0 L 9.495 0 Z M 7.296 39.141 L 7.296 61.999 L 3.196 61.999 L 3.196 27.555 L 10.395 27.555 L 17.195 39.871 L 24.995 25.88 L 30.695 36.109 L 30.695 61.896 L 22.496 61.896 L 22.496 39.141 L 14.993 52.815 L 7.293 39.142 L 7.296 39.141 Z"/></svg>';
  var I = {
    menu:   '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16"/><path d="M4 12h12"/><path d="M4 17h16"/></svg>',
    search: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    heart:  '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1Z"/></svg>',
    pin:    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.2 7-11a7 7 0 0 0-14 0c0 5.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    user:   '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20.5a7 7 0 0 1 14 0"/></svg>',
    bag:    '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12l1 12.5H5L6 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/></svg>',
    chev:   '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    x:      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    xs:     '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    searchDark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>'
  };

  /* Megamenu data lives in assets/menu.json (ported from the WMF megamenu
     prototype) — edit that file to change the menus. */
  var MENU = { nav: [{ label: 'PANS', href: 'pans.html', columns: [] }], utility: [] };

  function panelHTML(item) {
    var cols = item.columns || [];
    if (!cols.length) return '';
    var n = cols.reduce(function (a, c) { return a + (c.span || 1); }, 0) + (item.tile ? 1 : 0);
    var html = cols.map(function (c) {
      // a column can be a plain link list or a grid of series cards (image + strapline)
      var body = c.series
        ? '<div class="mm-series">' + c.series.map(function (s) {
            return '<a class="mm-series-card" href="' + esc(s.href || '#') + '">' +
              '<img src="' + esc(s.img || '') + '" alt="">' +
              '<span><b>' + esc(s.label) + '</b><small>' + esc(t(s.desc || '')) + '</small></span></a>';
          }).join('') + '</div>'
        : (c.links || []).map(function (l) {
            return '<a class="mm-link" href="' + esc(l.href || '#') + '">' + esc(t(l.label)) + '</a>';
          }).join('');
      return '<div' + (c.span ? ' style="grid-column:span ' + (+c.span) + '"' : '') + '>' +
        '<div class="mm-colhead">' + esc(t(c.title)) +
        (c.viewAll ? ' <a href="' + esc(c.viewAll) + '">' + t('View all') + '</a>' : '') + '</div>' +
        body + '</div>';
    }).join('');
    if (item.tile) {
      html += '<div class="mm-col--tile"><div class="mm-tile"><img src="' + esc(item.tile.img) + '" alt="">' +
        '<div class="mm-tile-copy"><div class="mm-tile-frame"><span class="l1">' + esc(t(item.tile.l1)) + '</span>' +
        '<span class="l2">' + esc(t(item.tile.l2)) + '</span></div>' +
        '<span class="mm-tile-sub">' + esc(t(item.tile.sub)) + '</span></div></div></div>';
    }
    return '<div class="mm-inner"><div class="mm-grid" style="--cols:' + n + '">' + html + '</div></div>';
  }

  function menuItemFor(el) {
    var mi = el.getAttribute('data-mi'); if (!mi) return null;
    var p = mi.split(':');
    return (p[0] === 'u' ? MENU.utility : MENU.nav)[+p[1]] || null;
  }

  function renderChrome() {
    var headerMount = document.getElementById('chrome-header');
    if (headerMount) {
      headerMount.innerHTML =
        '<header class="site-header"><div class="wrap"><div class="header-bar">' +
          '<div class="header-left">' +
            '<button class="icon-btn header-hamburger" aria-label="Menu" data-act="nav">' + I.menu + '</button>' +
            '<button class="icon-btn header-search-icon" aria-label="Search" data-act="search">' + I.search + '</button>' +
            '<button class="header-searchbox" aria-label="Search" data-act="search" id="headerSearchbox"></button>' +
          '</div>' +
          '<a class="header-logo" href="index.html" aria-label="WMF home">' + WMF_LOGO + '</a>' +
          '<div class="header-right">' +
            '<a class="icon-btn" href="#wishlist" aria-label="' + t('Wishlist') + '">' + I.heart + '<span class="cart-count" id="wishCount" hidden></span></a>' +
            '<button class="icon-btn" aria-label="Stores">' + I.pin + '</button>' +
            '<button class="icon-btn" aria-label="Account">' + I.user + '</button>' +
            '<button class="icon-btn" aria-label="Basket">' + I.bag + '<span class="cart-count" id="cartCount" hidden></span></button>' +
          '</div>' +
        '</div>' +
        '<div class="header-nav"><nav>' +
          MENU.nav.map(function (n, i) {
            // top-level item for the current page: Pots on the pots PLP, Pans on the other pan pages and the PDP
            var active = PAGE.kind !== 'home' && String(n.label).toUpperCase() === (PAGE.category === 'pots' ? 'POTS' : 'PANS');
            return '<button class="nav-item' + (active ? ' active' : '') + '" data-mi="n:' + i + '">' + esc(t(n.label)) + '</button>';
          }).join('') +
        '</nav><div style="display:flex;gap:26px">' +
          MENU.utility.map(function (n, i) {
            return '<button class="nav-item nav-item--muted" data-mi="u:' + i + '">' + esc(t(n.label)) + '</button>';
          }).join('') +
        '</div></div></div>' +
        '<div class="mm-panel" id="mmPanel"></div></header>' +

        '<div class="nav-drawer" id="navDrawer"><div class="nav-drawer-head">' + t('Menu') +
          '<button class="icon-btn" style="color:#333" data-act="nav-close">' + I.x + '</button></div>' +
          '<button class="nav-drawer-search" data-act="search">' + I.searchDark + '<span>' + t('Search') + '</span></button>' +
          '<div class="nav-drawer-body">' +
            MENU.nav.map(function (n, i) { return '<a href="#" data-mi="n:' + i + '">' + esc(t(n.label)) + ' ' + I.chev + '</a>'; }).join('') +
            '<div style="height:8px"></div>' +
            MENU.utility.map(function (n, i) { return '<a href="#" class="sub" data-mi="u:' + i + '">' + esc(t(n.label)) + ' ' + I.chev + '</a>'; }).join('') +
          '</div></div>' +
        '<div class="mm-mobile-panel" id="mmMobilePanel" hidden></div>' +
        localePanelHTML();
    }

    var searchMount = document.getElementById('chrome-search');
    if (searchMount) {
      searchMount.innerHTML =
        '<div class="search-overlay" id="searchOverlay" aria-hidden="true" role="dialog" aria-label="Search">' +
          '<div class="search-scrim" data-act="search-close"></div>' +
          '<div class="search-panel"><div class="search-bar">' + I.searchDark.replace(/18/g, '22') +
            '<input id="searchInput" type="search" placeholder="' +
              t(window.matchMedia('(max-width: 700px)').matches ? 'Search' : 'Search products, collections and more') +
              '" autocomplete="off" spellcheck="false">' +
            '<button class="search-close" aria-label="Close search" data-act="search-close">' + I.x + '</button>' +
          '</div><div class="search-body" id="searchBody"></div></div></div>';
    }

    var footerMount = document.getElementById('chrome-footer');
    if (footerMount) {
      footerMount.innerHTML =
        '<footer class="site-footer"><div class="wrap"><div class="footer-top">' +
          '<div class="footer-col"><h4>' + t('Our Brands') + '</h4><a href="#">Silit</a><a href="#">Kaiser</a></div>' +
          '<div class="footer-col"><h4>' + t('Our Services') + '</h4><a href="#">' + t('Payment methods') + '</a><a href="#">' + t('Shipping and delivery') + '</a><a href="#">' + t('Cancellation policy') + '</a></div>' +
          '<div class="footer-col"><h4>' + t('Help & Contact') + '</h4><a href="#">FAQ</a><a href="#">' + t('Contact') + '</a><a href="#">' + t('Online live consultation') + '</a></div>' +
          '<div class="footer-col"><h4>' + t('About Us') + '</h4><a href="#">' + t('WMF brand') + '</a><a href="#">' + t('Story') + '</a><a href="#">' + t('Career') + '</a></div>' +
          '<div class="socials">' +
            '<a class="social" href="#" aria-label="YouTube"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M23 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.8-1.8C19.3 5 12 5 12 5s-7.3 0-8.8.5A2.5 2.5 0 0 0 1.4 7.3C1 8.8 1 12 1 12s0 3.2.4 4.7a2.5 2.5 0 0 0 1.8 1.8C4.7 19 12 19 12 19s7.3 0 8.8-.5a2.5 2.5 0 0 0 1.8-1.8C23 15.2 23 12 23 12Zm-13 3V9l5.2 3-5.2 3Z"/></svg></a>' +
            '<a class="social" href="#" aria-label="Instagram"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg></a>' +
            '<a class="social" href="#" aria-label="Facebook"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M14 9V7c0-.9.6-1 1-1h2V2.5h-3C11.2 2.5 10 4.2 10 6.4V9H7.5v3.6H10V22h4v-9.4h2.6l.4-3.6H14Z"/></svg></a>' +
            '<a class="social" href="#" aria-label="Pinterest"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.2-2 .0-2.9l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.2-.9 3.5-.2 1 .5 1.9 1.6 1.9 1.9 0 3.2-2.4 3.2-5.3 0-2.2-1.5-3.8-4.1-3.8a4.7 4.7 0 0 0-4.9 4.7c0 .9.3 1.5.7 2 .2.2.2.3.1.5l-.2.9c-.1.3-.3.4-.6.2-1.2-.5-1.8-1.9-1.8-3.5 0-2.6 2.2-5.7 6.5-5.7 3.5 0 5.8 2.5 5.8 5.2 0 3.6-2 6.2-4.9 6.2-1 0-1.9-.5-2.2-1.1l-.6 2.4c-.2.8-.7 1.7-1.1 2.3A10 10 0 1 0 12 2Z"/></svg></a>' +
            '<a class="social" href="#" aria-label="WhatsApp"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.1 4 4.1-1.1A10 10 0 1 0 12 2Zm5.8 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.8-.6-3-1.3-5-4.4-5.2-4.6-.1-.2-1.2-1.6-1.2-3s.7-2.1 1-2.4c.2-.3.5-.4.7-.4h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.5-.3.3c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 .9c.2.1.4.2.4.3.1.1.1.6-.1 1.2Z"/></svg></a>' +
          '</div></div>' +
          '<div class="footer-bottom"><span class="fb-logo">' + WMF_LOGO + '</span>' +
            '<nav><a href="#">' + t('Data protection') + '</a><a href="#">' + t('Terms and Conditions') + '</a><a href="#">' + t('Imprint') + '</a></nav>' +
            '<button class="locale-trigger" data-locale-open>' + flagSVG(CUR_LOCALE.code) +
              '<span>' + t(CUR_LOCALE.name) + ' · ' + curLangLabel() + '</span></button>' +
            '<span class="footer-copy">' + t('© 2026 WMF – All rights reserved') + '</span>' +
          '</div></div></footer>';
    }
  }

  /* ---- megamenu + drawers behaviour ---- */
  var mmCurrent = null;
  var mmCloseTimer = null;
  /* the nav item whose panel is open keeps its hover look until the panel closes */
  function markOpenNav(item) {
    document.querySelectorAll('.nav-item.menu-open').forEach(function (b) { b.classList.remove('menu-open'); });
    if (!item) return;
    document.querySelectorAll('.nav-item[data-mi]').forEach(function (b) {
      if (menuItemFor(b) === item) b.classList.add('menu-open');
    });
  }
  function setMenu(item) {
    clearTimeout(mmCloseTimer);
    var mmPanel = document.getElementById('mmPanel'); if (!mmPanel) return;
    if (!item || !(item.columns || []).length) { mmPanel.classList.remove('open'); mmCurrent = null; markOpenNav(null); return; }
    if (mmCurrent !== item) mmPanel.innerHTML = panelHTML(item);
    mmPanel.classList.add('open');
    mmCurrent = item;
    markOpenNav(item);
  }
  function openMobilePanel(item) {
    var el = document.getElementById('mmMobilePanel'); if (!el) return;
    el.innerHTML = '<div class="mmp-head">' +
      '<button data-mmp="back">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg> ' + t('BACK') + '</button>' +
      '<button data-mmp="close">' + t('CLOSE') + ' ' + I.x + '</button></div>' +
      '<div class="mmp-body">' + panelHTML(item) + '</div>';
    el.hidden = false;
  }
  function closeMobilePanel() {
    var el = document.getElementById('mmMobilePanel');
    if (el) { el.hidden = true; el.innerHTML = ''; }
  }

  function bindChrome() {
    document.addEventListener('click', function (e) {
      // the ×-to-clear sits inside the header search box (which itself opens search)
      if (e.target.closest('[data-hs-clear]') || e.target.closest('[data-sh-clear]')) {
        setSearch('');
        updateHeaderSearch();
        return;
      }
      var mmp = e.target.closest('[data-mmp]');
      if (mmp) {
        closeMobilePanel();
        if (mmp.getAttribute('data-mmp') === 'close') document.body.classList.remove('nav-open');
        return;
      }
      if (e.target.closest('[data-locale-open]')) {
        var lo = document.getElementById('localeOverlay');
        if (lo) { lo.classList.add('open'); lo.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
        return;
      }
      if (e.target.closest('[data-locale-close]')) {
        var lc = document.getElementById('localeOverlay');
        if (lc) { lc.classList.remove('open'); lc.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
        return;
      }
      var setl = e.target.closest('[data-set-locale]');
      if (setl) {
        var parts = setl.getAttribute('data-set-locale').split(':');
        try {
          localStorage.setItem('wmf_locale', parts[0]);
          localStorage.setItem('wmf_lang', parts[1]);
        } catch (err) {}
        var u2 = new URL(location.href); u2.searchParams.delete('lang');
        location.href = u2; return;
      }
      var act = e.target.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act');
        if (a === 'search') {
          // opening search from the mobile menu closes the drawer beneath it
          document.body.classList.remove('nav-open'); closeMobilePanel();
          openSearch(); return;
        }
        if (a === 'search-close') {
          // one icon clears the query first, then closes (scrim closes outright)
          var inp = document.getElementById('searchInput');
          if (act.classList.contains('search-close') && inp && inp.value) { inp.value = ''; renderSuggest(''); inp.focus(); }
          else closeSearch();
          return;
        }
        if (a === 'nav') { document.body.classList.add('nav-open'); return; }
        if (a === 'nav-close') { document.body.classList.remove('nav-open'); closeMobilePanel(); return; }
      }
      // mobile drawer rows open the item's panel (BACK returns to the list)
      var row = e.target.closest('.nav-drawer [data-mi]');
      if (row) { e.preventDefault(); var it = menuItemFor(row); if (it) openMobilePanel(it); return; }
      var nav = e.target.closest('.nav-item');
      if (nav) {
        var item = menuItemFor(nav);
        if (item && item.href) { location.href = item.href; return; }   // PANS is the only live category
        setMenu(mmCurrent === item ? null : item);
        return;
      }
      if (mmCurrent && !e.target.closest('.mm-panel')) setMenu(null);
      if (document.body.classList.contains('nav-open') &&
          !e.target.closest('.nav-drawer') && !e.target.closest('.mm-mobile-panel') && !e.target.closest('[data-act="nav"]')) {
        document.body.classList.remove('nav-open');
        closeMobilePanel();
      }
    });
    /* Hover behaviour: the panel stays open while the pointer is anywhere in
       the header (nav row or panel). Leaving the header closes it after a
       short grace period, so the diagonal move into the panel — or a brief
       overshoot — doesn't snap it shut. */
    document.addEventListener('mouseover', function (e) {
      var nav = e.target.closest('.header-nav .nav-item');
      if (nav) { setMenu(menuItemFor(nav)); return; }
      if (e.target.closest('.site-header')) { clearTimeout(mmCloseTimer); return; }
      if (mmCurrent) {
        clearTimeout(mmCloseTimer);
        mmCloseTimer = setTimeout(function () { setMenu(null); }, 200);
      }
    });
    document.documentElement.addEventListener('mouseleave', function () {
      if (mmCurrent) setMenu(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setMenu(null); closeSearch(); closeMobilePanel();
        document.body.classList.remove('nav-open', 'filters-open');
        var lo = document.getElementById('localeOverlay');
        if (lo && lo.classList.contains('open')) { lo.classList.remove('open'); lo.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
      }
    });
  }

  /* ============================================================
     CATALOG
     ============================================================ */
  var DATA = { products: [] };      // full catalog (all categories) — search uses this
  var LIST = [];                    // products for this page's category

  function variantOf(p) { return p.variants[p._sel == null ? p.default : p._sel] || p.variants[0]; }
  function isBestseller(p) { return p.variants.some(function (v) { return /BESTSELLER/i.test(v.label || ''); }); }
  function isNew(p) { return p.variants.some(function (v) { return /NEW/i.test(v.label || ''); }); }
  /* Discount presentation is opt-in per variant (`sale` flag in catalog.json) —
     most scraped products carry an MSRP, but only a few should read as on sale. */
  function isSale(v) { return !!(v.sale && v.msrp && v.msrp > v.price); }
  function onSaleP(p) { return p.variants.some(isSale); }

  /* ============================================================
     PRODUCT GRID
     ============================================================ */
  var grid = document.getElementById('grid');
  var productCountEl = document.getElementById('productCount');
  var showMoreRow = document.getElementById('showMoreRow');
  var showMoreBtn = document.getElementById('showMoreBtn');
  var PAGE_SIZE = 12, shown = PAGE_SIZE, searchQ = '';

  /* tile icon buttons: bag and heart drawn on the same 24px grid, same
     1.5 stroke, optically centred in the 44px circle */
  var BAG_S = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.2 8.5h13.6l1 12H4.2l1-12Z"/><path d="M8.75 8.5V7a3.25 3.25 0 0 1 6.5 0v1.5"/></svg>';
  /* tile "add to cart": the header bag plus a "+" inside, so it reads as
     add, not open the cart (the header bag stays as it is) */
  var BAG_ADD = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.2 8.5h13.6l1 12H4.2l1-12Z"/><path d="M8.75 8.5V7a3.25 3.25 0 0 1 6.5 0v1.5"/><path d="M12 11.75v5.5M9.25 14.5h5.5"/></svg>';

  /* ---- session cart + back-in-stock notify (UX-study #8 / #18) ----
     Quantities live in sessionStorage so tiles, the header badge and the
     PDP stay in sync across category switches. */
  var CART_STORE = 'wmf.plp.cart', NOTIFY_STORE = 'wmf.plp.notify', WISH_STORE = 'wmf.plp.wish';
  function loadStore(key, fallback) {
    try { return JSON.parse(sessionStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  var CART = loadStore(CART_STORE, {});
  var NOTIFY = loadStore(NOTIFY_STORE, []);
  var WISH = loadStore(WISH_STORE, []);   // product ids on the wishlist (heart filled black)
  function saveStore(key, val) { try { sessionStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }
  function cartTotal() {
    return Object.keys(CART).reduce(function (s, k) { return s + CART[k]; }, 0);
  }
  function updateCartBadge() {
    var el = document.getElementById('cartCount'); if (!el) return;
    var n = cartTotal();
    el.textContent = n;
    el.hidden = !n;
  }
  /* No editorial tile inside the grid: the UX study found it interrupts
     browsing. Buying advice now lives in the content hub below the grid. */

  /* corner badge = the shop's real product label for the selected variant;
     sale-flagged variants show the Sale badge ahead of any other label */
  function badgeFor(v) {
    if (isSale(v)) return '<span class="badge badge--sale">' + t('Sale') + '</span>';
    var label = (v.label || '').split(',')[0].trim();
    if (!label) return '';
    var cls = label === 'SALE' ? ' badge--sale' : label === 'NEW' ? ' badge--new' : '';
    var text = label.charAt(0) + label.slice(1).toLowerCase();
    return '<span class="badge' + cls + '">' + esc(t(text)) + '</span>';
  }

  /* info labels on the image: cooking technique / coating; max two so they
     fit a 2-column mobile tile. Set size is left off: the product name already
     says it. Cooktops have their own line at the foot of the tile. */
  function infoLabels(p, v) {
    var out = [];
    ['technique', 'surface'].forEach(function (key) {
      var val = p[key];
      if (!val) return;
      (Array.isArray(val) ? val : [val]).forEach(function (x) { out.push('<span class="label">' + esc(t(x)) + '</span>'); });
    });
    return out.slice(0, 2).join('');
  }

  function cardPriceState(p, v) {
    if (/^bundle-/.test(v.sku)) return 'Bundle';
    if (isSale(v)) return 'Reduction';
    if ((COUNTRY === 'NL' || COUNTRY === 'ES') && v.msrp > v.price) return 'RRP';
    return 'Standard';
  }
  function cardPriceHTML(p, v) {
    var state = cardPriceState(p, v), comparison = '';
    if (state === 'Reduction') {
      var basis = v.lowest30 || v.msrp;
      var reduction = v.price < 100 ? Math.floor((1 - v.price / basis) * 100) + '%' : eur(basis - v.price);
      comparison = '<div class="card-reference"><span>' + t('Last lowest price:') + '</span><span>' + eur(basis) + '</span><span class="card-reduction">−' + reduction + '</span></div>';
    } else if (state === 'RRP') {
      comparison = '<div class="card-reference"><span>' + t('RRP:') + '</span><span>' + eur(v.msrp) + '</span></div>';
    } else if (state === 'Bundle' && v.msrp > v.price) {
      var save = v.msrp - v.price;
      comparison = '<div class="card-reference"><span>' + t('Bought individually:') + ' ' + eur(v.msrp) + '</span><span class="card-saving">' + t('You save %s (%p)').replace('%s', eur(save)).replace('%p', Math.floor(save / v.msrp * 100) + '%') + '</span></div>';
    }
    return '<div class="card-price" data-price="' + state + '"><span class="price' + (state === 'Reduction' ? ' sale' : '') + '">' + eur(v.price) + '</span><span class="card-vat">' + t('VAT included, plus shipping') + '</span>' + comparison + '</div>';
  }
  function cardRatingHTML(p) {
    if (p.rating == null) return '<div class="card-rating" aria-hidden="true"></div>';
    var stars = '';
    for (var i = 0; i < 5; i++) {
      var fill = Math.max(0, Math.min(1, p.rating - i)) * 100;
      stars += '<span class="card-star"><img src="assets/plp/star-empty.svg" alt="" width="14" height="14"><span style="width:' + fill + '%"><img src="assets/plp/star-full.svg" alt="" width="14" height="14"></span></span>';
    }
    return '<div class="card-rating" aria-label="' + p.rating.toFixed(1) + ' / 5"><span class="card-stars" aria-hidden="true">' + stars + '</span><span class="rating-count">' + p.rating.toFixed(1) + ' (' + p.reviews + ')</span></div>';
  }
  /* Cooktop line at the foot of the tile (UX-study key finding): hob icon +
     short text; hover, focus or tap opens the list of cooktops the product
     works on, induction first. Only compatible cooktops are listed (no ticks
     or crosses), so it renders straight from the product cooktop field (PIM). */
  var ALL_HOBS = ['Induction', 'Gas', 'Electric', 'Glass ceramic'];
  var ICON_HOB = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="2.75" y="2.75" width="18.5" height="18.5"/><circle cx="8" cy="8" r="2.75"/><circle cx="16.25" cy="8.25" r="2"/><circle cx="7.75" cy="16.25" r="2"/><circle cx="16" cy="16" r="2.75"/></svg>';
  function hobOrder(a, b) {
    var ia = ALL_HOBS.indexOf(a), ib = ALL_HOBS.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  }
  function cardHobHTML(p) {
    var c = (p.cooktop || []).slice().sort(hobOrder);
    if (!c.length) return '';
    var induction = c.indexOf('Induction') >= 0;
    var all = ALL_HOBS.every(function (h) { return c.indexOf(h) >= 0; });
    var label = !induction ? t('Not for induction') : all ? t('All cooktops') : c.map(function (h) { return t(h); }).join(', ');
    var rows = c.map(function (h) { return '<li>' + esc(t(h)) + '</li>'; }).join('');
    var id = 'hob-' + p.id;
    return '<div class="card-hob' + (induction ? '' : ' no-induction') + '">' +
      '<button type="button" class="card-hob-btn" aria-expanded="false" aria-controls="' + id + '">' + ICON_HOB + '<span>' + label + '</span></button>' +
      '<div class="hob-pop" id="' + id + '" role="region" aria-label="' + t('Suitable for') + '"><p class="hob-pop-title">' + t('Suitable for') + '</p><ul>' + rows + '</ul></div></div>';
  }

  var HEART = '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.1 5.3a4.9 4.9 0 0 0-6.9 0L12 6.5l-1.2-1.2a4.9 4.9 0 0 0-6.9 6.9l1.2 1.2L12 20.3l6.9-6.9 1.2-1.2a4.9 4.9 0 0 0 0-6.9Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  function wishBtnHTML(p) {
    var on = WISH.indexOf(p.id) >= 0;
    return '<button class="round card-wishlist" aria-pressed="' + on + '" aria-label="' + t(on ? 'Remove from wishlist' : 'Add to wishlist') + '">' + HEART + '</button>';
  }
  /* Award / test seal: at most ONE per tile (the first in PIM order — test
     results before design awards), on a white plate bottom-right of the image.
     Seal artwork is too small to read on a tile, so the plate is a button: hover,
     focus or tap opens the details (name, issuer, detail, year) with a link to
     the PDP; on phones the details open as a sheet at the foot of the screen,
     clear of the image swipe. */
  function sealArt(a) {
    if (a.img) return '<img src="' + a.img + '" alt="">';
    return '<svg viewBox="0 0 60 72" aria-hidden="true"><rect x=".5" y=".5" width="59" height="71" fill="#fff" stroke="#1c1c1c"/>' +
      '<rect x="0" y="0" width="60" height="16" fill="#1c1c1c"/><text x="30" y="12" text-anchor="middle" fill="#fff" font-size="11" font-weight="700" font-family="Arial,sans-serif">TEST</text>' +
      '<text x="30" y="27" text-anchor="middle" font-size="6.5" font-family="Arial,sans-serif" fill="#1c1c1c">' + esc(t('SAMPLE')) + '</text>' +
      '<text x="30" y="47" text-anchor="middle" font-size="18" font-weight="700" font-family="Arial,sans-serif" fill="#1c1c1c">' + esc(LANG === 'de' ? String(a.grade).replace('.', ',') : a.grade) + '</text>' +
      '<text x="30" y="57" text-anchor="middle" font-size="7.5" font-weight="700" font-family="Arial,sans-serif" fill="#1c1c1c">' + esc(t(a.verdict).toUpperCase()) + '</text>' +
      '<text x="30" y="67" text-anchor="middle" font-size="6" font-family="Arial,sans-serif" fill="#1c1c1c">' + esc(a.issue || a.year) + '</text></svg>';
  }
  function cardAwardHTML(p) {
    var list = p.awards || [];
    if (!list.length) return '';
    var a = list[0], id = 'award-' + p.id, more = list.length - 1;
    var name = a.kind === 'test' ? t('Test result: %v (%g)').replace('%v', t(a.verdict)).replace('%g', LANG === 'de' ? String(a.grade).replace('.', ',') : a.grade) : a.name;
    return '<div class="card-award">' +
      '<button type="button" class="award-btn" aria-expanded="false" aria-controls="' + id + '" aria-label="' + esc(name + ' – ' + t('details')) + '">' + sealArt(a) + '</button>' +
      '<div class="award-pop" id="' + id + '" role="region" aria-label="' + esc(name) + '">' +
        '<button type="button" class="award-close" aria-label="' + t('Close') + '">×</button>' +
        '<div class="award-pop-seal" aria-hidden="true">' + sealArt(a) + '</div>' +
        '<div class="award-pop-text"><p class="award-pop-title">' + esc(name) + '</p>' +
          '<p>' + esc(t(a.detail)) + ' · ' + esc(a.issue || a.year) + '</p><p class="award-pop-issuer">' + esc(t('Awarded by')) + ' ' + esc(t(a.issuer)) + '</p>' +
          '<a class="award-pop-link" href="product.html?id=' + p.id + '#awards">' + (more ? t('+%n more on the product page').replace('%n', more) : t('More on the product page')) + '</a>' +
          (a.sample ? '<p class="award-pop-note">' + t('Prototype: sample award data') + '</p>' : '') +
        '</div></div></div>';
  }
  function cardHTML(p) {
    var v = variantOf(p), labels = infoLabels(p, v), pdpHref = 'product.html?id=' + p.id;
    var swatches = p.variants.map(function (vv, i) {
      var sel = i === (p._sel == null ? p.default : p._sel);
      return '<button type="button" class="swatch' + (sel ? ' sel' : '') + (vv.stock ? '' : ' oos') + '" data-i="' + i + '" aria-pressed="' + sel + '"' +
        (vv.stock ? '' : ' title="' + t('Out of stock') + '"') + '>' + esc(t(vv.size)) + '</button>';
    }).join('');
    /* colour variants as small image swatches; the product's own colour is
       outlined, tapping another swaps the tile. Options sit on their own row
       under the label; fitOptRows() hides what doesn't fit behind "+N more". */
    var MORE = '<a class="card-more" href="' + pdpHref + '" hidden></a>';
    var colorRow = '';
    if (p.colors && p.colors.length) {
      var colorSw = p.colors.map(function (c, i) {
        var sel = i === (p.defaultColor || 0);
        return '<span class="card-swatch' + (sel ? ' sel' : '') + (c.stock === false ? ' oos' : '') +
          '" data-sku="' + esc(c.sku) + '" title="' + esc(c.name) + '"><img src="' + img(c.sku) + '" alt="' + esc(c.name) + '"></span>';
      }).join('');
      colorRow = '<div class="card-opts card-colors"><span class="lbl">' + t('Color:') + '</span><div class="card-opt-row">' + colorSw + MORE + '</div></div>';
    }
    var alertOn = NOTIFY.indexOf(v.sku) >= 0;
    return '<article class="card card--plp" data-id="' + p.id + '" data-availability="' + (v.stock ? 'In stock' : 'Out of stock') + '">' +
      '<div class="card-media' + (p.awards && p.awards.length ? ' has-award' : '') + '"><div class="media-track">' +
        '<img class="pan" src="' + img(v.sku) + '" alt="' + esc(p.brand + ' ' + nameOf(p)) + '" loading="lazy">' +
        '<img class="pan-inuse" src="assets/inuse.jpg" alt="" aria-hidden="true"></div>' + badgeFor(v) +
        '<a class="card-link" href="' + pdpHref + '" aria-label="' + esc(p.brand + ' ' + nameOf(p)) + '"></a>' +
        '<div class="card-actions">' +
        (v.stock ? '<button class="round add-bag" aria-label="' + t('Add to basket') + '">' + BAG_ADD +
          ((CART[p.id] || 0) ? '<span class="cart-count">' + CART[p.id] + '</span>' : '') + '</button>' : '') +
        wishBtnHTML(p) + '</div>' +
        (labels ? '<div class="card-labels">' + labels + '</div>' : '') + cardAwardHTML(p) + '</div>' +
      '<div class="media-scrub" aria-hidden="true"><span></span></div>' +
      '<div class="card-body"><span class="card-eyebrow">' + esc(p.series || p.brand) + '</span>' +
        '<h3 class="card-name"><a href="' + pdpHref + '">' + esc(nameOf(p)) + '</a></h3>' + cardRatingHTML(p) + cardPriceHTML(p, v) +
        (p.variants.length > 1 && p.sizes.length > 1 ? '<div class="card-opts card-sizes"><span class="lbl">' + t('Size Variants:') + '</span><div class="card-opt-row">' + swatches + MORE + '</div></div>' : '') + colorRow +
        (!v.stock ? '<div class="card-availability"><span class="card-oos"><span class="dot" aria-hidden="true"></span>' + t('Out of stock') + '</span><button class="text-link notify-link" type="button">' + t(alertOn ? 'Notification activated' : 'Notify me') + '</button></div>' : '') +
        cardHobHTML(p) +
      '</div></article>';
  }

  /* ---- natural-language search aids ----
     Shoppers type "pan for cooking steak", not "intense searing". Filler words
     are dropped and intent words map onto the catalog's real attributes, so a
     phrase still lands on a sensible set. Both languages share the maps. */
  var STOPWORDS = {
    a: 1, an: 1, the: 1, for: 1, to: 1, in: 1, of: 1, on: 1, at: 1, and: 1, with: 1,
    my: 1, me: 1, i: 1, us: 1, our: 1, your: 1, is: 1, are: 1, best: 1, good: 1, great: 1,
    want: 1, need: 1, looking: 1, cook: 1, cooking: 1, home: 1, use: 1, using: 1, what: 1, which: 1,
    /* German fillers */
    der: 1, die: 1, das: 1, ein: 1, eine: 1, einen: 1, für: 1, zum: 1, zur: 1, mit: 1, und: 1,
    beste: 1, bester: 1, besten: 1, ich: 1, kochen: 1, grosse: 1, große: 1
  };
  var byTechnique = function (name) { return function (p) { return p.technique === name; }; };
  var gentleFor = function (p) { return p.technique === 'Gentle Frying' || p.surface === 'Non-stick' || p.surface === 'Ceramic'; };
  /* a set covers a big household too, and sets carry no size of their own */
  var bigFor = function (p) { return p.type === 'Set' || p.sizes.some(function (s) { return /^(28|32|36)/.test(s); }); };
  var smallFor = function (p) { return p.sizes.some(function (s) { return /^(18|20)/.test(s); }); };
  var occasionIs = function (name) { return function (p) { return (p.occasion || []).indexOf(name) >= 0; }; };
  var INTENT = {
    steak: byTechnique('Intense Searing'), steaks: byTechnique('Intense Searing'),
    sear: byTechnique('Intense Searing'), searing: byTechnique('Intense Searing'),
    browning: byTechnique('Intense Searing'), crust: byTechnique('Intense Searing'),
    braten: byTechnique('Intense Searing'), anbraten: byTechnique('Intense Searing'),
    egg: gentleFor, eggs: gentleFor, omelette: gentleFor, omelet: gentleFor,
    pancake: gentleFor, pancakes: gentleFor, crepe: gentleFor, crepes: gentleFor,
    fish: gentleFor, delicate: gentleFor, ei: gentleFor, eier: gentleFor, fisch: gentleFor,
    family: bigFor, large: bigFor, big: bigFor, party: bigFor, guests: bigFor,
    familie: bigFor, gross: bigFor, groß: bigFor,
    small: smallFor, single: smallFor, compact: smallFor, klein: smallFor,
    gift: occasionIs('Gifting'), gifts: occasionIs('Gifting'), present: occasionIs('Gifting'),
    geschenk: occasionIs('Gifting'),
    everyday: occasionIs('Everyday'), daily: occasionIs('Everyday'), alltag: occasionIs('Everyday')
  };

  /* Name/series matches rank above matches found only in the (real) product
     description or an intent attribute — both tiers keep their existing order. */
  function matchProducts(q, pool) {
    var raw = q.toLowerCase().replace(/[?!.,]/g, ' ').split(/\s+/).filter(Boolean);
    var toks = raw.filter(function (w) { return !STOPWORDS[w]; });
    if (!toks.length) toks = raw;                     // query was all filler
    var src = pool || DATA.products;
    if (!toks.length) return src.slice();
    var inHay = function (p, tok) { return (p._hay || p.search).indexOf(tok) >= 0; };
    var inDesc = function (p, tok) {
      return inHay(p, tok) || (p._desc && p._desc.indexOf(tok) >= 0) ||
        (INTENT[tok] ? INTENT[tok](p) : false);
    };
    var byName = [], byDesc = [];
    src.forEach(function (p) {
      if (toks.every(function (t) { return inHay(p, t); })) byName.push(p);
      else if (toks.every(function (t) { return inDesc(p, t); })) byDesc.push(p);
    });
    return byName.concat(byDesc);
  }

  /* short snippet of the description around the first matched token */
  function descSnippet(p, q) {
    if (!descOf(p) || !p._desc) return null;
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    var tok = null, pos = -1;
    for (var i = 0; i < toks.length; i++) {
      var at = p._desc.indexOf(toks[i]);
      if (at >= 0 && (pos < 0 || at < pos)) { pos = at; tok = toks[i]; }
    }
    if (pos < 0) return null;
    var full = descOf(p);
    var start = Math.max(0, pos - 34);
    var end = Math.min(full.length, pos + tok.length + 44);
    var frag = full.slice(start, end).replace(/^\S*\s/, '').replace(/\s\S*$/, '');
    return (start > 0 ? '…' : '') + hi(frag, tok) + (end < full.length ? '…' : '');
  }

  function currentList() {
    var list = searchQ ? matchProducts(searchQ, LIST) : LIST;
    return list.filter(passFacets);
  }

  /* popular category tiles for the no-results state (real pages, real photos) */
  var NR_CATS = [
    { label: 'Pans',        href: 'pans.html',                                        sku: '3201113557' },
    { label: 'Frying Pans', href: 'frying-pans.html',                                 sku: '3201000358' },
    { label: 'Pan Sets',    href: 'pans.html?q=' + encodeURIComponent('fry pan set'), sku: '3201000530' },
    { label: 'Woks',        href: 'pans.html?q=wok',                                  sku: '3201001442' }
  ];

  function noResultsHTML() {
    if (!searchQ) return '<div class="no-results">' + t('No pans match the selected filters. Try removing one.') + '</div>';
    return '<div class="no-results">' +
      '<div class="nr-ico"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg></div>' +
      '<p class="nr-title">' + t('No results for “%s”').replace('%s', esc(searchQ)) + '</p>' +
      '<p class="nr-copy">' + t('Check your spelling or try a more general term. Here are some popular searches.') + '</p>' +
      '<div class="search-chips">' + TRENDING.slice(0, 4).map(chipHTML).join('') + '</div>' +
      '<p class="search-section-title">' + t('Popular categories') + '</p>' +
      '<div class="nr-cats">' + NR_CATS.map(function (c) {
        return '<a class="subcat" href="' + c.href + '"><span class="subcat-thumb"><img src="' + img(c.sku) + '" alt=""></span>' +
          '<span class="subcat-label">' + esc(t(c.label)) + '</span></a>';
      }).join('') + '</div></div>';
  }

  /* the results head replaces the category page head while searching */
  function updateSearchHead(count) {
    var el = document.getElementById('searchHead'); if (!el) return;
    if (!searchQ) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="search-head">' +
      '<p class="sh-eyebrow">' + t('Search results') + '</p>' +
      '<h1>' + (count === 1 ? t('%n result for %q') : t('%n results for %q'))
        .replace('%n', count).replace('%q', '<b>“' + esc(searchQ) + '”</b>') + '</h1>' +
      '<div class="sh-actions"><button class="sh-clear" data-sh-clear>' + t('Clear search') + '</button></div></div>';
  }

  /* Variant rows on tiles: one line only. Hide options from the end (never
     the selected one) until the row fits, and say how many are hidden in a
     "+N more" link to the PDP. Runs after every render and on resize. */
  /* cooktop popup: CSS shows it on hover/focus; a tap or Enter pins it open */
  /* award details: same pattern; × or a tap elsewhere closes */
  function closeAwards(except) {
    document.querySelectorAll('.card-award.open').forEach(function (h) {
      if (h !== except) { h.classList.remove('open'); h.querySelector('.award-btn').setAttribute('aria-expanded', 'false'); }
    });
  }
  document.addEventListener('click', function (e) {
    var ab = e.target.closest && e.target.closest('.award-btn');
    var inPop = e.target.closest && e.target.closest('.award-pop');
    if (e.target.closest && e.target.closest('.award-close')) {
      var w = e.target.closest('.card-award'); closeAwards(); w.querySelector('.award-btn').focus(); return;
    }
    if (!inPop) closeAwards(ab ? ab.parentNode : null);
    if (ab) {
      e.preventDefault();
      var isOpen = ab.parentNode.classList.toggle('open');
      ab.setAttribute('aria-expanded', isOpen);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAwards(); });
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.card-hob-btn');
    document.querySelectorAll('.card-hob.open').forEach(function (h) {
      if (!btn || h !== btn.parentNode) { h.classList.remove('open'); h.querySelector('.card-hob-btn').setAttribute('aria-expanded', 'false'); }
    });
    if (btn) {
      var open = btn.parentNode.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.card-hob.open').forEach(function (h) { h.classList.remove('open'); h.querySelector('.card-hob-btn').setAttribute('aria-expanded', 'false'); });
  });

  /* Variant rows on the tile: at most OPT_MAX options per row (desktop 5,
     mobile 4), the selected one always among them; the rest sit behind a
     "+N more" link to the PDP. If a row is still too wide for the tile
     (narrow columns), more unselected options fold into the link. */
  var OPT_MAX = { desktop: 5, mobile: 4 };
  function optMax() { return window.innerWidth <= 900 ? OPT_MAX.mobile : OPT_MAX.desktop; }
  function fitOptRows(root) {
    var max = optMax();
    (root || document).querySelectorAll('.card-opt-row').forEach(function (row) {
      var more = row.querySelector('.card-more');
      var items = [].slice.call(row.children).filter(function (el) { return el !== more; });
      items.forEach(function (el) { el.hidden = false; });
      if (!more) return;
      more.hidden = true;
      var sel = items.filter(function (el) { return el.classList.contains('sel'); })[0];
      var keep = items.slice(0, max);
      if (sel && keep.indexOf(sel) < 0) keep[max - 1] = sel;
      var n = 0;
      items.forEach(function (el) { if (keep.indexOf(el) < 0) { el.hidden = true; n++; } });
      var label = function () {
        more.hidden = !n;
        more.textContent = t('+%n more').replace('%n', n);
        more.setAttribute('aria-label', t('%n more options').replace('%n', n));
      };
      label();
      var hideable = keep.filter(function (el) { return el !== sel; }).reverse(), i = 0;
      while (row.scrollWidth > row.clientWidth + 1 && i < hideable.length) {
        hideable[i].hidden = true; n++; i++; label();
      }
    });
  }
  var fitTimer;
  window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(function () { fitOptRows(); }, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitOptRows(); });

  /* Campaign row. Marketing banners never sit in the grid by default (UX
     study: they interrupt browsing). A campaign set for the category in the
     CMS gets a full-width row of its own after the second product row, on
     every viewport. Not while searching. Preview: add ?campaign=1 to the URL.
     Placeholder copy and image. */
  var CAMPAIGN = /[?&]campaign=1\b/.test(location.search) ? {
    // example from the live wmf.com pans PLP (Black Week, Nov 2026)
    title: 'Up to 40%* off selected highlights', cta: 'Save now',
    href: 'https://www.wmf.com/de/de/angebote/black-friday-my-wmf.html',
    img: 'assets/hub/campaign-blackweek-desktop.jpg', imgMobile: 'assets/hub/campaign-blackweek-mobile.jpg',
    alt: 'Black Week offers: up to 40% off*'
  } : null;
  function gridCols() { return grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1 : 1; }
  var PHONE_MQ = '(max-width: 560px)';
  function campaignHTML(c) {
    return '<a class="grid-banner" href="' + esc(c.href) + '">' +
      '<picture><source media="' + PHONE_MQ + '" srcset="' + esc(c.imgMobile) + '"><img src="' + esc(c.img) + '" alt="' + esc(t(c.alt)) + '" loading="lazy"></picture>' +
      '<span class="grid-banner-copy"><span class="grid-banner-title">' + esc(t(c.title)) + '</span><span class="grid-banner-cta">' + esc(t(c.cta)) + '</span></span></a>';
  }
  /* where the campaign tile goes: desktop/tablet = one tile in the 4th slot
     (as on the live PLP); phones = a full-width row after the 2nd row */
  function bannerIndex() { return window.matchMedia(PHONE_MQ).matches ? gridCols() * 2 : 3; }
  var bannerAt = -1;
  window.addEventListener('resize', function () { if (CAMPAIGN && DATA && bannerIndex() !== bannerAt) renderGrid(); });

  /* Phones (≤560 px): one-/two-column switch in the toolbar, same tile in
     both. Two columns by default; the choice is kept for the session. */
  var COLS_KEY = 'wmf.plp.cols';
  var ICON_COLS1 = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  var ICON_COLS2 = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><rect x="2.75" y="3" width="6" height="14" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="11.25" y="3" width="6" height="14" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  function setCols(n, save) {
    // keep the first tile on screen in place, so switching doesn't lose the shopper's spot
    var anchor = null, offset = 0;
    var tb = document.querySelector('.toolbar'), top = tb ? tb.getBoundingClientRect().bottom : 0;
    if (save && grid) {
      var cards = grid.querySelectorAll('.card');
      for (var i = 0; i < cards.length; i++) {
        var r = cards[i].getBoundingClientRect();
        if (r.bottom > top + 40) { anchor = cards[i]; offset = r.top; break; }
      }
    }
    document.body.classList.toggle('grid-1', n === 1);
    document.querySelectorAll('.view-toggle button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.getAttribute('data-cols') === n)); });
    if (save) { try { sessionStorage.setItem(COLS_KEY, String(n)); } catch (e) {} }
    if (grid && DATA) { if (CAMPAIGN && bannerIndex() !== bannerAt) renderGrid(); else fitOptRows(grid); }
    if (anchor) {
      var same = anchor.isConnected ? anchor : grid.querySelector('.card[data-id="' + anchor.getAttribute('data-id') + '"]');
      if (same) window.scrollBy(0, same.getBoundingClientRect().top - Math.max(offset, top + 12));
    }
  }
  (function () {
    var right = document.querySelector('.toolbar-right');
    if (!right || !grid) return;
    var box = document.createElement('div');
    box.className = 'view-toggle';
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', t('Products per row'));
    box.innerHTML = '<button type="button" data-cols="1" aria-pressed="false" aria-label="' + t('One per row') + '">' + ICON_COLS1 + '</button>' +
      '<button type="button" data-cols="2" aria-pressed="true" aria-label="' + t('Two per row') + '">' + ICON_COLS2 + '</button>';
    right.insertBefore(box, right.querySelector('.sort'));
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cols]');
      if (b) setCols(+b.getAttribute('data-cols'), true);
    });
    var saved = null;
    try { saved = sessionStorage.getItem(COLS_KEY); } catch (e) {}
    setCols(saved === '1' ? 1 : 2, false);
  })();

  function renderGrid() {
    if (!grid) return;
    var list = currentList();
    var cards = list.slice(0, shown).map(cardHTML);
    bannerAt = bannerIndex();
    if (CAMPAIGN && !searchQ && cards.length > bannerAt) cards.splice(bannerAt, 0, campaignHTML(CAMPAIGN));
    grid.innerHTML = cards.length ? cards.join('') : noResultsHTML();
    fitOptRows(grid);
    // zero results: strip the page down to the message and its escape routes
    document.body.classList.toggle('searching-empty', !!searchQ && list.length === 0);
    updateSearchHead(list.length);
    if (showMoreRow) {
      showMoreRow.style.display = list.length ? '' : 'none';
      var smCount = document.getElementById('showMoreCount');
      if (smCount) smCount.textContent = t('%v of %t results').replace('%v', Math.min(shown, list.length)).replace('%t', list.length);
      if (showMoreBtn) showMoreBtn.style.display = list.length > shown ? '' : 'none';
    }
    if (productCountEl) {
      // while searching, the results head above carries the count
      productCountEl.textContent = searchQ ? '' : (list.length === 1 ? t('%n Product') : t('%n Products')).replace('%n', list.length);
    }
    var applyBtn = document.getElementById('drawerApplyBtn');
    if (applyBtn) applyBtn.textContent = (list.length === 1 ? t('Show %n product') : t('Show %n products')).replace('%n', list.length);
    renderFacets();   // option counts follow the current search + selections
  }

  function cardProduct(el) {
    var card = el.closest('.card'); if (!card) return null;
    var p = DATA.products.find(function (x) { return x.id === card.getAttribute('data-id'); });
    return p ? { card: card, p: p } : null;
  }

  /* Native dialogs trap focus and return it to the initiating control.
     This static usability prototype saves SKU activation only, never email. */
  function bindDialogDismiss(dialog) {
    dialog.addEventListener('click', function (e) {
      var r = dialog.getBoundingClientRect();
      if (e.target.closest('[data-dialog-close]') || (e.target === dialog &&
          (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom))) dialog.close();
    });
    dialog.addEventListener('close', function () { document.body.classList.remove('plp-dialog-open'); });
  }
  function openNotifyPop(card, p, trigger) {
    var v = variantOf(p), dialog = document.createElement('dialog');
    dialog.className = 'stock-dialog';
    dialog.setAttribute('aria-labelledby', 'stockDialogTitle');
    dialog.innerHTML = '<div class="stock-dialog-head"><h2 id="stockDialogTitle">' + t('Back-in-stock notification') + '</h2><button type="button" class="dialog-close" data-dialog-close aria-label="' + t('Close') + '">×</button></div>' +
      '<p>' + t('Leave your email and we’ll let you know when your selected pan is back in stock.') + '</p>' +
      '<div class="stock-dialog-product"><img src="' + img(v.sku) + '" alt="" width="72" height="72"><div><p>' + esc(nameOf(p)) + '</p><span>' + esc(t(v.size)) + '</span></div></div>' +
      '<form class="stock-form" novalidate><label for="stockEmail">' + t('Email address') + '</label><input id="stockEmail" name="email" type="email" autocomplete="email" placeholder="you@example.com" required aria-describedby="stockEmailError"><p class="stock-email-error" id="stockEmailError" role="alert" hidden>' + t('Please enter a valid email address.') + '</p>' +
        /* legal copy and newsletter opt-in as on the live wmf.com form (name
           fields left out on purpose); wording to be confirmed by Legal */
        '<p class="stock-legal">' + t('If the product is not back in stock within 3 months, your request is deleted automatically. The price valid when you order applies.') + '</p>' +
        '<p class="stock-legal">' + t('By signing up, I accept the %t and %p.').replace('%t', '<a href="https://www.wmf.com/de/de/rechtliches/agb.html" target="_blank" rel="noopener">' + t('terms and conditions') + '</a>').replace('%p', '<a href="https://www.wmf.com/de/de/rechtliches/datenschutzerklaerung.html" target="_blank" rel="noopener">' + t('privacy policy') + '</a>') + '</p>' +
        '<label class="stock-optin"><input type="checkbox" name="newsletter"><span><strong>' + t('Receive the WMF newsletter') + '</strong>' + t('I consent to WMF creating personal profiles from my personal data, purchase and usage behaviour, and sending me personalised offers and a newsletter about products and special promotions by email, and using this data for advertising on social media (e.g. Facebook). I can revoke this consent at any time.') + '</span></label>' +
        '<button class="dialog-primary" type="submit">' + t('Notify me') + '</button></form>' +
      '<p class="prototype-note">' + t('Prototype preview — no email is sent.') + '</p>';
    document.body.appendChild(dialog);
    bindDialogDismiss(dialog);
    dialog.addEventListener('close', function () {
      dialog.remove();
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    });
    var input = dialog.querySelector('input'), error = dialog.querySelector('.stock-email-error');
    input.addEventListener('input', function () { input.removeAttribute('aria-invalid'); error.hidden = true; });
    dialog.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault(); input.value = input.value.trim();
      if (!input.checkValidity()) { input.setAttribute('aria-invalid', 'true'); error.hidden = false; input.focus(); return; }
      if (NOTIFY.indexOf(v.sku) < 0) NOTIFY.push(v.sku);
      saveStore(NOTIFY_STORE, NOTIFY);
      trigger.textContent = t('Notification activated');
      dialog.querySelector('#stockDialogTitle').textContent = t('Notification activated');
      dialog.querySelector('form').remove();
      dialog.querySelector('p').textContent = t('We’ll let you know when this product and size are available again.');
      dialog.insertAdjacentHTML('beforeend', '<button type="button" class="dialog-primary" data-dialog-close>' + t('Continue shopping') + '</button>');
      dialog.querySelector('.dialog-primary').focus();
    });
    document.body.classList.add('plp-dialog-open');
    dialog.showModal();
    input.focus();
  }
  if (grid) {
    // mobile tile gallery: keep each card's progress bar in sync with its
    // swipe position (scroll doesn't bubble — capture catches it once for all)
    grid.addEventListener('scroll', function (e) {
      var tk = e.target;
      if (!tk.classList || !tk.classList.contains('media-track')) return;
      var card = tk.closest('.card'); if (!card) return;
      var thumb = card.querySelector('.media-scrub span'); if (!thumb) return;
      thumb.style.transform = 'translateX(' + (tk.scrollLeft / tk.clientWidth * 100) + '%)';
    }, true);
  }
  document.addEventListener('click', function (e) {
      // phones: tap on the swipeable image row opens the PDP (a swipe fires no click)
      var trk = e.target.closest && e.target.closest('.card-media .media-track');
      if (trk && window.matchMedia('(max-width: 900px)').matches) {
        var lk = trk.parentNode.querySelector('.card-link');
        if (lk) { location.href = lk.getAttribute('href'); return; }
      }
      var chip = e.target.closest('.search-chip[data-q]');
      if (chip && grid && grid.contains(chip)) { submitSearch(chip.getAttribute('data-q')); return; }
      var bag = e.target.closest('.add-bag');
      if (bag) {
        var hitB = cardProduct(bag); if (!hitB) return;
        CART[hitB.p.id] = (CART[hitB.p.id] || 0) + 1;
        saveStore(CART_STORE, CART); updateCartBadge();
        hitB.card.outerHTML = cardHTML(hitB.p);
        var updatedBag = document.querySelector('.card[data-id="' + hitB.p.id + '"] .add-bag');
        if (updatedBag) updatedBag.focus({ preventScroll: true });
        var vB = variantOf(hitB.p);
        cartToast({ name: hitB.p.brand + ' ' + nameOf(hitB.p), img: img(vB.sku), detail: vB.size && hitB.p.sizes.length > 1 ? t(vB.size) : '' });
        return;
      }
      var notify = e.target.closest('.notify-link');
      if (notify) {
        var hitN = cardProduct(notify); if (hitN) openNotifyPop(hitN.card, hitN.p, notify);
        return;
      }
      var wish = e.target.closest('.card-wishlist');
      if (wish) {
        var hitW = cardProduct(wish); if (!hitW) return;
        var onW = WISH.indexOf(hitW.p.id) < 0;
        setWish(hitW.p.id, onW);
        if (onW) wishToast(hitW.p.id, { name: hitW.p.brand + ' ' + nameOf(hitW.p), img: img(variantOf(hitW.p).sku) });
        else closeToast();
        return;
      }
      // colour swatch: colours are sibling products on the live shop — swap the tile
      var cw = e.target.closest('.card-swatch[data-sku]');
      if (cw) {
        var hitC = cardProduct(cw); if (!hitC) return;
        var sib = DATA.products.find(function (x) { return x.variants.some(function (vv) { return vv.sku === cw.dataset.sku; }); });
        if (sib && sib !== hitC.p) { hitC.card.outerHTML = cardHTML(sib); fitOptRows(grid); }
        return;
      }
      var sw = e.target.closest('.swatch'); if (!sw) return;
      var hit = cardProduct(sw); if (!hit) return;
      hit.p._sel = parseInt(sw.dataset.i, 10);
      hit.card.outerHTML = cardHTML(hit.p);
      fitOptRows(grid);
      var updated = document.querySelector('.card[data-id="' + hit.p.id + '"] .swatch.sel');
      if (updated) updated.focus({ preventScroll: true });
  });
  if (showMoreBtn) showMoreBtn.addEventListener('click', function () { shown += PAGE_SIZE; renderGrid(); });

  function setSearch(q, skipScroll) {
    searchQ = (q || '').trim(); shown = PAGE_SIZE;
    var url = new URL(location.href);
    if (searchQ) url.searchParams.set('q', searchQ); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
    document.body.classList.toggle('searching', !!searchQ);   // category content only in category mode
    renderGrid();
    updateHeaderSearch();
    if (!skipScroll) window.scrollTo({ top: 0, behavior: searchQ ? 'auto' : 'smooth' });
  }

  /* ============================================================
     SEARCH OVERLAY  (UX ported from the search prototype;
     completions, categories and products all come from the catalog)
     ============================================================ */
  /* a mix of how people actually search: natural-language needs first, then
     product/brand shorthand (the natural ones lean on STOPWORDS + INTENT) */
  var TRENDING = [
    'Pan for cooking steak',
    'Pan for a large family',
    'Best pan for eggs',
    'Gift for a home cook',
    'Profi Resist fry pan',
    'Fry pan set',
    'Wok'
  ];
  var recent = [];
  try { recent = JSON.parse(sessionStorage.getItem('wmf_recent') || '[]'); } catch (e) {}
  function saveRecent() { try { sessionStorage.setItem('wmf_recent', JSON.stringify(recent)); } catch (e) {} }

  var ICO = {
    clock:  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    trend:  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17 9 11l4 4 8-8"/><path d="M17 7h4v4"/></svg>',
    insert: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M17 17 7 7"/><path d="M7 13V7h6"/></svg>',
    grid:   '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    chev:   '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
    search: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    arrow:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>'
  };

  /* search aids derived from the real catalog after it loads */
  var VOCAB = [];        // query completions (real product vocabulary)
  var SEARCH_CATS = [];  // category suggestions with real counts

  function buildSearchAids() {
    var set = {};
    var add = function (s) { s = String(s || '').toLowerCase().trim(); if (s.length > 2) set[s] = 1; };
    DATA.products.forEach(function (p) {
      p._desc = (descOf(p) || '').toLowerCase();   // searchable copy of the real PDP description
      p._hay = (p.search + ' ' + (p.name_de || '')).toLowerCase();   // both languages searchable
      add(p.series);
      add(p.brand + ' ' + p.series);
      var m = nameOf(p).toLowerCase().match(/(deep fry pan|fry pan set|fry pan|frypan|grill pan|serving pan|roasting pan|wok|bratpfannen-set|bratpfanne|stielpfanne|grillpfanne|servierpfanne)/);
      if (m) { add(m[1]); add(p.series + ' ' + m[1]); }
    });
    VOCAB = Object.keys(set).sort();
    var count = function (c) { return DATA.products.filter(function (p) { return p.cats && (c in p.cats); }).length; };
    SEARCH_CATS = [
      { label: 'Pans',        href: 'pans.html',        count: count('pans'),        keys: 'pans pan cookware pot' },
      { label: 'Frying Pans', href: 'frying-pans.html', count: count('frying-pans'), keys: 'frying pans fry pan frypan' }
    ];
  }

  function openSearch() {
    var o = document.getElementById('searchOverlay'); if (!o) return;
    o.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    var i = document.getElementById('searchInput');
    if (i) i.value = searchQ;
    renderSuggest(searchQ);
    setTimeout(function () { if (i) { i.focus(); i.select(); } }, 40);
  }
  function closeSearch() {
    var o = document.getElementById('searchOverlay'); if (!o) return;
    o.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
  }
  window.openSearch = openSearch; window.closeSearch = closeSearch;

  /* bold the part of `text` that matches `q` (all parts escaped) */
  function hi(text, q) {
    var i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0 || !q) return esc(text);
    return esc(text.slice(0, i)) + '<b>' + esc(text.slice(i, i + q.length)) + '</b>' + esc(text.slice(i + q.length));
  }

  function recentRow(r) {
    return '<div class="s-row" data-q="' + esc(r) + '"><span class="s-ico">' + ICO.clock + '</span>' +
      '<span class="s-label">' + esc(r) + '</span>' +
      '<button class="s-remove" data-remove="' + esc(r) + '" aria-label="Remove ' + esc(r) + '">' + I.xs + '</button></div>';
  }
  function trendRow(term) {
    var q = t(term);
    return '<div class="s-row" data-q="' + esc(q) + '"><span class="s-ico">' + ICO.trend + '</span>' +
      '<span class="s-label">' + esc(q) + '</span></div>';
  }
  function completionRow(c, q) {
    return '<div class="s-row" data-q="' + esc(c) + '"><span class="s-ico">' + ICO.search + '</span>' +
      '<span class="s-label">' + hi(c, q) + '</span><span class="s-end">' + ICO.insert + '</span></div>';
  }
  function catRow(c, q) {
    return '<a class="s-row" href="' + c.href + '"><span class="s-ico">' + ICO.grid + '</span>' +
      '<span class="s-label">' + hi(t(c.label), q) + '<span class="s-sub">' + t('Category · %n products').replace('%n', c.count) + '</span></span>' +
      '<span class="s-end">' + ICO.chev + '</span></a>';
  }
  function productRow(p, q) {
    var v = p.variants[p.default] || p.variants[0];
    var from = Math.min.apply(null, p.variants.map(function (x) { return x.price; }));
    var meta = esc(p.variants.length > 1
      ? (p.sizes.length > 1
          ? t('%n sizes · from %p').replace('%n', p.sizes.length).replace('%p', eur(from))
          : t('%n options · from %p').replace('%n', p.variants.length).replace('%p', eur(from)))
      : t(v.size));
    // when the hit came from the description, show the matched text instead
    if (q) {
      var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
      var nameHit = toks.every(function (tok) { return (p._hay || p.search).indexOf(tok) >= 0; });
      if (!nameHit) { var snip = descSnippet(p, q); if (snip) meta = snip; }
    }
    // product suggestions link straight to the PDP
    return '<a class="s-row" href="product.html?id=' + p.id + '">' +
      '<img class="s-thumb" src="' + img(v.sku) + '" alt="">' +
      '<span class="s-label">' + esc(p.brand + ' ' + nameOf(p)) + '<span class="s-sub">' + meta + '</span></span>' +
      '<span class="s-price">' + eur(v.price) + '</span></a>';
  }
  function chipHTML(term) { var q = t(term); return '<button class="search-chip" data-q="' + esc(q) + '">' + esc(q) + '</button>'; }

  /* popular categories on the empty state — real destinations only */
  var POPULAR_CATS = [
    { label: 'Pans', href: 'pans.html' },
    { label: 'Frying Pans', href: 'frying-pans.html' },
    { label: 'Pan Sets', href: 'pans.html?q=' + encodeURIComponent('fry pan set') },
    { label: 'Woks', href: 'pans.html?q=wok' },
    { label: 'Fusiontec', href: 'pans.html?q=fusiontec' }
  ];

  function renderSuggest(q) {
    var body = document.getElementById('searchBody'); if (!body) return;
    q = (q || '').trim();
    if (!q) {
      var html = '';
      if (recent.length) {
        html += '<div class="search-section-head"><p class="search-section-title">' + t('Recent searches') + '</p>' +
          '<button class="search-clear-recents" data-clear-recents>' + t('Clear all') + '</button></div>' +
          recent.map(recentRow).join('');
      } else {
        // trending only until the shopper has a history — recents beat trending (#13)
        html += '<div class="search-section-head"><p class="search-section-title">' + t('Trending searches') + '</p></div>' +
          TRENDING.map(trendRow).join('');
      }
      html += '<div class="search-section-head"><p class="search-section-title">' + t('Popular categories') + '</p></div>' +
        '<div class="search-chips">' + POPULAR_CATS.map(function (c) {
          return '<a class="search-chip" href="' + c.href + '">' + esc(t(c.label)) + '</a>';
        }).join('') + '</div>';
      body.innerHTML = html;
      return;
    }
    var ql = q.toLowerCase();
    var completions = VOCAB.filter(function (v) { return v.indexOf(ql) >= 0 && v !== ql; }).slice(0, 4);
    var cats = SEARCH_CATS.filter(function (c) { return (c.label + ' ' + c.keys).toLowerCase().indexOf(ql) >= 0; }).slice(0, 2);
    var all = matchProducts(q);
    var hits = all.slice(0, 4);
    var html = completions.map(function (c) { return completionRow(c, q); }).join('');
    if (cats.length)  html += (html ? '<div class="s-divider"></div>' : '') + cats.map(function (c) { return catRow(c, q); }).join('');
    if (hits.length) {
      // labelled + counted, and a sideways-scrolling row on mobile so results
      // stay visible above the open keyboard (#13)
      html += (html ? '<div class="s-divider"></div>' : '') +
        '<div class="search-section-head"><p class="search-section-title">' + t('Top results') + '</p>' +
        '<span class="s-count">' + t('%v of %t results').replace('%v', hits.length).replace('%t', all.length) + '</span></div>' +
        '<div class="s-products">' + hits.map(function (p) { return productRow(p, q); }).join('') + '</div>';
    }
    if (!html) html = '<div class="search-empty-note">' + t('No suggestions — press Enter to search.') + '</div>';
    html += '<button class="search-cta" data-q="' + esc(q) + '">' + t('See all results for “%s”').replace('%s', esc(q)) + ' ' + ICO.arrow + '</button>';
    body.innerHTML = html;
  }

  /* header search box mirrors the active query (search prototype pattern) */
  function updateHeaderSearch() {
    var box = document.getElementById('headerSearchbox'); if (!box) return;
    if (searchQ) {
      box.innerHTML = I.search + '<span class="hs-query">' + esc(searchQ) + '</span>' +
        '<span class="hs-clear" data-hs-clear role="button" aria-label="Clear search">' + I.xs + '</span>';
    } else {
      box.innerHTML = I.search + '<span class="hs-placeholder">' + t('Search') + '</span>';
    }
  }

  function submitSearch(q) {
    q = (q || '').trim(); if (!q) return;
    recent = [q].concat(recent.filter(function (r) { return r.toLowerCase() !== q.toLowerCase(); })).slice(0, 6);
    saveRecent();
    closeSearch();
    // home and PDP have no results grid — searching lands on the Pans PLP
    if (PAGE.kind === 'home' || PAGE.kind === 'pdp') { location.href = 'pans.html?q=' + encodeURIComponent(q); return; }
    var input = document.getElementById('searchInput'); if (input) input.value = q;
    setSearch(q);
    updateHeaderSearch();
  }

  function bindSearch() {
    var input = document.getElementById('searchInput');
    var body = document.getElementById('searchBody');
    if (!input) return;
    input.addEventListener('input', function () { renderSuggest(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') submitSearch(input.value);
      else if (e.key === 'Escape') closeSearch();
    });
    body.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-remove]');
      if (rm) {
        var label = rm.getAttribute('data-remove');
        recent = recent.filter(function (r) { return r !== label; });
        saveRecent(); renderSuggest(input.value);
        return;
      }
      if (e.target.closest('[data-clear-recents]')) {
        recent = []; saveRecent(); renderSuggest(input.value);
        return;
      }
      if (e.target.closest('a.s-row') || e.target.closest('a.search-chip')) return;  // real links navigate
      var el = e.target.closest('[data-q]'); if (!el) return;
      submitSearch(el.getAttribute('data-q'));
    });
  }

  /* ============================================================
     FACETS  (generated from the catalog; PIM groups dormant)
     ============================================================ */
  var afEl = document.getElementById('activeFilters');
  var afMobileEl = document.getElementById('activeFiltersMobile');
  var facetsEl = document.getElementById('facets');
  var FACETS = [];
  var selected = {};

  var PIM_FACETS = [
    { key: 'cooktop',   title: 'Cooktop type',      open: false },   /* UX-study #1 gap; live: from PIM */
    { key: 'material',  title: 'Material',          open: false },
    { key: 'technique', title: 'Cooking Technique', open: false },
    { key: 'surface',   title: 'Surface',           open: false },
    { key: 'occasion',  title: 'Occasion',          open: false }
  ];

  /* option ordering from the Figma rail (alphabetical otherwise) */
  var OPTION_ORDER = {
    cooktop:   ['Induction', 'Gas', 'Electric', 'Glass ceramic', 'Halogen'],
    material:  ['Stainless Steel 3-ply', 'Stainless Steel 1-ply', 'Fusiontec', 'Cast Aluminium', 'Cast Iron'],
    technique: ['Intense Searing', 'Gentle Frying', 'All Purpose'],
    surface:   ['Non-stick', 'Ceramic', 'Uncoated'],
    occasion:  ['Everyday', 'Gifting']
  };
  /* serving-size hints shown beside sizes (Figma) */
  var SIZE_HINTS = { '20 cm': '(1 – 2 people)', '24 cm': '(2 – 4 people)', '28 cm': '(4 – 6 people)' };

  function buildFacets() {
    var uniq = function (a) { return Array.from(new Set(a)); };
    var rank = function (s) { var m = s.match(/(\d+)/); var n = m ? +m[1] : 99; return /Set/.test(s) ? 100 + n : n; };
    var valuesOf = function (p, key) {
      var v = p[key];
      if (v === undefined || v === null || v === '') return [];
      return Array.isArray(v) ? v : [v];
    };
    var orderSort = function (key) {
      var pref = OPTION_ORDER[key] || [];
      return function (a, b) {
        var ia = pref.indexOf(a), ib = pref.indexOf(b);
        if (ia < 0 && ib < 0) return a < b ? -1 : 1;
        if (ia < 0) return 1; if (ib < 0) return -1;
        return ia - ib;
      };
    };
    var attrGroup = function (def) {
      var vals = uniq(LIST.reduce(function (a, p) { return a.concat(valuesOf(p, def.key)); }, [])).sort(orderSort(def.key));
      if (!vals.length) return null;
      // Keep the approved cooktop choices visible; counts use catalog values.
      if (def.key === 'cooktop' && vals.indexOf('Halogen') < 0) vals.push('Halogen');
      return { key: def.key, title: def.title, open: def.open, options: vals.map(function (v) {
        return { label: v, test: function (p) { return valuesOf(p, def.key).indexOf(v) >= 0; } }; }) };
    };
    var pim = {};
    PIM_FACETS.forEach(function (d) { pim[d.key] = attrGroup(d); });

    var sizes = uniq(LIST.reduce(function (a, p) { return a.concat(p.sizes); }, []))
                  .sort(function (a, b) { return rank(a) - rank(b); });
    var series = uniq(LIST.map(function (p) { return p.series; })).sort();
    /* Price = range slider + editable min/max fields (live-shop slider kept).
       Bounds come from the category's variant prices in whole euros; the one
       selection is stored as "lo-hi" so chips, Clear all and the saved
       filters handle it like any other option. */
    function priceGroup() {
      var prices = LIST.reduce(function (a, p) { return a.concat(p.variants.map(function (v) { return v.price; })); }, []);
      if (!prices.length) return null;
      return { key: 'price', title: 'Price', open: false, options: [],
        range: { min: Math.floor(Math.min.apply(null, prices)), max: Math.ceil(Math.max.apply(null, prices)) } };
    }

    /* Group order follows the approved Figma rail. */
    FACETS = [
      pim.material,
      { key: 'size', title: 'Size', open: false, options: sizes.map(function (s) {
        return { label: s, hint: SIZE_HINTS[s], test: function (p) { return p.sizes.indexOf(s) >= 0; } }; }) },
      pim.technique,
      pim.cooktop,
      priceGroup(),
      { key: 'series', title: 'Series', open: false, options: series.map(function (s) {
        return { label: s, test: function (p) { return p.series === s; } }; }) },
      { key: 'availability', title: 'Availability', open: false, options: [
        { label: 'In stock',     test: function (p) { return p.variants.some(function (v) { return v.stock; }); } },
        { label: 'Out of stock', test: function (p) { return p.variants.some(function (v) { return !v.stock; }); } } ] },
      pim.surface,
      pim.occasion
    ].filter(Boolean);
    FACETS.forEach(function (g) { selected[g.key] = selected[g.key] || []; });
  }

  function parseRange(v) { var m = /^(\d+)-(\d+)$/.exec(v || ''); return m ? [+m[1], +m[2]] : null; }
  function optionText(g, label) {
    var r = g.range && parseRange(label);
    return r ? eur0(r[0]) + ' – ' + eur0(r[1]) : t(label);
  }
  function priceRangeHTML(g) {
    var b = g.range, r = parseRange(selected[g.key][0]) || [b.min, b.max];
    var cur = LANG === 'de' ? '' : '<span aria-hidden="true">€</span>', suf = LANG === 'de' ? '<span aria-hidden="true">€</span>' : '';
    var slider = function (cls, val, lbl) {
      return '<input type="range" class="' + cls + '" min="' + b.min + '" max="' + b.max + '" step="1" value="' + val + '" aria-label="' + t(lbl) + '">';
    };
    var field = function (cls, val, lbl, short) {
      return '<label class="price-field">' + t(short) + '<span class="price-input">' + cur +
        '<input type="number" class="' + cls + '" inputmode="numeric" min="' + b.min + '" max="' + b.max + '" step="1" value="' + val + '" aria-label="' + t(lbl) + '">' + suf + '</span></label>';
    };
    return '<div class="price-range" data-key="' + g.key + '">' +
      '<div class="price-slider"><span class="price-fill"></span>' + slider('pr-lo', r[0], 'Minimum price') + slider('pr-hi', r[1], 'Maximum price') + '</div>' +
      '<div class="price-fields">' + field('pf-lo', r[0], 'Minimum price', 'Min') + '<span class="price-dash" aria-hidden="true">–</span>' + field('pf-hi', r[1], 'Maximum price', 'Max') + '</div></div>';
  }
  /* move the slider thumbs, fields and track fill to lo/hi (no re-render) */
  function syncPriceUI(box, g, lo, hi) {
    var b = g.range, span = (b.max - b.min) || 1;
    box.querySelector('.pr-lo').value = lo; box.querySelector('.pr-hi').value = hi;
    var fl = box.querySelector('.pf-lo'), fh = box.querySelector('.pf-hi');
    if (document.activeElement !== fl) fl.value = lo;
    if (document.activeElement !== fh) fh.value = hi;
    var fill = box.querySelector('.price-fill');
    fill.style.left = ((lo - b.min) / span * 100) + '%';
    fill.style.right = ((b.max - hi) / span * 100) + '%';
  }
  function syncPriceFromState(box, g) {
    var r = parseRange(selected[g.key][0]) || [g.range.min, g.range.max];
    syncPriceUI(box, g, r[0], r[1]);
  }
  function setPrice(g, lo, hi) {
    var b = g.range;
    lo = Math.max(b.min, Math.min(b.max, Math.round(lo))); hi = Math.max(b.min, Math.min(b.max, Math.round(hi)));
    if (lo > hi) { var x = lo; lo = hi; hi = x; }        // typed the wrong way round: swap
    selected[g.key] = (lo <= b.min && hi >= b.max) ? [] : [lo + '-' + hi];
    applyFilters();
  }

  /* groups with many options collapse to the first few (selected ones stay visible) */
  var FACET_LIMIT = 6;
  var facetsExpanded = {};
  function renderFacets() {
    if (!facetsEl) return;
    // counts re-render the rail on every filter change — keep open groups open
    var openNow = {};
    facetsEl.querySelectorAll('.filter-group.open').forEach(function (fg) {
      openNow[fg.getAttribute('data-key')] = true;
    });
    var html = FACETS.map(function (g) {
      if (g.range) {
        return '<div class="filter-group' + (g.open || openNow[g.key] ? ' open' : '') + '" data-key="' + g.key + '">' +
          '<button class="filter-head">' + esc(t(g.title)) + ' <span class="filter-toggle"></span></button>' +
          '<div class="filter-body">' + priceRangeHTML(g) + '</div></div>';
      }
      var base = groupBase(g);
      var over = g.options.length > FACET_LIMIT;
      var showAll = !over || facetsExpanded[g.key];
      var rows = g.options.map(function (o, i) {
        var on = selected[g.key].indexOf(o.label) >= 0;
        if (!showAll && i >= FACET_LIMIT && !on) return '';
        var n = base.filter(o.test).length;
        /* no results with the other selections: stays listed, but disabled
           (a selected value is never disabled, so it can always be cleared) */
        var off = !n && !on;
        return '<label class="facet' + (off ? ' facet--off' : '') + '"><input type="checkbox" data-key="' + g.key + '" value="' + esc(o.label) + '"' +
          (on ? ' checked' : '') + (off ? ' disabled' : '') + '><span class="box"></span><span class="facet-label">' + esc(t(o.label)) +
          (o.hint ? ' <span class="facet-hint">' + esc(t(o.hint)) + '</span>' : '') +
          ' <span class="facet-count">(' + n + ')</span></span></label>';
      }).join('');
      var more = '';
      if (over) {
        var hidden = g.options.filter(function (o, i) {
          return i >= FACET_LIMIT && selected[g.key].indexOf(o.label) < 0;
        }).length;
        more = '<button class="facet-more" data-more="' + g.key + '">' +
          (showAll ? t('Show less') : t('Show more (+%n)').replace('%n', hidden)) + '</button>';
      }
      return '<div class="filter-group' + (g.open || openNow[g.key] ? ' open' : '') + '" data-key="' + g.key + '">' +
        '<button class="filter-head">' + esc(t(g.title)) + ' <span class="filter-toggle"></span></button>' +
        '<div class="filter-body">' + rows + more + '</div></div>';
    });
    // first render writes everything; later renders swap the checkbox groups
    // only and leave the price controls in place (keeps focus while typing)
    if (facetsEl.children.length !== FACETS.length) facetsEl.innerHTML = html.join('');
    else FACETS.forEach(function (g, i) {
      var el = facetsEl.children[i];
      if (g.range && el.getAttribute('data-key') === g.key) return;
      el.outerHTML = html[i];
    });
    FACETS.forEach(function (g) {
      if (!g.range) return;
      var box = facetsEl.querySelector('.price-range[data-key="' + g.key + '"]');
      if (box) syncPriceFromState(box, g);
    });
  }

  function passGroup(g, p) {
    var chosen = selected[g.key];
    if (!chosen || !chosen.length) return true;
    if (g.range) {
      var r = parseRange(chosen[0]); if (!r) return true;
      return p.variants.some(function (v) { return v.price >= r[0] && v.price <= r[1]; });
    }
    return g.options.some(function (o) { return chosen.indexOf(o.label) >= 0 && o.test(p); });
  }
  function passFacets(p) {
    return FACETS.every(function (g) { return passGroup(g, p); });
  }
  /* expected result count for an option: what selecting it would return,
     given the search and every OTHER group's selections (options within a
     group are OR'ed, so the own group is left out of the base) */
  function groupBase(g) {
    var base = searchQ ? matchProducts(searchQ, LIST) : LIST;
    return base.filter(function (p) {
      return FACETS.every(function (g2) { return g2 === g || passGroup(g2, p); });
    });
  }

  function chipsHTML() {
    var chips = [];
    FACETS.forEach(function (g) {
      selected[g.key].forEach(function (label) {
        chips.push('<span class="chip">' + esc(optionText(g, label)) +
          '<button aria-label="Remove ' + esc(optionText(g, label)) + '" data-key="' + g.key + '" data-label="' + esc(label) + '">' + I.xs + '</button></span>');
      });
    });
    return chips;
  }

  function renderChips() {
    var chips = chipsHTML();
    [afEl, afMobileEl].forEach(function (el) {
      if (!el) return;
      if (!chips.length) { el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      var head = el === afEl
        ? '<div class="af-head"><span class="af-title">' + t('Active filters') + '</span><button class="af-clear" data-af-clear>' + t('Clear all') + '</button></div>'
        : '';
      el.innerHTML = head + chips.join('');
    });
  }

  /* ---- quick filters: curated shortcut chips for the most-used facets ----
     Each entry points at an existing rail facet (key + option label) so a chip
     and its rail checkbox stay in sync through the same `selected` state.
     Labels and order follow the approved results toolbar. */
  var quickFiltersEl = document.getElementById('quickFilters');
  var QUICK_FILTERS = [
    { key: 'cooktop', label: 'Induction' },
    { key: 'technique', label: 'Intense Searing', text: t('Intense searing') },
    { key: 'technique', label: 'Gentle Frying', text: t('Gentle frying') },
    { key: 'size', label: '28 cm' },
    { key: 'availability', label: 'In stock' }
  ];

  function qfOption(qf) {
    var g = FACETS.filter(function (x) { return x.key === qf.key; })[0];
    if (!g) return null;
    return g.options.filter(function (o) { return o.label === qf.label; })[0] || null;
  }

  function renderQuickFilters() {
    if (!quickFiltersEl) return;
    quickFiltersEl.innerHTML = QUICK_FILTERS.map(function (qf) {
      var o = qfOption(qf);
      if (!o) return '';                                   // option not in this catalog — skip
      var on = (selected[qf.key] || []).indexOf(qf.label) >= 0;
      var text = qf.text || t(qf.label);
      var g = FACETS.filter(function (x) { return x.key === qf.key; })[0];
      var off = !on && !groupBase(g).filter(o.test).length;   // would show nothing: disabled, like the facet
      return '<button class="qf-chip' + (on ? ' is-active' : '') + '" type="button"' + (off ? ' disabled' : '') +
        ' data-key="' + qf.key + '" data-label="' + esc(qf.label) + '" aria-pressed="' + on + '">' +
        '<span class="qf-text">' + esc(text) + '</span>' +
        (on ? '<span class="qf-x" aria-hidden="true">' + I.xs + '</span>' : '') +
        '</button>';
    }).join('') + (Object.keys(selected).some(function (key) { return selected[key].length; }) ? '<button class="qf-chip" type="button" data-af-clear>' + t('Clear all') + '</button>' : '');
    updateHScrolls();   // chip widths changed — refresh arrow visibility
  }

  /* ---- horizontal scroll arrows (category tiles + quick filters) ----
     Wraps a scroller and adds prev/next paging buttons, shown (mobile,
     via CSS) only for the directions with off-screen content. */
  var HS_UPDATERS = [];
  function updateHScrolls() { HS_UPDATERS.forEach(function (f) { f(); }); }
  function setupHScroll(scroller, mod, progress) {
    if (!scroller || scroller._hs) return;
    var wrap = document.createElement('div');
    wrap.className = 'hscroll' + (mod ? ' hscroll--' + mod : '');
    scroller.parentNode.insertBefore(wrap, scroller);
    wrap.appendChild(scroller);
    // DS "Slider" indicator (Variant=default): 2 px black bar on a light track
    var bar = null;
    if (progress) {
      var track = document.createElement('div');
      track.className = 'ds-progress'; track.setAttribute('aria-hidden', 'true');
      track.innerHTML = '<span></span>';
      wrap.parentNode.insertBefore(track, wrap.nextSibling);
      bar = track;
    }
    [-1, 1].forEach(function (dir) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hscroll-arrow hscroll-arrow--' + (dir < 0 ? 'prev' : 'next');
      b.setAttribute('aria-label', t(dir < 0 ? 'Scroll left' : 'Scroll right'));
      // same chevron as the DS carousel button (and the review slider)
      b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
      b.addEventListener('click', function () {
        scroller.scrollBy({ left: dir * Math.round(scroller.clientWidth * 0.7), behavior: 'smooth' });
      });
      wrap.appendChild(b);
    });
    var update = function () {
      var max = scroller.scrollWidth - scroller.clientWidth;
      var hasPrev = scroller.scrollLeft > 2, hasNext = max > 4 && scroller.scrollLeft < max - 2;
      wrap.classList.toggle('has-prev', hasPrev);
      wrap.classList.toggle('has-next', hasNext);
      // DS sliders: once the row overflows both arrows show; the one at the end is disabled (as the live product sliders and the review slider)
      wrap.classList.toggle('is-scrollable', max > 4);
      wrap.querySelector('.hscroll-arrow--prev').disabled = !hasPrev;
      wrap.querySelector('.hscroll-arrow--next').disabled = !hasNext;
      if (bar) {
        bar.hidden = max <= 4;
        var w = scroller.clientWidth / scroller.scrollWidth;
        var span = bar.firstChild;
        span.style.width = (w * 100) + '%';
        span.style.left = (max > 0 ? scroller.scrollLeft / max * (1 - w) * 100 : 0) + '%';
      }
    };
    scroller.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    scroller._hs = update;
    HS_UPDATERS.push(update);
    update();
  }

  /* ---- Category story (brand module) ----
     One content block per top-level category (pans, later pots, knives
     ...), shared by the category page, its sub-categories (frying pans,
     woks ...) and every PDP in it. In the shop this is a CMS block keyed
     by category. Copy follows the brand book: the cookware promise as
     the headline, and the brand pillars (German tradition, metal crafting,
     iconic design) as the three points. Media: an ambient, muted film with
     a 16:9 desktop cut and a 9:16 mobile cut (the format wmf.com already
     uses on its Meisterwerke pages), with a poster for each. It plays only
     while on screen, never for reduced motion or data saver, and always
     has a pause button. Prototype film is cut from WMF's Fusiontec / Tim
     Raue awareness film (wmf.com/media/wmf_upload/videos/), standing in
     until a pan film exists. */
  // Placeholder: the brand awareness page is still to be made.
  var STORY_CTA = { label: 'Learn more about WMF', href: '#brand-page' };
  var STORIES = {
    'pans': {
      title: 'Inspired by professionals. Designed for home.',
      lead: 'WMF pans bring the quality of professional kitchen standards into your home, in a pure, minimal design. Uncoated, non-stick or ceramic: there is a pan for every way you cook.',
      media: { film: 'assets/story/pans', alt: 'A chef and his team cooking with WMF cookware in a professional kitchen' },
      proof: [
        { term: 'German tradition since 1853', text: 'For more than 170 years, we have joined our traditions with new ideas.' },
        { term: 'Metal crafting with Cromargan®', text: 'Most of our pans are crafted from Cromargan® high-quality stainless steel, a WMF trademark since 1930.' },
        { term: 'Design thought through in every detail', text: 'Authentic to metal and clean in line, so a pan is as much at home on the table as on the stove.' }
      ]
    }
  };
  // sub-categories show their parent category's story
  var STORY_PARENT = { 'frying-pans': 'pans' };
  var STORY_ICON = {
    pause: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>',
    play: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
  };
  function renderStory(el, opts) {
    var key = el.getAttribute('data-story');
    if (!STORIES[key] && STORY_PARENT[key]) key = STORY_PARENT[key];
    var s = STORIES[key];
    if (!s) { el.remove(); return; }
    var ctx = (opts && opts.context) || 'plp';
    var cta = s.cta || STORY_CTA;
    var id = 'story-' + key + '-title';
    var film = s.media.film;
    el.className = 'cat-story cat-story--' + ctx;
    el.setAttribute('aria-labelledby', id);
    el.innerHTML =
      '<div class="cat-story-stage">' +
        '<video class="cat-story-media" muted loop playsinline preload="none" aria-hidden="true"></video>' +
        '<div class="cat-story-copy">' +
          '<h2 class="cat-story-title" id="' + id + '">' + esc(t(s.title)) + '</h2>' +
          '<p class="cat-story-lead">' + esc(t(s.lead)) + '</p>' +
          '<a class="cat-story-cta" href="' + esc(cta.href) + '"' + (cta.external ? ' target="_blank" rel="noopener"' : '') + '>' + esc(t(cta.label)) + '</a>' +
        '</div>' +
        '<button class="cat-story-toggle" type="button" hidden></button>' +
        '<ul class="cat-story-proof">' + s.proof.map(function (pr) {
          return '<li><strong>' + esc(t(pr.term)) + '</strong><span>' + esc(t(pr.text)) + '</span></li>';
        }).join('') + '</ul>' +
      '</div>';

    // film: pick the cut for the viewport, play only while visible
    var video = el.querySelector('video');
    var btn = el.querySelector('.cat-story-toggle');
    var mq = window.matchMedia('(max-width: 700px)');
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !!(navigator.connection && navigator.connection.saveData);
    var userPaused = calm, visible = false;
    var setSrc = function () {
      var cut = mq.matches ? '-9x16' : '-16x9';
      if (video.getAttribute('data-cut') === cut) return;
      video.setAttribute('data-cut', cut);
      video.poster = film + cut + '.jpg';
      video.src = film + cut + '.mp4';
      if (visible && !userPaused) video.play().catch(function () {});
    };
    var setBtn = function () {
      var playing = !video.paused;
      btn.innerHTML = playing ? STORY_ICON.pause : STORY_ICON.play;
      btn.setAttribute('aria-label', t(playing ? 'Pause film' : 'Play film'));
    };
    setSrc();
    if (mq.addEventListener) mq.addEventListener('change', setSrc);
    btn.hidden = false;
    btn.addEventListener('click', function () {
      if (video.paused) { userPaused = false; video.play().catch(function () {}); }
      else { userPaused = true; video.pause(); }
    });
    video.addEventListener('play', setBtn);
    video.addEventListener('pause', setBtn);
    setBtn();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !userPaused) video.play().catch(function () {});
        else if (!visible) video.pause();
      }, { threshold: 0.35 }).observe(video);
    }
    setupStoryBleed(el);
  }
  // Grow on scroll: bleed the module to the window edges, then open the clip
  // from the page column to full width as the stage scrolls into view.
  function setupStoryBleed(el) {
    var stage = el.querySelector('.cat-story-stage');
    var par = el.parentElement;
    if (!stage || !par || !window.CSS || !CSS.supports('clip-path', 'inset(1px)')) return;
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var raf = 0;
    var measure = function () {
      var pr = par.getBoundingClientRect(), cs = getComputedStyle(par);
      var cw = document.documentElement.clientWidth;
      var gl = Math.max(0, pr.left + parseFloat(cs.paddingLeft));
      var gr = Math.max(0, cw - (pr.right - parseFloat(cs.paddingRight)));
      // start a little inside the page column so the growth reads on any width
      var start = cw * (cw <= 700 ? 0.1 : 0.16);
      var sl = Math.max(gl, start), sr = Math.max(gr, start);
      el.style.setProperty('--story-gl', gl + 'px');
      el.style.setProperty('--story-gr', gr + 'px');
      el.style.setProperty('--story-sl', sl.toFixed(1) + 'px');
      el.style.setProperty('--story-sr', sr.toFixed(1) + 'px');
      el.classList.add('is-bleed');
      // top/bottom inset that keeps the frame's proportions while it grows
      el.style.setProperty('--story-iy', (stage.offsetHeight * (sl + sr) / (2 * cw)).toFixed(1) + 'px');
      update();
    };
    var update = function () {
      raf = 0;
      var p = 1;
      if (!calm.matches) {
        var vh = window.innerHeight, top = stage.getBoundingClientRect().top;
        p = Math.min(1, Math.max(0, (vh - top) / (vh * 0.75)));
        p = p * p * (3 - 2 * p);   // ease in and out
      }
      el.style.setProperty('--story-p', p.toFixed(4));
    };
    var onScroll = function () { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure);
    if (calm.addEventListener) calm.addEventListener('change', update);
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);
    measure();
  }
  function renderStories(opts) {
    document.querySelectorAll('[data-story]').forEach(function (el) { renderStory(el, opts); });
  }
  window.WMF_renderStories = renderStories;

  /* ---- filter persistence across category switches (UX-study #5) ----
     Selections are kept for the session and re-applied on the next PLP;
     only options that exist in that category's facets are restored. */
  var FILTER_STORE = 'wmf.plp.filters';
  function saveFilters() {
    try {
      var out = {};
      Object.keys(selected).forEach(function (k) { if (selected[k].length) out[k] = selected[k]; });
      sessionStorage.setItem(FILTER_STORE, JSON.stringify(out));
    } catch (e) { /* storage unavailable — filters simply don't persist */ }
  }
  function restoreFilters() {
    var saved;
    try { saved = JSON.parse(sessionStorage.getItem(FILTER_STORE) || '{}'); } catch (e) { return; }
    FACETS.forEach(function (g) {
      if (!saved[g.key] || !saved[g.key].length) return;
      if (g.range) {
        var r = parseRange(saved[g.key][0]); if (!r) return;
        var lo = Math.max(g.range.min, r[0]), hi = Math.min(g.range.max, r[1]);
        if (lo <= hi && (lo > g.range.min || hi < g.range.max)) { selected[g.key] = [lo + '-' + hi]; g.open = true; }
        return;
      }
      var ok = saved[g.key].filter(function (l) {
        return g.options.some(function (o) { return o.label === l; });
      });
      if (ok.length) { selected[g.key] = ok; g.open = true; }
    });
  }

  function applyFilters() { shown = PAGE_SIZE; saveFilters(); renderChips(); renderQuickFilters(); renderGrid(); }

  function bindFacets() {
    if (facetsEl) {
      facetsEl.addEventListener('click', function (e) {
        var more = e.target.closest('.facet-more'); if (!more) return;
        var key = more.getAttribute('data-more');
        facetsExpanded[key] = !facetsExpanded[key];
        var wasOpen = more.closest('.filter-group').classList.contains('open');
        renderFacets();
        if (wasOpen) {
          // keep the group open after the re-render
          facetsEl.querySelectorAll('.filter-group').forEach(function (fg) {
            var head = fg.querySelector('.facet-more');
            if (head && head.getAttribute('data-more') === key) fg.classList.add('open');
          });
        }
      });
      var priceCtx = function (el) {
        var box = el.closest('.price-range'); if (!box) return null;
        var g = FACETS.filter(function (x) { return x.key === box.getAttribute('data-key'); })[0];
        return g ? { box: box, g: g } : null;
      };
      // dragging: thumbs can't cross; fields + fill follow live, applied on release
      facetsEl.addEventListener('input', function (e) {
        if (e.target.type !== 'range') return;
        var c = priceCtx(e.target); if (!c) return;
        var lo = +c.box.querySelector('.pr-lo').value, hi = +c.box.querySelector('.pr-hi').value;
        if (lo > hi) { if (e.target.classList.contains('pr-lo')) lo = hi; else hi = lo; }
        syncPriceUI(c.box, c.g, lo, hi);
      });
      facetsEl.addEventListener('change', function (e) {
        var c = (e.target.type === 'range' || e.target.type === 'number') && priceCtx(e.target);
        if (!c) return;
        var lo = +c.box.querySelector(e.target.type === 'range' ? '.pr-lo' : '.pf-lo').value;
        var hi = +c.box.querySelector(e.target.type === 'range' ? '.pr-hi' : '.pf-hi').value;
        if (e.target.type === 'number' && e.target.value === '') { if (e.target.classList.contains('pf-lo')) lo = c.g.range.min; else hi = c.g.range.max; }
        setPrice(c.g, lo, hi);
        if (e.target.type === 'number') syncPriceFromState(c.box, c.g);
      });
      facetsEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && e.target.type === 'number') e.target.blur();
      });
      facetsEl.addEventListener('change', function (e) {
        var cb = e.target.closest('input[type="checkbox"]'); if (!cb) return;
        var arr = selected[cb.dataset.key]; if (!arr) return;
        var i = arr.indexOf(cb.value);
        if (cb.checked && i < 0) arr.push(cb.value);
        else if (!cb.checked && i >= 0) arr.splice(i, 1);
        applyFilters();
      });
    }
    if (quickFiltersEl) {
      quickFiltersEl.addEventListener('click', function (e) {
        var btn = e.target.closest('.qf-chip'); if (!btn) return;
        if (btn.hasAttribute('data-af-clear')) { Object.keys(selected).forEach(function (key) { selected[key] = []; }); applyFilters(); return; }
        var key = btn.getAttribute('data-key');
        var arr = selected[key]; if (!arr) return;
        var label = btn.getAttribute('data-label');
        var i = arr.indexOf(label);
        if (i >= 0) arr.splice(i, 1); else arr.push(label);
        applyFilters();     // re-renders chips, rail (checkbox + counts) and grid
      });
    }
    [afEl, afMobileEl].forEach(function (el) {
      if (!el) return;
      el.addEventListener('click', function (e) {
        var btn = e.target.closest('button'); if (!btn) return;
        if (btn.hasAttribute('data-af-clear')) {
          Object.keys(selected).forEach(function (k) { selected[k] = []; });
          applyFilters(); return;
        }
        var arr = selected[btn.dataset.key]; if (!arr) return;
        var i = arr.indexOf(btn.dataset.label);
        if (i >= 0) arr.splice(i, 1);
        applyFilters();
      });
    });
  }

  /* Pan Finder = Neocom Product Advisor in a modal. There is no pans advisor
     yet, so this is a static mock of its FIRST SCREEN, modelled on the live
     pots advisor (wmf.com/de/de/produkte/toepfe/topfberater.html: progress
     bar, step label, question, image option cards, price chip + "Weiter").
     On live this whole block is replaced by the Neocom embed:
       <div data-neocom-id="{pans advisor id}"></div>
       <script src="https://production.neocomapp.com/neocom.js?id=638e6fd0-cfcf-4e85-a9e1-ed5188bcfb33" async></script>
     In the mock, "Next" applies the matching Cooking Technique filter. */
  var FINDER_OPTIONS = [
    { value: 'All Purpose',    img: 'assets/pdp/adv-versatility.jpg', title: 'Allrounder',     text: 'For lots of different dishes and ideal for everyday use' },
    { value: 'Intense Searing', img: 'assets/inuse.jpg',           title: 'Searing',        text: 'For steak, crispy potatoes and a golden-brown crust' },
    { value: 'Gentle Frying',  img: 'assets/pdp/recipe-fish.jpg',  title: 'Gentle frying',  text: 'For fish, eggs and vegetables at moderate heat' }
  ];
  var ICON_TAG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V3h9l9 9-9 9-9-9Z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>';
  var ICON_PEN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 20 1-4L16 5l3 3L8 19l-4 1Z"/></svg>';
  var finderDialog;
  function renderFinder() {
    finderDialog.innerHTML = '<div class="stock-dialog-head"><h2 id="finderTitle">' + t('Pan Finder') + '</h2><button class="dialog-close" type="button" data-dialog-close aria-label="' + t('Close') + '">×</button></div>' +
      '<div class="nc">' +
        '<div class="nc-progress" aria-hidden="true"><span></span></div>' +
        '<div class="nc-body">' +
          '<p class="nc-step">' + t('Usage') + '</p>' +
          '<h3 class="nc-q" id="ncQ">' + t('Looking for an all-round pan, or one for something specific?') + '</h3>' +
          '<div class="nc-opts" role="radiogroup" aria-labelledby="ncQ">' +
            FINDER_OPTIONS.map(function (o) {
              return '<label class="nc-opt"><input type="radio" name="nc-use" value="' + esc(o.value) + '">' +
                '<span class="nc-img"><img src="' + o.img + '" alt="" loading="lazy"></span>' +
                '<span class="nc-txt"><strong>' + t(o.title) + '</strong><span>' + t(o.text) + '</span></span></label>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="nc-foot">' +
          '<span class="nc-chip"><i>' + ICON_TAG + '</i>' + t('Price') + ' 25 – 200 €<button type="button" aria-label="' + t('Change price range') + '">' + ICON_PEN + '</button></span>' +
          '<button class="nc-next" type="button" disabled>' + t('Next') + '</button>' +
        '</div>' +
      '</div>';
    var next = finderDialog.querySelector('.nc-next');
    finderDialog.querySelectorAll('input[name="nc-use"]').forEach(function (r) {
      r.addEventListener('change', function () { next.disabled = false; });
    });
    next.addEventListener('click', function () {
      var picked = finderDialog.querySelector('input[name="nc-use"]:checked');
      if (!picked) return;
      finderDialog.close(); showTechnique(picked.value);
    });
  }
  /* Show only one cooking technique and jump back up to the grid. Used by the
     Pan Finder mock and by the content hub's cooking-style cards. */
  function showTechnique(value) { showFilter('technique', [value]); }
  /* Clear all filters, set one group (one or more values) or several groups
     ({ material: [...], surface: [...] }), then jump to the grid. Used by the
     links in the hub's guide tables and tips. */
  function showFilter(group, values) {
    Object.keys(selected).forEach(function (key) { selected[key] = []; });
    if (typeof group === 'object') Object.keys(group).forEach(function (k) { selected[k] = [].concat(group[k]); });
    else selected[group] = [].concat(values);
    setSearch('', true); applyFilters();
    // scroll to the results wrapper, not the sticky toolbar (a stuck toolbar
    // already counts as "in view", which would leave you at the end of the grid)
    (document.querySelector('.plp-results') || document.querySelector('.toolbar')).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  window.hubFilter = showTechnique;
  window.hubShow = showFilter;

  /* Content hub: review quote slider (scroll-snap track, so touch swipes work;
     arrows step one quote, dots follow the scroll position) */
  (function setupHubQuotes() {
    var track = document.querySelector('.hub-quotes-track');
    if (!track) return;
    var dots = [].slice.call(document.querySelectorAll('.hub-dots span'));
    var arrows = [].slice.call(document.querySelectorAll('.hub-arrow'));
    arrows.forEach(function (b) {
      b.setAttribute('aria-label', t(b.getAttribute('data-dir') === '1' ? 'Next review' : 'Previous review'));
      b.addEventListener('click', function () {
        track.scrollBy({ left: Number(b.getAttribute('data-dir')) * track.clientWidth, behavior: 'smooth' });
      });
    });
    function sync() {
      var i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      dots.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      arrows[0].disabled = i <= 0;
      arrows[1].disabled = i >= dots.length - 1;
    }
    track.addEventListener('scroll', function () { window.requestAnimationFrame(sync); }, { passive: true });
    sync();
  })();
  /* Content hub: guide text collapsed behind "Read more" (text stays in the DOM) */
  (function setupHubGuide() {
    var btn = document.querySelector('.hub-more'), body = document.getElementById('hubGuideBody');
    if (!btn || !body) return;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open);
      body.classList.toggle('open', open);
      btn.textContent = t(open ? 'Read less' : 'Read more');
    });
  })();
  window.openFinder = function () {
    if (!finderDialog) {
      finderDialog = document.createElement('dialog'); finderDialog.className = 'finder-dialog';
      finderDialog.setAttribute('aria-labelledby', 'finderTitle'); document.body.appendChild(finderDialog); bindDialogDismiss(finderDialog);
    }
    renderFinder();
    document.body.classList.add('plp-dialog-open'); finderDialog.showModal();
  };
  window.closeFinder = function () { if (finderDialog) finderDialog.close(); };

  /* ---- filter drawer (mobile) / rail collapse (desktop) ---- */
  window.onFilterBtn = function () {
    if (window.matchMedia('(max-width: 900px)').matches) document.body.classList.add('filters-open');
    else document.body.classList.toggle('rail-collapsed');
  };
  window.closeFilterDrawer = function () { document.body.classList.remove('filters-open'); };

  /* ============================================================
     SORT — "Bestsellers" (default) puts the shop's BESTSELLER-labelled
     products first, then falls back to its own category ordering
     ============================================================ */
  function priceOf(p) { return variantOf(p).price; }
  function posOf(p) { return (p.cats && p.cats[PAGE.category]) || 999; }
  /* deepest discount across a product's flagged sale variants (0 = not on offer) */
  function discountOf(p) {
    return p.variants.reduce(function (best, v) {
      return isSale(v) ? Math.max(best, Math.round((1 - v.price / v.msrp) * 100)) : best;
    }, 0);
  }
  function sortProducts(mode) {
    if (mode === 'Price: low to high') LIST.sort(function (x, y) { return priceOf(x) - priceOf(y); });
    else if (mode === 'Price: high to low') LIST.sort(function (x, y) { return priceOf(y) - priceOf(x); });
    else if (mode === 'Top rated') LIST.sort(function (x, y) { return ((y.rating || 0) - (x.rating || 0)) || ((y.reviews || 0) - (x.reviews || 0)) || (posOf(x) - posOf(y)); });
    else if (mode === 'New in') LIST.sort(function (x, y) { return (isNew(y) - isNew(x)) || (posOf(x) - posOf(y)); });
    else if (mode === 'Offers') LIST.sort(function (x, y) { return (discountOf(y) - discountOf(x)) || (posOf(x) - posOf(y)); });
    else LIST.sort(function (x, y) { return (isBestseller(y) - isBestseller(x)) || (posOf(x) - posOf(y)); });
    shown = PAGE_SIZE; renderGrid();
  }

  /* ---- Wishlist: one store for tiles, PDP and the header count ---- */
  function updateWishBadge() {
    var el = document.getElementById('wishCount'); if (!el) return;
    el.textContent = WISH.length; el.hidden = !WISH.length;
    var a = el.parentNode; if (a) a.setAttribute('aria-label', t('Wishlist') + (WISH.length ? ' (' + WISH.length + ')' : ''));
  }
  function setWish(id, on) {
    var i = WISH.indexOf(id);
    if (on && i < 0) WISH.push(id); else if (!on && i >= 0) WISH.splice(i, 1);
    saveStore(WISH_STORE, WISH); updateWishBadge();
    document.querySelectorAll('.card[data-id="' + id + '"] .card-wishlist').forEach(function (b) {
      b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', t(on ? 'Remove from wishlist' : 'Add to wishlist'));
    });
    document.querySelectorAll('[data-wish-id="' + id + '"]').forEach(function (b) {
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', t(on ? 'Remove from wishlist' : 'Add to wishlist'));
    });
  }

  /* ---- Toast: confirms "added to cart" / "saved to wishlist" with a
     shortcut to the cart or wishlist (and Undo for the wishlist). Bottom
     right on desktop, bottom of the screen on phones. Polite live region,
     no focus move; closes after 5 s, paused while hovered or focused. ---- */
  var toastEl = null, toastTimer = null, TOAST_MS = 5000;
  function closeToast() {
    clearTimeout(toastTimer);
    if (toastEl) { toastEl.classList.remove('show'); toastEl.setAttribute('aria-hidden', 'true'); }
  }
  function armToast() { clearTimeout(toastTimer); toastTimer = setTimeout(closeToast, TOAST_MS); }
  function showToast(o) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
      ['mouseenter', 'focusin'].forEach(function (ev) { toastEl.addEventListener(ev, function () { clearTimeout(toastTimer); }); });
      toastEl.addEventListener('mouseleave', function () { if (!toastEl.contains(document.activeElement)) armToast(); });
      toastEl.addEventListener('focusout', function (e) { if (!toastEl.contains(e.relatedTarget)) armToast(); });
      toastEl.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeToast(); });
      toastEl.addEventListener('click', function (e) {
        if (e.target.closest('.toast-close')) { closeToast(); return; }
        var b = e.target.closest('[data-toast-act]');
        if (b && toastEl._acts && toastEl._acts[+b.getAttribute('data-toast-act')]) toastEl._acts[+b.getAttribute('data-toast-act')]();
      });
    }
    toastEl._acts = [];
    var acts = (o.actions || []).map(function (a, i) {
      if (a.href) return '<a class="toast-act" href="' + esc(a.href) + '">' + esc(a.label) + '</a>';
      toastEl._acts[i] = a.onClick;
      return '<button class="toast-act" type="button" data-toast-act="' + i + '">' + esc(a.label) + '</button>';
    }).join('');
    toastEl.innerHTML =
      (o.img ? '<img class="toast-img" src="' + esc(o.img) + '" alt="">' : '<span class="toast-ok" aria-hidden="true">✓</span>') +
      '<div class="toast-body"><p class="toast-msg">' + esc(o.msg) + '</p>' +
        (o.name ? '<p class="toast-name">' + esc(o.name) + (o.detail ? ' · ' + esc(o.detail) : '') + '</p>' : '') +
        (acts ? '<div class="toast-acts">' + acts + '</div>' : '') +
        (o.note ? '<p class="toast-note">' + o.note + '</p>' : '') +
      '</div>' +
      '<button class="toast-close" type="button" aria-label="' + t('Close') + '">×</button>';
    toastEl.removeAttribute('aria-hidden');
    toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
    armToast();
  }
  function cartToast(item) {
    showToast({ msg: t('Added to your cart'), name: item.name, detail: item.detail, img: item.img,
      actions: [{ label: t('View cart'), href: '#cart' }] });
  }
  function wishToast(id, item) {
    showToast({ msg: t('Saved to your wishlist'), name: item.name, img: item.img,
      actions: [{ label: t('View wishlist'), href: '#wishlist' }, { label: t('Undo'), onClick: function () {
        setWish(id, false);
        showToast({ msg: t('Removed from your wishlist'), name: item.name, img: item.img });
      } }],
      // guests only (the prototype has no sign-in): replaces the old flyout note
      note: t('Sign in to keep your wishlist on every device.') + ' <a href="#login">' + t('Sign in') + '</a>' });
  }

  /* ---- Data tables: tables with more than two columns stack on phones.
     Each value cell gets its column name as data-label, so CSS can show
     attribute | value pairs under the row heading. ---- */
  function labelTables(root) {
    (root || document).querySelectorAll('table.hub-table').forEach(function (tb) {
      var heads = Array.prototype.map.call(tb.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
      if (heads.length <= 2) { tb.classList.remove('hub-table--stack'); return; }
      tb.classList.add('hub-table--stack');
      tb.querySelectorAll('tbody tr').forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (cell, i) { if (cell.tagName === 'TD') cell.setAttribute('data-label', heads[i] || ''); });
      });
    });
  }

  /* ---- Long reviews: clamp to 5 lines (4 on phones) with an inline
     "Read more" / "Show less". The button only appears when the text is
     actually cut off; the full text stays in the page for SEO. ---- */
  function clampReviews(root) {
    (root || document).querySelectorAll('.review-text').forEach(function (el) {
      if (el._clampDone && !el.classList.contains('is-clamped')) return;   // expanded by the reader
      el.classList.add('is-clamped');
      // inside a closed accordion: measure once it becomes visible
      if (!el.clientHeight) {
        if (window.ResizeObserver && !el._clampRO) {
          el._clampRO = new ResizeObserver(function () {
            if (!el.clientHeight) return;
            el._clampRO.disconnect(); el._clampRO = null; clampReviews(el.parentNode);
          });
          el._clampRO.observe(el);
        }
        return;
      }
      var cut = el.scrollHeight > el.clientHeight + 2;
      var btn = el.nextElementSibling && el.nextElementSibling.classList.contains('review-more') ? el.nextElementSibling : null;
      if (cut && !btn) {
        btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'review-more'; btn.setAttribute('aria-expanded', 'false');
        btn.textContent = t('Read more');
        btn.addEventListener('click', function () {
          var open = el.classList.toggle('is-clamped') === false;
          btn.setAttribute('aria-expanded', String(open));
          btn.textContent = t(open ? 'Show less' : 'Read more');
        });
        el.parentNode.insertBefore(btn, el.nextSibling);
      } else if (!cut && btn) { btn.remove(); el.classList.remove('is-clamped'); }
      el._clampDone = true;
    });
  }
  var clampTimer;
  window.addEventListener('resize', function () { clearTimeout(clampTimer); clampTimer = setTimeout(function () { clampReviews(); }, 150); });
  window.WMFUI = { labelTables: labelTables, clampReviews: clampReviews, cartToast: cartToast, wishToast: wishToast, setWish: setWish, isWished: function (id) { return WISH.indexOf(id) >= 0; }, closeToast: closeToast };

  /* ============================================================
     BOOT
     ============================================================ */
  document.addEventListener('DOMContentLoaded', function () {
    // menu data drives the header; render the chrome as soon as it arrives
    fetch('assets/menu.json')
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (m) {
        if (m && m.nav) MENU = m;
        renderChrome();
        updateCartBadge();
        updateWishBadge();
        updateHeaderSearch();
        bindSearch();
      });
    translatePage();
    bindChrome();
    bindFacets();

    // paging arrows for the horizontally scrolling rows (mobile)
    setupHScroll(document.querySelector('.catnav-track'), 'cats');
    // DS slider (arrows on desktop, swipe + progress bar on phones) for every
    // editorial card row: chooser teasers, surface tips and recipes
    setupHScroll(document.querySelector('.hub-teasers'), 'slider', true);
    setupHScroll(document.querySelector('.hub-benefits'), 'slider', true);
    setupHScroll(document.querySelector('.hub-recipe-row'), 'recipes hscroll--slider', true);
    labelTables();
    clampReviews();
    var toolbar = document.querySelector('.toolbar');
    if (toolbar) {
      var setToolbarHeight = function () { document.documentElement.style.setProperty('--plp-toolbar-height', toolbar.offsetHeight + 'px'); };
      new ResizeObserver(setToolbarHeight).observe(toolbar); setToolbarHeight();
    }
    window.addEventListener('load', updateHScrolls);   // tile images change row width

    // FAQ accordions (frying-pans page only)
    document.querySelectorAll('.faq-q').forEach(function (b) {
      b.addEventListener('click', function () { b.closest('.faq-item').classList.toggle('open'); });
    });
    // filter group open/close (delegated — groups render from the catalog)
    document.addEventListener('click', function (e) {
      var fh = e.target.closest('.filter-head');
      if (fh) fh.closest('.filter-group').classList.toggle('open');
    });
    // close filter drawer on scrim tap
    document.addEventListener('click', function (e) {
      if (document.body.classList.contains('filters-open') &&
          !e.target.closest('.filters') && !e.target.closest('.filter-open-btn')) {
        document.body.classList.remove('filters-open');
      }
    });

    fetch('assets/catalog.json?v=20261130a')
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        DATA = d;
        buildSearchAids();
        if (PAGE.kind === 'home') return;
        if (PAGE.kind === 'pdp') {
          // product.html renders itself from the catalog (assets/pdp.js)
          if (window.renderPDP) window.renderPDP({ data: DATA, cardHTML: cardHTML, eur: eur, img: img, esc: esc, isSale: isSale, t: t, lang: LANG, nameOf: nameOf, descOf: descOf });
          return;
        }
        LIST = DATA.products.filter(function (p) { return p.cats && (PAGE.category in p.cats); });
        renderStories({ context: 'plp' });   // category story — needs the catalog for its counts
        buildFacets();
        restoreFilters();   // carry compatible selections over from the last PLP (UX-study #5)
        // deep link from a PDP series eyebrow: ?series= pre-selects the Series facet
        var seriesParam = new URLSearchParams(location.search).get('series');
        if (seriesParam && selected.series) {
          var sg = FACETS.filter(function (g) { return g.key === 'series'; })[0];
          if (sg && sg.options.some(function (o) { return o.label === seriesParam; })) {
            selected.series = [seriesParam];
            sg.open = true;
          }
        }
        renderFacets();
        renderQuickFilters();
        renderChips();
        var q = new URLSearchParams(location.search).get('q');
        if (q) {
          searchQ = q.trim();
          var input = document.getElementById('searchInput'); if (input) input.value = searchQ;
        }
        document.body.classList.toggle('searching', !!searchQ);
        updateHeaderSearch();
        var sortSelect = document.getElementById('sortSelect');
        if (sortSelect) sortSelect.addEventListener('change', function () { sortProducts(sortSelect.value); });
        sortProducts('Bestsellers');
      })
      .catch(function (err) {
        console.error('Could not load assets/catalog.json:', err);
        if (grid) {
          grid.innerHTML = '<p class="no-results"><strong>Couldn’t load assets/catalog.json</strong><br>' +
            'This page reads its catalog over http. Serve the folder — e.g. <code>python3 -m http.server</code> — ' +
            'and reload. Opening the page directly from disk won’t work.</p>';
        }
        if (productCountEl) productCountEl.textContent = '';
        if (showMoreRow) showMoreRow.style.display = 'none';
      });
  });
})();
