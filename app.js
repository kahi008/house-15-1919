(function () {
  "use strict";
  var S = window.SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
  var pmt = function (principal, ratePct, months) {
    if (!principal) return 0;
    var r = ratePct / 100 / 12;
    if (!r) return principal / months;
    return principal * r / (1 - Math.pow(1 + r, -months));
  };
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  };
  var track = function (name, params) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, params || {}));
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    if (typeof window.fbq === "function" && name === "generate_lead") window.fbq("track", "Lead");
    if (typeof window.gtag === "function" && name === "generate_lead") window.gtag("event", "manual_event_SUBMIT_LEAD_FORM", params || {});  /* Google Ads lead conversion */
  };

  /* Config-driven text */
  $$("[data-price]").forEach(function (el) { el.textContent = money(S.price || 847000); });
  $$("[data-rate]").forEach(function (el) { el.textContent = (S.assumableRate || 4.89).toFixed(2); });
  $$("[data-brokerage]").forEach(function (el) { if (S.listingBrokerage) el.textContent = S.listingBrokerage; });
  if (S.mlsNumber) $$("[data-mls]").forEach(function (el) { el.textContent = " Big Island MLS #" + S.mlsNumber + (S.mlsNumberOahu ? ", HiCentral MLS #" + S.mlsNumberOahu : ""); });

  /* Rate comparison */
  if (S.marketRate) {
    $("[data-market-block]").hidden = false;
    $("[data-market-rate]").textContent = S.marketRate.toFixed(2);
    $("[data-market-date]").textContent = S.marketRateDate || "this week";
    if (S.loanBalance && S.loanMonthsLeft) {
      var n = S.loanMonthsLeft, d = pmt(S.loanBalance, S.marketRate, n) - pmt(S.loanBalance, S.assumableRate, n);
      $("[data-hs-month]").textContent = money(Math.round(d / 10) * 10);
      $("[data-hs-year]").textContent = money(Math.round(d * 12 / 100) * 100);
      $("[data-hs-total]").textContent = money(Math.round(d * n / 1000) * 1000);
      $("[data-hs-years]").textContent = String(Math.round(n / 12 * 10) / 10);
      $("[data-house-save]").hidden = false;
    }
  }

  /* Calculator: uses the exact payment if the owner fills it in, otherwise estimates it from balance and term */
  var loanPI = S.loanMonthlyPI || (S.loanBalance && S.loanMonthsLeft ? pmt(S.loanBalance, S.assumableRate || 4.89, S.loanMonthsLeft) : 0);
  if (S.loanBalance && loanPI && S.marketRate) {
    var calc = $("[data-calc]");
    calc.hidden = false;
    var down = $("[data-down]", calc), carry = $("[data-carry]", calc);
    var carryRate = $("[data-carry-rate]", calc), lenderRate = $("[data-lender-rate]", calc);
    var gap = Math.max(0, S.price - S.loanBalance);
    down.max = String(gap);
    carryRate.value = S.sellerCarryRate || S.assumableRate || 4.89;
    lenderRate.value = S.marketRate;
    $("[data-gap]", calc).textContent = money(gap);
    $("[data-bal]", calc).textContent = money(S.loanBalance);
    $("[data-bal2]", calc).textContent = money(S.loanBalance);
    $("[data-calc-price]", calc).textContent = money(S.price);
    var tracked = false;
    var run = function (e) {
      var d = Math.min(Number(down.value), gap), rest = gap - d;
      var keepAll = e && e.target === down && Number(carry.value) >= Number(carry.max);
      carry.max = String(rest);
      if (keepAll || Number(carry.value) > rest) carry.value = String(rest);
      carry.disabled = rest === 0;
      var c = Math.min(Number(carry.value), rest), l = rest - c;
      var cr = Number(carryRate.value) || 0, lr = Number(lenderRate.value) || 0;
      var note = pmt(c, cr, 360), lend = pmt(l, lr, 360);
      var monthAssume = loanPI + note + lend;
      var monthNew = pmt(S.price - d, S.marketRate, 360);
      var owed = S.loanBalance + c + l;
      var blend = owed ? (S.loanBalance * (S.assumableRate || 4.89) + c * cr + l * lr) / owed : 0;
      $("[data-down-out]", calc).textContent = money(d);
      $("[data-carry-out]", calc).textContent = money(c);
      $("[data-lender-out]", calc).textContent = l > 0 ? "A lender would cover the other " + money(l) + "." : (rest ? "The seller covers all of it." : "Your down payment covers all of it.");
      $("[data-month-loan]", calc).textContent = money(loanPI);
      $("[data-month-note]", calc).textContent = money(note);
      $("[data-month-lender]", calc).textContent = money(lend);
      $("[data-lender-row]", calc).hidden = l === 0;
      $("[data-month-assume]", calc).textContent = money(monthAssume);
      $("[data-blend]", calc).textContent = (Math.round(blend * 100) / 100).toFixed(2) + "%";
      $("[data-month-new]", calc).textContent = money(monthNew);
      var diff = monthNew - monthAssume;
      $("[data-calc-save]", calc).textContent = diff > 0 ? "About " + money(Math.round(diff / 10) * 10) + " a month less than a new loan with the same down payment." : "";
      if (e && !tracked) { tracked = true; track("calculator_use"); }
    };
    [down, carry, carryRate, lenderRate].forEach(function (el) { el.addEventListener("input", run); });
    run();
  }

  /* Buyer credit amount */
  if (S.buyerBonus && S.buyerBonus.amountText) $$("[data-bonus-amount]").forEach(function (el) { el.textContent = S.buyerBonus.amountText; });

  /* Gallery */
  var PHOTOS = [
    ["01-front", "out", "Front of the house", true],
    ["02-mauna-kea-view-aerial", "view", "Aerial with Mauna Loa and Mauna Kea behind", true],
    ["03-front-straight", "out", "Front, with the stairs to the upper balcony"],
    ["04-side", "out", "Side view and lawn"],
    ["05-gate-driveway", "out", "From the gated drive on the adjoining acre (sold separately)"],
    ["06-entry", "in", "Entry with stained-glass sidelights"],
    ["07-living", "in", "Living room"],
    ["08-family-room", "in", "Family room"],
    ["09-dining", "in", "Dining area"],
    ["10-kitchen", "in", "Kitchen with island", true],
    ["11-kitchen-2", "in", "Kitchen with double wall ovens"],
    ["12-lanai", "in", "Covered upstairs lanai"],
    ["13-primary-bedroom", "in", "Primary bedroom"],
    ["14-bedroom-2", "in", "Bedroom"],
    ["15-bath", "in", "Bathroom with double vanity"],
    ["16-bedroom-3", "in", "Bedroom"],
    ["17-bedroom-4", "in", "Bedroom"],
    ["18-bedroom-5", "in", "Flex room"],
    ["19-bath-2", "in", "Bathroom"],
    ["20-laundry", "in", "Laundry room"],
    ["21-aerial-lot", "view", "Aerial of the acre, lot lines approximate"],
    ["22-aerial-lot-2", "view", "Aerial of the acre from the side, lot lines approximate"],
    ["23-aerial-ocean", "view", "Aerial toward the ocean, lot lines approximate"],
    ["24-balcony-view", "view", "Mauna Kea from the top deck on a clear day"],
    ["puna-coast", "view", "The Puna coast near Kahakai Park, a short drive away"]
  ];
  var grid = $("[data-grid]");
  PHOTOS.forEach(function (p, i) {
    var li = document.createElement("li");
    li.dataset.cat = p[1];
    if (p[3]) li.className = "wide";
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", "Open photo: " + p[2]);
    b.dataset.index = i;
    var img = document.createElement("img");
    img.src = "images/thumbs/" + p[0] + ".jpg";
    img.alt = p[2];
    img.loading = "lazy";
    img.decoding = "async";
    b.appendChild(img);
    li.appendChild(b);
    grid.appendChild(li);
  });
  var counts = { all: PHOTOS.length, out: 0, in: 0, view: 0 };
  PHOTOS.forEach(function (p) { counts[p[1]]++; });
  $$(".tabs button").forEach(function (t) {
    t.textContent = t.textContent + " (" + counts[t.dataset.filter] + ")";
    t.addEventListener("click", function () {
      $$(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
      var f = t.dataset.filter;
      $$("li", grid).forEach(function (li) { li.hidden = !(f === "all" || li.dataset.cat === f); });
    });
  });

  /* Lightbox */
  var lb = $("[data-lightbox]"), lbImg = $("[data-lb-img]"), lbCap = $("[data-lb-cap]"), cur = 0, lastFocus = null;
  var visible = function () { return $$("li", grid).filter(function (li) { return !li.hidden; }).map(function (li) { return Number(li.firstChild.dataset.index); }); };
  var show = function (i) {
    cur = i;
    lbImg.src = "images/" + PHOTOS[i][0] + ".jpg";
    lbImg.alt = PHOTOS[i][2];
    var v = visible();
    lbCap.textContent = PHOTOS[i][2] + "  (" + (v.indexOf(i) + 1) + " of " + v.length + ")";
  };
  var step = function (d) { var v = visible(), k = v.indexOf(cur); show(v[(k + d + v.length) % v.length]); };
  var open = function (i) { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = "hidden"; $("[data-lb-close]").focus(); track("photo_open", { photo: PHOTOS[i][0] }); };
  var close = function () { lb.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); };
  grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) open(Number(b.dataset.index)); });
  $("[data-lb-close]").addEventListener("click", close);
  $("[data-lb-prev]").addEventListener("click", function () { step(-1); });
  $("[data-lb-next]").addEventListener("click", function () { step(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); tx = null; });

  /* CTA buttons and guide links pick the matching request in the form */
  var interestMap = { assume: "Loan details and fact sheet", agent: "Make an offer", offer: "Make an offer", acre: "Second acre", showing: "In-person showing", video: "Live video tour", moving: "Help with moving to the Big Island", brokerage: "Make an offer" };
  var pick = function (key) {
    var want = interestMap[key], sel = $('.form select[name="interest"]');
    if (!want || !sel) return;
    sel.value = want;
    if (key === "brokerage" || key === "offer" || key === "agent") { var b = $('.form input[name="brokerage"]'); if (b) b.checked = true; }
  };
  $$("[data-cta]").forEach(function (a) {
    a.addEventListener("click", function () {
      track("cta_click", { location: a.dataset.cta });
      pick(a.dataset.interest);
    });
  });

  /* Agents writing in for a client don't need the brokerage box */
  (function () {
    var sel = $('.form select[name="agent"]');
    if (!sel) return;
    sel.addEventListener("change", function () {
      var b = $('.form input[name="brokerage"]');
      if (b && sel.value === "I'm an agent") b.checked = false;
    });
  })();

  /* Guide pages link here as ?ask=<interest>&from=<guide>#contact */
  try {
    var qs = new URLSearchParams(location.search);
    pick(qs.get("ask"));
    var from = (qs.get("from") || "").replace(/[^a-z0-9-]/gi, "").slice(0, 40);
    if (from) {
      var gf = $("[data-form]"), h = document.createElement("input");
      h.type = "hidden"; h.name = "came_from_guide"; h.value = from;
      if (gf) gf.appendChild(h);
      track("guide_lead_click", { guide: from, ask: qs.get("ask") || "" });
    }
  } catch (err) {}

  /* Sticky mobile CTA appears after the hero, hides near the form */
  var sticky = $(".sticky-cta"), hero = $(".hero"), contact = $("#contact");
  var onScroll = function () {
    var pastHero = hero.getBoundingClientRect().bottom < 0;
    var atForm = contact.getBoundingClientRect().top < window.innerHeight * 0.9;
    sticky.classList.toggle("show", pastHero && !atForm);
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Sending */
  var send = function (data, statusEl, form) {
    if (data.botcheck) return;
    if (!S.web3formsKey) {
      statusEl.className = "form-status err";
      statusEl.textContent = "This preview isn't connected to email yet, so nothing was sent.";
      return;
    }
    statusEl.className = "form-status";
    statusEl.textContent = "Sending…";
    if (typeof window.leadSource === "function") data = Object.assign(window.leadSource(), data);
    var payload = Object.assign({
      access_key: S.web3formsKey,
      subject: "House website: " + (data.interest || "new message") + " from " + (data.name || data.email || data.phone),
      from_name: "15-1919 9th Ave website"
    }, data);
    fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.success) {
        statusEl.className = "form-status ok";
        statusEl.textContent = "Sent. The owner will get back to you within a day.";
        if (form) form.reset();
        track("generate_lead", { form: form && form.dataset.nudgeForm !== undefined ? "popup" : "contact" });
        store.set("hp_lead", "1");
      } else { throw new Error("fail"); }
    }).catch(function () {
      statusEl.className = "form-status err";
      statusEl.textContent = "That didn't go through. Check your connection and try again.";
    });
  };
  var collect = function (form) {
    var fd = new FormData(form), out = {};
    fd.forEach(function (v, k) { if (k === "botcheck") { out.botcheck = true; return; } out[k] = out[k] ? out[k] + ", " + v : v; });
    return out;
  };
  var form = $("[data-form]"), status = $("[data-status]");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var contactEl = form.elements.contact;
    var bad = function (msg, el) { status.className = "form-status err"; status.textContent = msg; el.focus(); };
    var c = contactEl.value.trim(), digits = c.replace(/\D/g, "");
    var data = collect(form);
    delete data.contact;
    if (c.indexOf("@") > -1) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return bad("Check the email address; it looks incomplete.", contactEl);
      data.email = c;
    } else if (digits.length >= 7) {
      data.phone = c;
    } else {
      return bad(c ? "Check the phone number or email; it looks incomplete." : "Add a phone number or email so the owner can reach you.", contactEl);
    }
    data.brokerage = data.brokerage ? "Yes, buy through the brokerage" : "No";
    try { data.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (err) {}
    send(data, status, form);
  });

  /* Delayed nudge: once per visitor, never on load, never after a lead */
  var nudge = $("[data-nudge]"), nForm = $("[data-nudge-form]"), nStatus = $("[data-nudge-status]");
  var nudgeShown = false;
  var showNudge = function () {
    if (nudgeShown || store.get("hp_nudge") || store.get("hp_lead")) return;
    if (!lb.hidden) return;
    if (contact.getBoundingClientRect().top < window.innerHeight) return;
    nudgeShown = true; store.set("hp_nudge", "1"); nudge.hidden = false; track("popup_shown");
  };
  setTimeout(showNudge, 40000);
  window.addEventListener("scroll", function () {
    var h = document.documentElement;
    if ((h.scrollTop + window.innerHeight) / h.scrollHeight > 0.55) showNudge();
  }, { passive: true });
  $("[data-nudge-close]").addEventListener("click", function () { nudge.hidden = true; });
  nForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = nForm.elements.email;
    if (!email.validity.valid || !email.value) { nStatus.className = "form-status err"; nStatus.textContent = "Add an email address to get the numbers."; email.focus(); return; }
    send(collect(nForm), nStatus, nForm);
  });

  /* Hero slideshow: crossfade every 6s, pausable, swipeable; no auto-advance for reduced motion */
  (function () {
    var root = $(".hero"); if (!root) return;
    var slides = $$(".slide", root), cap = $("[data-cap]", root), dotsBox = $("[data-dots]", root);
    var pauseBtn = $("[data-pause]", root), i = 0, timer = null, userPaused = false, hold = false;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var load = function (n) {
      var im = $("img", slides[n]);
      if (im && im.getAttribute("data-src")) { im.src = im.getAttribute("data-src"); im.setAttribute("data-src", ""); }
    };
    var dots = slides.map(function (sl, n) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show photo " + (n + 1) + " of " + slides.length);
      b.addEventListener("click", function () { go(n); start(); });
      dotsBox.appendChild(b);
      return b;
    });
    function go(n) {
      n = (n + slides.length) % slides.length;
      load(n); load((n + 1) % slides.length);
      slides[i].classList.remove("is-on");
      slides[n].classList.add("is-on");
      dots[i].setAttribute("aria-current", "false");
      dots[n].setAttribute("aria-current", "true");
      i = n;
      var fc = $("figcaption", slides[n]);
      if (cap && fc) cap.textContent = fc.textContent;
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() { stop(); if (!reduce && !userPaused && !hold) timer = setInterval(function () { go(i + 1); }, 6000); }
    dots[0].setAttribute("aria-current", "true");
    $("[data-prev]", root).addEventListener("click", function () { go(i - 1); start(); });
    $("[data-next]", root).addEventListener("click", function () { go(i + 1); start(); });
    function setPaused(p) {
      userPaused = p;
      pauseBtn.setAttribute("aria-pressed", p ? "true" : "false");
      pauseBtn.setAttribute("aria-label", p ? "Play slideshow" : "Pause slideshow");
      if (p) stop(); else start();
    }
    pauseBtn.addEventListener("click", function () { setPaused(!userPaused); });
    if (reduce) setPaused(true);
    root.addEventListener("focusin", function () { hold = true; stop(); });
    root.addEventListener("focusout", function () { hold = false; start(); });
    var x0 = null;
    root.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { go(i + (dx < 0 ? 1 : -1)); start(); }
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    window.addEventListener("load", function () { load(1); });
    start();
  })();

  if (S.marketRate) $$("[data-market-inline]").forEach(function (el) { el.textContent = S.marketRate.toFixed(2); });
})();
