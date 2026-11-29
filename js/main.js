/* BrightArc Lighting — theme, direction, header state, navigation, filters, sizing calculator, visit form */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var NAV_BREAK = 1280;

  /* Theme */
  var themeBtn = $('[data-theme-toggle]');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next); store.set('theme', next);
  });

  /* Direction */
  var dirBtn = $('[data-dir-toggle]');
  if (dirBtn) dirBtn.addEventListener('click', function () {
    var next = root.getAttribute('dir') === 'rtl' ? 'ltr' : 'rtl';
    root.setAttribute('dir', next); store.set('dir', next);
  });

  /* Header: transparent over the home hero photo, solid once scrolled or when the menu is open */
  var header = $('[data-header]'), headerInner = $('[data-header-inner]'), toTop = $('[data-to-top]');
  var overHero = !!$('.hero');
  function syncHeader() {
    var y = window.scrollY || 0;
    var solid = !overHero || y > 24 || root.classList.contains('menu-open');
    if (header) header.classList.toggle('is-solid', solid);
    if (headerInner) {
      if (solid) headerInner.removeAttribute('data-on-media');
      else headerInner.setAttribute('data-on-media', '');
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 700);
  }
  window.addEventListener('scroll', syncHeader, { passive: true });
  if (toTop) toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* Mobile menu */
  var menuBtn = $('[data-menu-toggle]'), nav = $('[data-nav-list]');
  function setMenu(open) {
    if (!menuBtn || !nav) return;
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    syncHeader();
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
  $$('a', nav || document.createElement('div')).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  window.addEventListener('resize', function () { if (window.innerWidth >= NAV_BREAK) setMenu(false); });
  syncHeader();

  /* Home dropdown: click to open, closes on outside click or Escape */
  $$('[data-dropdown]').forEach(function (dd) {
    var btn = $('[data-dropdown-toggle]', dd);
    function set(open) { dd.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', String(open)); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!dd.classList.contains('is-open')); });
    document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); setMenu(false); } });
  });

  /* Catalogue filters: one room and one finish at a time */
  var filters = $('[data-filters]');
  if (filters) {
    var cards = $$('[data-room]'), count = $('[data-filter-count]'), empty = $('[data-filter-empty]');
    var state = { room: 'all', style: 'all' };
    var applyFilters = function () {
      var shown = 0;
      $$('button[data-group]', filters).forEach(function (b) { b.setAttribute('aria-pressed', String(state[b.dataset.group] === b.dataset.value)); });
      cards.forEach(function (c) {
        var ok = (state.room === 'all' || c.dataset.room.split(' ').indexOf(state.room) > -1) &&
                 (state.style === 'all' || c.dataset.style === state.style);
        c.hidden = !ok; if (ok) shown++;
      });
      if (count) count.textContent = shown + ' of ' + cards.length + ' lights shown';
      if (empty) empty.hidden = shown > 0;
      /* choose a column count that fills rows; a short last row is centred by the stylesheet */
      var grid = $('.lights');
      if (grid) grid.setAttribute('data-cols', shown % 4 === 0 ? '4' : shown % 3 === 0 ? '3' : shown === 2 ? '2' : shown === 5 ? '3' : '4');
    };
    $$('button[data-group]', filters).forEach(function (b) {
      b.addEventListener('click', function () { state[b.dataset.group] = b.dataset.value; applyFilters(); });
    });
    $$('[data-filter-reset]').forEach(function (b) {
      b.addEventListener('click', function () { state.room = 'all'; state.style = 'all'; applyFilters(); });
    });
    var fromHash = function (ev) {
      var hash = (location.hash || '').replace('#', '');
      var hit = hash && $('button[data-value="' + hash + '"]', filters);
      if (hit) { state.room = 'all'; state.style = 'all'; state[hit.dataset.group] = hash; if (ev) filters.scrollIntoView(); }
      applyFilters();
    };
    window.addEventListener('hashchange', fromHash); fromHash();
  }

  /* Chandelier sizing calculator */
  var calc = $('[data-sizer]');
  if (calc) {
    var out = $('[data-sizer-out]', calc);
    var num = function (name) { return parseFloat($('[name="' + name + '"]', calc).value); };
    var sizeIt = function () {
      var l = num('length'), w = num('width'), h = num('ceiling');
      if (!(l >= 6 && l <= 40 && w >= 6 && w <= 40 && h >= 8 && h <= 30)) {
        out.innerHTML = '<p>Enter a room between 6 and 40 ft on each side, with a ceiling of 8 ft or more.</p>'; return;
      }
      var dia = Math.round((l + w) * 2.54);
      var bodyLo = Math.round(h * 2.5 * 2.54), bodyHi = Math.round(h * 3 * 2.54);
      var maxDrop = Math.round(h * 30.48 - 213);
      var note = maxDrop < bodyLo
        ? 'With this ceiling a hanging chandelier would sit too low to walk under. Choose a flush or semi-flush piece no deeper than ' + Math.max(maxDrop, 25) + ' cm, or hang it over a table.'
        : 'Keep the lowest point at least 213 cm (7 ft) above the floor, which leaves up to ' + maxDrop + ' cm for the fitting and its chain.';
      out.innerHTML = '<dl><div><dt>Diameter</dt><dd>' + (dia - 5) + ' to ' + (dia + 5) + ' cm</dd></div>' +
        '<div><dt>Body height</dt><dd>' + bodyLo + ' to ' + bodyHi + ' cm</dd></div></dl><p>' + note + '</p>';
    };
    $$('input', calc).forEach(function (i) { i.addEventListener('input', sizeIt); });
    sizeIt();
  }

  /* Visit form: inline validation and a confirmation message */
  $$('form[data-form]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    var date = $('input[type="date"]', form);
    if (date) { var d = new Date(); d.setDate(d.getDate() + 1); date.min = d.toISOString().slice(0, 10); }
    var check = function (f) {
      var v = f.value.trim();
      var bad = !v || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) ||
        (f.type === 'tel' && v.replace(/\D/g, '').length < 10) ||
        (f.type === 'date' && f.min && v < f.min);
      f.closest('.field').classList.toggle('has-error', bad);
      f.setAttribute('aria-invalid', String(bad));
      return !bad;
    };
    $$('[required]', form).forEach(function (f) {
      f.addEventListener('blur', function () { check(f); });
      f.addEventListener('input', function () { if (f.closest('.field').classList.contains('has-error')) check(f); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      $$('[required]', form).forEach(function (f) { if (!check(f) && !first) first = f; });
      if (first) { first.focus(); return; }
      var done = $('[data-form-done]', form);
      if (done) { done.hidden = false; done.focus(); }
      form.reset();
    });
  });

  /* Reveal on scroll */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add('is-in'); }); }

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

