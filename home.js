(function () {
  "use strict";
  /* Our own test sends: open a page with ?formtest=1 so the email says TEST and no lead is counted */
  var isTest = /[?&]formtest=1/.test(location.search);
  var S = window.SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };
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
  $$("[data-price]").forEach(function (el) { el.textContent = money(S.price || 798000); });
  if (S.assumableRate) $$("[data-rate]").forEach(function (el) { el.textContent = String(S.assumableRate); });
  $$("[data-brokerage]").forEach(function (el) { if (S.listingBrokerage) el.textContent = S.listingBrokerage; });
  if (S.mlsNumber) $$("[data-mls]").forEach(function (el) { el.textContent = " Big Island MLS #" + S.mlsNumber + (S.mlsNumberOahu ? ", HiCentral MLS #" + S.mlsNumberOahu : ""); });
  if (S.buyerBonus && S.buyerBonus.amountText) $$("[data-bonus-amount]").forEach(function (el) { el.textContent = S.buyerBonus.amountText; });
  if (S.marketRate) {
    $$("[data-market-block]").forEach(function (el) { el.hidden = false; });
    $$("[data-market-rate], [data-market-inline]").forEach(function (el) { el.textContent = S.marketRate.toFixed(2); });
    $$("[data-market-date]").forEach(function (el) { el.textContent = S.marketRateDate || "this week"; });
  }

  /* Business number: Text buttons appear only when one is set */
  if (S.businessPhone) {
    var digits = S.businessPhone.replace(/[^\d+]/g, "");
    if (digits.charAt(0) !== "+") digits = (digits.length === 10 ? "+1" : "+") + digits; /* E.164, e.g. +18087965007 */
    $$("[data-phone-text]").forEach(function (el) { el.textContent = S.businessPhone; });
    $$("[data-phone]").forEach(function (el) {
      if (el.dataset.phone === "sms") el.setAttribute("href", "sms:" + digits);
      el.hidden = false;
    });
  }

  /* Photos */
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
  var indexOf = function (key) { for (var n = 0; n < PHOTOS.length; n++) if (PHOTOS[n][0] === key) return n; return 0; };
  var thumb = function (key) { return "/images/thumbs/" + key + ".jpg"; };
  /* Sized AVIF and WebP copies live in images/w/ as key-480, key-800, key-1200 and key-<full width>;
     the JPGs above stay as the fallback for browsers that take neither */
  var FULLW = {"01-front": 1600, "02-mauna-kea-view-aerial": 1448, "03-front-straight": 1534, "04-side": 1534, "05-gate-driveway": 1535, "06-entry": 1537, "07-living": 1536, "08-family-room": 1536, "09-dining": 1536, "10-kitchen": 1535, "11-kitchen-2": 1536, "12-lanai": 1535, "13-primary-bedroom": 1448, "14-bedroom-2": 1535, "15-bath": 1536, "16-bedroom-3": 1447, "17-bedroom-4": 1536, "18-bedroom-5": 1536, "19-bath-2": 1536, "20-laundry": 1537, "21-aerial-lot": 1600, "22-aerial-lot-2": 1600, "23-aerial-ocean": 1600, "24-balcony-view": 1448, "puna-coast": 1280};
  var srcset = function (key, ext) {
    return [480, 800, 1200, FULLW[key]].filter(function (w) { return w && w <= FULLW[key] && (w === FULLW[key] || w < FULLW[key] * 0.9); })
      .map(function (w) { return "/images/w/" + key + "-" + w + "." + ext + " " + w + "w"; }).join(", ");
  };
  var picture = function (img, key, sizes) {
    var pic = document.createElement("picture");
    ["avif", "webp"].forEach(function (ext) {
      var s = document.createElement("source");
      s.type = "image/" + ext; s.srcset = srcset(key, ext); s.sizes = sizes;
      pic.appendChild(s);
    });
    pic.appendChild(img);
    return pic;
  };

  /* Top gallery: the first five come from the page; the rest join the phone strip */
  var gal = $("[data-gal]"), galCount = $("[data-gal-count]");
  var inGal = $$(".gal-item", gal).map(function (b) { return b.dataset.photo; });
  PHOTOS.forEach(function (p) {
    if (inGal.indexOf(p[0]) > -1) return;
    var b = document.createElement("button");
    b.type = "button"; b.className = "gal-item"; b.dataset.photo = p[0];
    var im = document.createElement("img");
    im.src = thumb(p[0]); im.alt = p[2]; im.loading = "lazy"; im.decoding = "async"; im.width = 720; im.height = 405;
    b.appendChild(picture(im, p[0], "100vw")); gal.appendChild(b);
  });
  var galItems = $$(".gal-item", gal);
  var galAt = function () { return Math.round(gal.scrollLeft / Math.max(1, gal.clientWidth)); };
  var galShow = function () { galCount.textContent = (galAt() + 1) + " / " + galItems.length; };
  var galGo = function (d) {
    var n = (galAt() + d + galItems.length) % galItems.length;
    gal.scrollTo({ left: n * gal.clientWidth, behavior: "smooth" });
  };
  gal.addEventListener("scroll", galShow, { passive: true });
  $("[data-gal-prev]").addEventListener("click", function () { galGo(-1); });
  $("[data-gal-next]").addEventListener("click", function () { galGo(1); });
  gal.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); galGo(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); galGo(1); }
  });
  galShow();
  gal.addEventListener("click", function (e) { var b = e.target.closest(".gal-item"); if (b) openLb(indexOf(b.dataset.photo), "gallery"); });

  /* Photo grid with filters */
  var grid = $("[data-grid]");
  PHOTOS.forEach(function (p, i) {
    var li = document.createElement("li");
    li.dataset.cat = p[1];
    if (p[3]) li.className = "wide";
    var b = document.createElement("button");
    b.type = "button"; b.dataset.index = i;
    b.setAttribute("aria-label", "Open photo: " + p[2]);
    var img = document.createElement("img");
    img.src = thumb(p[0]); img.alt = p[2]; img.loading = "lazy"; img.decoding = "async"; img.width = 720; img.height = 405;
    b.appendChild(picture(img, p[0], p[3] ? "(min-width: 1200px) 590px, (min-width: 720px) 50vw, 100vw" : "(min-width: 1200px) 290px, (min-width: 720px) 25vw, 50vw"));
    li.appendChild(b); grid.appendChild(li);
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
  grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) openLb(Number(b.dataset.index), "grid"); });

  /* Lightbox */
  var lb = $("[data-lightbox]"), lbImg = $("[data-lb-img]"), lbAvif = $("[data-lb-avif]"), lbWebp = $("[data-lb-webp]"), lbCap = $("[data-lb-cap]"), cur = 0, lastFocus = null, lbList = null;
  var gridVisible = function () { return $$("li", grid).filter(function (li) { return !li.hidden; }).map(function (li) { return Number(li.firstChild.dataset.index); }); };
  var showLb = function (i) {
    cur = i;
    var LB_SIZES = "(min-width: 1232px) 1200px, 100vw";
    if (lbAvif) { lbAvif.sizes = LB_SIZES; lbAvif.srcset = srcset(PHOTOS[i][0], "avif"); }
    if (lbWebp) { lbWebp.sizes = LB_SIZES; lbWebp.srcset = srcset(PHOTOS[i][0], "webp"); }
    lbImg.src = "/images/" + PHOTOS[i][0] + ".jpg";
    lbImg.alt = PHOTOS[i][2];
    lbCap.textContent = PHOTOS[i][2] + "  (" + (lbList.indexOf(i) + 1) + " of " + lbList.length + ")";
  };
  var stepLb = function (d) { var k = lbList.indexOf(cur); showLb(lbList[(k + d + lbList.length) % lbList.length]); };
  function openLb(i, from) {
    lbList = from === "grid" ? gridVisible() : PHOTOS.map(function (p, n) { return n; });
    lastFocus = document.activeElement; showLb(i);
    lb.hidden = false; document.body.style.overflow = "hidden"; $("[data-lb-close]").focus();
    track("photo_open", { photo: PHOTOS[i][0], from: from });
  }
  var closeLb = function () { lb.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); };
  $("[data-lb-close]").addEventListener("click", closeLb);
  $("[data-lb-prev]").addEventListener("click", function () { stepLb(-1); });
  $("[data-lb-next]").addEventListener("click", function () { stepLb(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") stepLb(-1);
    if (e.key === "ArrowRight") stepLb(1);
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) stepLb(dx < 0 ? 1 : -1); tx = null; });

  /* Savings slider arrows */
  var perks = $("[data-perks]");
  var perkStep = function (d) { var card = $(".perk", perks); perks.scrollBy({ left: d * (card ? card.offsetWidth + 14 : 300), behavior: "smooth" }); };
  $("[data-perk-prev]").addEventListener("click", function () { perkStep(-1); });
  $("[data-perk-next]").addEventListener("click", function () { perkStep(1); });

  /* Read more and See all features */
  var moreBtn = $("[data-more-btn]"), more = $("[data-more]");
  moreBtn.addEventListener("click", function () {
    var open = more.hidden; more.hidden = !open;
    moreBtn.setAttribute("aria-expanded", open ? "true" : "false");
    moreBtn.textContent = open ? "Read less" : "Read more";
  });
  var featBtn = $("[data-feat-btn]"), feat = $("[data-feat]");
  featBtn.addEventListener("click", function () {
    var open = feat.classList.toggle("open");
    featBtn.setAttribute("aria-expanded", open ? "true" : "false");
    featBtn.textContent = open ? "Show fewer" : "See all features";
  });

  /* Sending */
  var collect = function (form) {
    var fd = new FormData(form), out = {};
    fd.forEach(function (v, k) { if (k === "botcheck") { out.botcheck = true; return; } if (v === "") return; out[k] = out[k] ? out[k] + ", " + v : v; });
    return out;
  };
  var readContact = function (form, statusEl) {
    var el = form.elements.contact, c = el.value.trim(), d = c.replace(/\D/g, "");
    var bad = function (msg) { statusEl.className = "form-status err"; statusEl.textContent = msg; el.focus(); return null; };
    if (c.indexOf("@") > -1) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) ? { email: c } : bad("Check the email address; it looks incomplete.");
    if (d.length >= 7) return { phone: c };
    return bad(c ? "Check the phone number or email; it looks incomplete." : "Add a phone number or email so Kahi can reach you.");
  };
  var send = function (form, statusEl, label, okText) {
    var who = readContact(form, statusEl); if (!who) return;
    var data = collect(form);
    if (data.botcheck) return;
    delete data.contact;
    data = Object.assign(data, who);
    data.form = label;
    try { data.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (err) {}
    if (!S.web3formsKey) { statusEl.className = "form-status err"; statusEl.textContent = "This preview isn't connected to email, so nothing was sent."; return; }
    statusEl.className = "form-status"; statusEl.textContent = "Sending…";
    if (typeof window.leadSource === "function") data = Object.assign(window.leadSource(), data);
    var payload = Object.assign({
      access_key: S.web3formsKey,
      subject: (isTest ? "TEST " : "") + "House website: " + (data.interest || "new message") + " from " + (data.name || data.email || data.phone),
      from_name: "15-1919 9th Ave website"
    }, data);
    fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!(j && j.success)) throw new Error("fail");
        statusEl.className = "form-status ok"; statusEl.textContent = okText;
        form.reset(); store.set("hp_lead", "1");
        if (!isTest) track("generate_lead", { form: label });
      })
      .catch(function () { statusEl.className = "form-status err"; statusEl.textContent = "That didn't go through. Check your connection and try again."; });
  };

  /* Best way to reach you follows what they typed: an email picks Email, a phone number picks Text,
     unless they already picked one themselves */
  var followContact = function (f) {
    if (!f || !f.elements.contact || !f.elements.reply_by) return;
    var picked = false;
    $$('input[name="reply_by"]', f).forEach(function (r) { r.addEventListener("change", function (e) { if (e.isTrusted) picked = true; }); });
    f.elements.contact.addEventListener("input", function () {
      if (picked) return;
      var c = f.elements.contact.value, want = c.indexOf("@") > -1 ? "Email" : (c.replace(/\D/g, "").length >= 7 ? "Text" : null);
      if (!want) return;
      $$('input[name="reply_by"]', f).forEach(function (r) { r.checked = r.value === want; });
    });
    f.addEventListener("reset", function () { picked = false; });
  };

  var form = $("[data-form]"), status = $("[data-status]");
  followContact(form);
  form.addEventListener("submit", function (e) { e.preventDefault(); send(form, status, "contact", "Sent. Kahi will get back to you within a day. Fastest: call or text (808) 796-5007."); });

  /* Tour and question sheet: opens only when tapped */
  var wrap = $("[data-sheet-wrap]"), sForm = $("[data-sheet-form]"), sStatus = $("[data-sheet-status]");
  var tourSet = $("[data-mode-tour]"), infoSet = $("[data-mode-info]"), sheetFocus = null;
  var MODES = {
    tour: { h: "Request a tour", p: "Pick a tour, leave a phone number or email, and Kahi will set a time with you.", btn: "Request my tour", ok: "Sent. Kahi will reach out within a day to set a time. Fastest: call or text (808) 796-5007." },
    info: { h: "Ask a question", p: "Questions about the house, the VA loan or the area? Kahi replies within a day. Fastest: call or text (808) 796-5007.", btn: "Send my question", ok: "Sent. Kahi will get back to you within a day. Fastest: call or text (808) 796-5007." }
  };
  followContact(sForm);
  var mode = "tour";
  var openSheet = function (m, opts) {
    mode = MODES[m] ? m : "tour"; opts = opts || {};
    var M = MODES[mode];
    $("[data-sheet-h]").textContent = M.h; $("[data-sheet-p]").textContent = M.p; $("[data-sheet-btn]").textContent = M.btn;
    tourSet.hidden = tourSet.disabled = mode !== "tour";
    infoSet.hidden = infoSet.disabled = mode !== "info";
    $("[data-info-interest]").value = opts.ask || "Question";
    if (mode === "tour") {
      var want = opts.tour === "person" ? "In-person showing" : "Live video tour";
      $$('input[name="interest"]', tourSet).forEach(function (r) { r.checked = r.value === want; });
    }
    sStatus.textContent = ""; sStatus.className = "form-status";
    sheetFocus = document.activeElement;
    wrap.hidden = false; document.body.style.overflow = "hidden";
    var f = mode === "info" ? sForm.elements.message : sForm.elements.contact;
    if (f) f.focus();
    track("sheet_open", { mode: mode, from: opts.from || "" });
  };
  var closeSheet = function () { wrap.hidden = true; document.body.style.overflow = ""; if (sheetFocus) sheetFocus.focus(); };
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-sheet]");
    if (!t) return;
    e.preventDefault();
    openSheet(t.dataset.sheet, { ask: t.dataset.ask, tour: t.dataset.tour, from: t.dataset.cta });
  });
  $("[data-sheet-close]").addEventListener("click", closeSheet);
  wrap.addEventListener("click", function (e) { if (e.target === wrap) closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !wrap.hidden) closeSheet(); });
  sForm.addEventListener("submit", function (e) { e.preventDefault(); send(sForm, sStatus, "sheet-" + mode, MODES[mode].ok); });

  /* Clicks on calls to action, for ad reports */
  $$("[data-cta]").forEach(function (a) { a.addEventListener("click", function () { track("cta_click", { location: a.dataset.cta }); }); });

  /* Guide pages link here as ?ask=<interest>&from=<guide>#contact */
  var interestMap = { assume: "Loan details and fact sheet", agent: "Make an offer", offer: "Make an offer", acre: "Second acre", showing: "In-person showing", video: "Live video tour", moving: "Help with moving to the Big Island", brokerage: "Make an offer" };
  try {
    var qs = new URLSearchParams(location.search), want = interestMap[qs.get("ask")];
    if (want) form.elements.interest.value = want;
    var from = (qs.get("from") || "").replace(/[^a-z0-9-]/gi, "").slice(0, 40);
    if (from) {
      var h = document.createElement("input"); h.type = "hidden"; h.name = "came_from_guide"; h.value = from; form.appendChild(h);
      track("guide_lead_click", { guide: from, ask: qs.get("ask") || "" });
    }
  } catch (err) {}

  /* Phone dock: Call and Text show from the first screen (most visitors never scroll), and hide at the form */
  var dock = $("[data-dock]"), contact = $("#contact");
  var onScroll = function () {
    var atForm = contact.getBoundingClientRect().top < window.innerHeight && contact.getBoundingClientRect().bottom > 0;
    dock.classList.toggle("show", !atForm);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
