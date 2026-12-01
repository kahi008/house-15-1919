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
  }

  /* Buyer credit amount */
  if (S.buyerBonus && S.buyerBonus.amountText) $$("[data-bonus-amount]").forEach(function (el) { el.textContent = S.buyerBonus.amountText; });

  /* Photos the visitor chose to look at (hero flips and the photo viewer). After the 5th,
     offer the video tour once per visit. Set up further down, once the sheet exists. */
  var photosSeen = {}, onFifthPhoto = null;
  var notePhoto = function (key) {
    if (photosSeen[key]) return;
    photosSeen[key] = 1;
    if (Object.keys(photosSeen).length === 5 && onFifthPhoto) onFifthPhoto();
    if (sticky) onScroll();
  };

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
    if (i === 4) {
      var vc = document.createElement("li");
      vc.className = "vt-card";
      vc.innerHTML = '<button type="button" data-ask-open="video"><b>See the whole house on video</b><span>The owner walks you through it live, at a time that suits you.</span></button>';
      grid.appendChild(vc);
    }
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
  var visible = function () { return $$("li", grid).filter(function (li) { return !li.hidden && !li.classList.contains("vt-card"); }).map(function (li) { return Number(li.firstChild.dataset.index); }); };
  var show = function (i) {
    cur = i;
    lbImg.src = "images/" + PHOTOS[i][0] + ".jpg";
    lbImg.alt = PHOTOS[i][2];
    var v = visible();
    lbCap.textContent = PHOTOS[i][2] + "  (" + (v.indexOf(i) + 1) + " of " + v.length + ")";
    notePhoto(PHOTOS[i][0]);
  };
  var step = function (d) { var v = visible(), k = v.indexOf(cur); show(v[(k + d + v.length) % v.length]); };
  var open = function (i) { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = "hidden"; $("[data-lb-close]").focus(); track("photo_open", { photo: PHOTOS[i][0] }); };
  var close = function () { lb.hidden = true; document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); };
  grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b && b.dataset.index !== undefined) open(Number(b.dataset.index)); });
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
  };
  $$("[data-cta]").forEach(function (a) {
    a.addEventListener("click", function () {
      track("cta_click", { location: a.dataset.cta });
      pick(a.dataset.interest);
    });
  });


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
    var pastHero = window.scrollY > 240 || Object.keys(photosSeen).length > 1;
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
        statusEl.textContent = form && form.dataset.nudgeForm !== undefined ? "Sent. We'll pass it to Nathalie, and you'll hear back within a day." : "Sent. The owner will get back to you within a day.";
        if (form) form.reset();
        track("generate_lead", { form: form && form.dataset.nudgeForm !== undefined ? "popup" : form && form.dataset.askForm !== undefined ? "ask-" + (form.dataset.mode || "video") : "contact" });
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
    try { data.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (err) {}
    send(data, status, form);
  });

  /* Broker pop-up: after 40 seconds or past the middle of the page, once per visit, never after a lead */
  var nudge = $("[data-nudge]"), nForm = $("[data-nudge-form]"), nStatus = $("[data-nudge-status]");
  var visit = {
    get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
  };
  var nudgeShown = false;
  var showNudge = function () {
    if (nudgeShown || visit.get("hp_broker") || store.get("hp_lead")) return;
    if (!lb.hidden) return;
    if (!ask.hidden || visit.get("hp_ask")) return;
    if (contact.getBoundingClientRect().top < window.innerHeight) return;
    nudgeShown = true; visit.set("hp_broker", "1"); nudge.hidden = false; sticky.classList.add("under-nudge"); track("popup_shown");
  };
  var hideNudge = function () { nudge.hidden = true; sticky.classList.remove("under-nudge"); };
  setTimeout(showNudge, 40000);
  window.addEventListener("scroll", function () {
    var h = document.documentElement;
    if ((h.scrollTop + window.innerHeight) / h.scrollHeight > 0.55) showNudge();
  }, { passive: true });
  $("[data-nudge-close]").addEventListener("click", hideNudge);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !nudge.hidden) hideNudge(); });
  nForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var el = nForm.elements.contact, c = el.value.trim(), digits = c.replace(/\D/g, "");
    var bad = function (msg) { nStatus.className = "form-status err"; nStatus.textContent = msg; el.focus(); };
    var data = collect(nForm);
    delete data.contact;
    if (c.indexOf("@") > -1) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return bad("Check the email address; it looks incomplete.");
      data.email = c;
    } else if (digits.length >= 7) {
      data.phone = c;
    } else {
      return bad(c ? "Check the phone number or email; it looks incomplete." : "Add a phone number or email so Nathalie can reach you.");
    }
    try { data.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (err) {}
    send(data, nStatus, nForm);
  });

  /* Hero slideshow: crossfade every 6s, pausable, swipeable; no auto-advance for reduced motion */
  (function () {
    var root = $(".hero"); if (!root) return;
    var slides = $$(".slide", root), cap = $("[data-cap]", root), dotsBox = $("[data-dots]", root);
    var pauseBtn = $("[data-pause]", root), i = 0, timer = null, userPaused = false, hold = false;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var load = function (n) {
      var im = $("img", slides[n]);
      if (im && im.getAttribute("data-src")) { if (im.getAttribute("data-srcset")) { im.srcset = im.getAttribute("data-srcset"); im.setAttribute("data-srcset", ""); } im.src = im.getAttribute("data-src"); im.setAttribute("data-src", ""); }
    };
    var saw = function () { notePhoto("hero-0"); notePhoto("hero-" + i); };
    var dots = slides.map(function (sl, n) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Show photo " + (n + 1) + " of " + slides.length);
      b.addEventListener("click", function () { go(n); start(); saw(); });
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
    $("[data-prev]", root).addEventListener("click", function () { go(i - 1); start(); saw(); });
    $("[data-next]", root).addEventListener("click", function () { go(i + 1); start(); saw(); });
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
    var box = $("[data-slides]", root);
    if (box) box.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) return;
      go(i + 1); start(); saw();
    });
    var x0 = null;
    root.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    root.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { go(i + (dx < 0 ? 1 : -1)); start(); saw(); }
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else start(); });
    window.addEventListener("load", function () { load(1); });
    start();
  })();

  /* Video tour / Ask the owner sheet */
  var ask = $("[data-ask]"), aForm = $("[data-ask-form]"), aStatus = $("[data-ask-status]");
  var MODES = {
    video: { h: "See the whole house on video", p: "Leave a phone number or email, and the owner will set up a video walkthrough at a time that suits you.", interest: "Live video tour", btn: "Set up my video tour", q: false },
    ask: { h: "Ask the owner", p: "Questions about the house, the 4.89% loan or the area? Leave a phone number or email, and the owner will get back to you within a day.", interest: "Question", btn: "Send to the owner", q: true }
  };
  var openAsk = function (mode, why) {
    var m = MODES[mode] || MODES.video;
    aForm.dataset.mode = mode;
    $("[data-ask-h]").textContent = m.h;
    $("[data-ask-p]").textContent = m.p;
    aForm.elements.interest.value = m.interest;
    $("[data-ask-btn]").textContent = m.btn;
    $("[data-ask-q]").hidden = !m.q;
    aStatus.textContent = ""; aStatus.className = "form-status";
    hideNudge();
    ask.hidden = false; sticky.classList.add("under-ask");
    visit.set("hp_ask", "1");
    track("ask_shown", { mode: mode, trigger: why || "tap" });
    if (why !== "auto") { var f = aForm.elements[m.q ? "message" : "contact"]; if (f) f.focus(); }
  };
  var closeAsk = function () { ask.hidden = true; sticky.classList.remove("under-ask"); };
  $("[data-ask-close]").addEventListener("click", closeAsk);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !ask.hidden) closeAsk(); });
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-ask-open]");
    if (!t) return;
    e.preventDefault();
    openAsk(t.dataset.askOpen, "tap");
  });
  onFifthPhoto = function () {
    if (store.get("hp_lead") || visit.get("hp_vtour")) return;
    visit.set("hp_vtour", "1");
    setTimeout(function () { if (ask.hidden) openAsk("video", "auto"); }, 1500);
  };
  aForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var el = aForm.elements.contact, c = el.value.trim(), digits = c.replace(/\D/g, "");
    var bad = function (msg) { aStatus.className = "form-status err"; aStatus.textContent = msg; el.focus(); };
    var data = collect(aForm);
    delete data.contact;
    if (c.indexOf("@") > -1) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return bad("Check the email address; it looks incomplete.");
      data.email = c;
    } else if (digits.length >= 7) {
      data.phone = c;
    } else {
      return bad(c ? "Check the phone number or email; it looks incomplete." : "Add a phone number or email so the owner can reach you.");
    }
    try { data.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (err) {}
    data.form = aForm.dataset.mode === "ask" ? "Ask the owner bar" : "Video tour box";
    send(data, aStatus, aForm);
  });

  if (S.marketRate) $$("[data-market-inline]").forEach(function (el) { el.textContent = S.marketRate.toFixed(2); });
})();