/* Hero background video: only on larger screens, no reduced motion, no data saver */
(function () {
  var v = document.querySelector("[data-hero-video]");
  if (!v) return;
  var c = navigator.connection || {};
  if (window.matchMedia("(max-width: 767px), (prefers-reduced-motion: reduce)").matches || c.saveData || /2g/.test(c.effectiveType || "")) return;
  var s = v.querySelector("source[data-src]"); s.src = s.getAttribute("data-src");
  v.load();
  v.addEventListener("playing", function () { v.classList.add("is-playing"); }, { once: true });
  var p = v.play(); if (p && p.catch) p.catch(function () {});
})();

/* Home banner fills the first screen, so no strip of the next section shows under it */
(function () {
  if (!/(^|\/)(index|home2)\.html$|\/$/.test(location.pathname)) return;
  var main = document.querySelector('main'); if (!main) return;
  var hero = Array.prototype.filter.call(main.children, function (e) { return e.offsetHeight > 200; })[0];
  if (!hero) return;
  hero.classList.add('hero-fill');
  var kids = Array.prototype.filter.call(hero.children, function (e) {
    var p = getComputedStyle(e).position; return p !== 'absolute' && p !== 'fixed';
  });
  function fit() {
    hero.style.minHeight = hero.style.paddingTop = '';
    if (kids[0]) kids[0].style.minHeight = '';
    if (window.innerWidth < 900) return;
    var box = hero.getBoundingClientRect();
    var want = Math.min(window.innerHeight - (box.top + window.scrollY), 1100);
    if (want <= hero.offsetHeight) return;
    hero.style.minHeight = want + 'px';
    var cs = getComputedStyle(hero);
    if (cs.display !== 'block' || !kids.length) return;
    /* A plain block banner keeps its content at the top, so share the spare room out */
    box = hero.getBoundingClientRect();
    var last = kids[kids.length - 1].getBoundingClientRect();
    var spare = box.bottom - parseFloat(cs.paddingBottom) - parseFloat(cs.borderBottomWidth) - last.bottom;
    if (spare < 2) return;
    var bleed = Array.prototype.some.call(hero.querySelectorAll('img, video'), function (m) {
      var r = m.getBoundingClientRect(); return r.height > 200 && r.top - box.top < 2;
    });
    if (bleed) kids[0].style.minHeight = Math.floor(kids[0].getBoundingClientRect().height + spare) + 'px';   /* picture runs edge to edge: stretch it */
    else hero.style.paddingTop = (parseFloat(cs.paddingTop) + spare / 2) + 'px';  /* otherwise centre the content */
  }
  fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
