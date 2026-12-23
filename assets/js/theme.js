// assets/js/theme.js
//
// Light/dark toggle. The initial theme is applied by the inline script in
// _includes/head.html (before the stylesheet loads, to avoid a flash). This file only wires
// up the #theme-toggle button and keeps it in sync.

(function () {
  if (window.__themeToggleInitialized) return;
  window.__themeToggleInitialized = true;

  var root = document.documentElement;
  var STORAGE_KEY = 'theme';

  function getSaved() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function save(theme) {
    try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
  }

  function current() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function syncButton() {
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.setAttribute('aria-pressed', current() === 'dark' ? 'true' : 'false');
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    syncButton();
  }

  function init() {
    var btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', function () {
        var next = current() === 'dark' ? 'light' : 'dark';
        apply(next);
        save(next);
      });
    }
    syncButton();
  }

  // Follow the OS setting live, but only until the visitor picks a theme themselves.
  if (window.matchMedia) {
    var query = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function (e) {
      if (!getSaved()) apply(e.matches ? 'dark' : 'light');
    };
    if (query.addEventListener) query.addEventListener('change', onChange);
    else if (query.addListener) query.addListener(onChange);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
