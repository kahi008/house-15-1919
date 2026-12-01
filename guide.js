/* Guide pages: fills this home's loan savings from site.config.js */
(function () {
  var S = window.SITE || {};
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  var money = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
  var setAll = function (sel, text) { $$(sel).forEach(function (el) { el.textContent = text; }); };
  if (S.marketRate) setAll("[data-sv-market]", String(S.marketRate));
  if (S.marketRateDate) setAll("[data-sv-date]", S.marketRateDate);
  var box = document.querySelector("[data-savings]");
  var bal = S.price && S.exampleDown ? S.price - S.exampleDown : 0, months = 360, a = S.assumableRate, m = S.marketRate;
  if (!box || !bal || !months || !a || !m) return;
  var pay = function (rate) { var i = rate / 1200; return bal * i / (1 - Math.pow(1 + i, -months)); };
  var diff = pay(m) - pay(a);
  if (!(diff > 0)) return;
  var near = function (n, step) { return Math.round(n / step) * step; };
  var targets = [["[data-sv-total]", near(diff * months, 1000)], ["[data-sv-month]", near(diff, 10)], ["[data-sv-year]", near(diff * 12, 100)]];
  targets.forEach(function (t) { setAll(t[0], money(t[1])); });
  setAll("[data-sv-balance]", money(bal));
  setAll("[data-sv-years]", String(Math.round(months / 12 * 10) / 10));
  box.hidden = false;
  $$("[data-savings-fallback]").forEach(function (el) { el.hidden = true; });

  /* One count-up when the savings first come into view; final numbers stay put for reduced motion. */
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !("IntersectionObserver" in window)) return;
  targets.forEach(function (t) { setAll(t[0], "$0"); });
  var run = function () {
    var start = null, dur = 1600;
    var step = function (ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      targets.forEach(function (t) { setAll(t[0], money(t[1] * e)); });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  var io = new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting) { io.disconnect(); run(); }
  }, { threshold: 0.4 });
  io.observe(box);
})();
