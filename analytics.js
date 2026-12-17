/* Site analytics: Google Analytics 4 and the Meta pixel.
   IDs live here so every page, including guides, loads the same tags. */
(function () {
  if (window.__hpRedirect || /[?&]formtest=1/.test(location.search)) return; /* the homepage is sending this visit to the house page; count it there */
  /* Third-party tags download after the page has loaded, so they never compete with the photos and text.
     Their command queues (gtag, fbq, clarity) are set up right away, so nothing sent before then is lost. */
  var afterLoad = function (fn) {
    if (document.readyState === "complete") setTimeout(fn, 0);
    else window.addEventListener("load", function () { setTimeout(fn, 0); });
  };
  var GA4_ID = "G-ZVZDC6PYSN";   // GA4 property "myhawaiidreamhome.com", stream "House website"
  var META_PIXEL_ID = "1153046920535074"; // Meta dataset "myhawaiidreamhome.com site", portfolio My Hawaii Dream Home

  if (GA4_ID) {
    afterLoad(function () {
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
      document.head.appendChild(s);
    });
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA4_ID);
  }

  if (META_PIXEL_ID) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      afterLoad(function () { t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); });
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("set", "autoConfig", false, META_PIXEL_ID); /* the pixel doesn't read form boxes */
    window.fbq("init", META_PIXEL_ID);
    window.fbq("track", "PageView");
  }

  /* Microsoft Clarity: heat maps and session replays (project "My Hawaii Dream Home") */
  var CLARITY_ID = "zldupywu0n";
  if (CLARITY_ID) {
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      afterLoad(function () {
        t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      });
    })(window, document, "clarity", "script", CLARITY_ID);
  }

  /* Remember which ad or search brought the visitor, so each lead says where it came from */
  var src = null;
  try { src = JSON.parse(window.sessionStorage.getItem("hp_src") || "null"); } catch (e) {}
  if (!src) {
    var q = new URLSearchParams(location.search), ref = document.referrer || "";
    src = {
      ad_source: q.get("utm_source") || (q.get("gclid") ? "google ads" : q.get("fbclid") ? "facebook" : (ref && ref.indexOf(location.hostname) < 0 ? ref.replace(/^https?:\/\//, "").split("/")[0] : "direct")),
      ad_name: q.get("utm_content") || "",
      ad_campaign: q.get("utm_campaign") || "",
      ad_keyword: q.get("utm_term") || "",
      landing_page: location.pathname
    };
    try { window.sessionStorage.setItem("hp_src", JSON.stringify(src)); } catch (e) {}
  }
  window.leadSource = function () {
    var out = {};
    Object.keys(src || {}).forEach(function (k) { if (src[k]) out[k] = String(src[k]).slice(0, 120); });
    return out;
  };
  /* On-page behavior, sent to GA4 as events. GA4 ties each event to the visit's
     source (utm_source / utm_content from the ad link, or gclid for Google Ads),
     so each ad can be compared on what its visitors read and clicked. */
  var send = function (name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  };
  var onReady = function (fn) {
    if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn);
  };
  /* Call and text taps are the main way buyers reach us. Count each tap on a
     tel: or sms: link as a contact: GA4 event "contact_tap" (import it into
     Google Ads as a conversion) and Meta's standard "Contact" event. */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href^="tel:"], a[href^="sms:"]') : null;
    if (!a) return;
    var method = a.getAttribute("href").indexOf("sms:") === 0 ? "text" : "call";
    var where = a.getAttribute("data-cta") || "other";
    send("contact_tap", { method: method, location: where, page: location.pathname });
    if (typeof window.fbq === "function") window.fbq("track", "Contact", { content_name: method });
  }, true);
  /* First real edit in a form (typing, paste or autofill), once per form per page view.
     GA4's automatic form_start also counts a bare tap into a field; this one needs a value.
     Sends only the form's id and page, never what was typed. */
  var edited = {};
  document.addEventListener("input", function (e) {
    var el = e.target, f = el && el.form;
    if (!f || el.name === "botcheck" || el.type === "radio" || el.type === "checkbox" || !el.value) return;
    var id = f.getAttribute("data-form-id") || f.id || "form";
    if (edited[id]) return;
    edited[id] = 1;
    send("form_first_edit", { form: id, page: location.pathname });
  }, true);
  onReady(function () {
    var page = location.pathname;

    /* How far down the page they got: 25, 50, 75 and 100 percent, once each */
    var marks = [25, 50, 75, 100], hit = {};
    var onScroll = function () {
      var h = document.documentElement, max = h.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.round((window.scrollY / max) * 100) : 100;
      marks.forEach(function (m) {
        if (pct >= m && !hit[m]) {
          hit[m] = 1; send("scroll_depth", { percent: m, page: page });
          if (m === 50 && typeof window.fbq === "function") window.fbq("trackCustom", "Read50", { page: page });
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    /* Which sections they actually read: at least half the screen (or half the section) for 3 seconds */
    if ("IntersectionObserver" in window) {
      var seen = {}, timers = {};
      var nameOf = function (el) {
        if (el.id) return el.id;
        var h = el.querySelector("h2");
        return h ? h.textContent.trim().slice(0, 60) : "";
      };
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var n = nameOf(e.target);
          if (!n || seen[n]) return;
          var vh = window.innerHeight, need = Math.min(e.boundingClientRect.height, vh) * 0.5;
          if (e.isIntersecting && e.intersectionRect.height >= need) {
            if (!timers[n]) timers[n] = setTimeout(function () { seen[n] = 1; send("section_read", { section: n, page: page }); }, 3000);
          } else { clearTimeout(timers[n]); timers[n] = 0; }
        });
      }, { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
      Array.prototype.forEach.call(document.querySelectorAll("main section, body > section, section[id]"), function (s) { io.observe(s); });
    }

    /* Serious readers: 30 and 60 seconds of active time (tab in view and the visitor
       scrolled, tapped or typed in the last 15 seconds). Sent to GA4 and to Meta as
       custom events, so ads can be judged on readers and shown again to them. */
    var active = 0, lastAct = Date.now(), fired = {};
    var poke = function () { lastAct = Date.now(); };
    ["scroll", "touchstart", "pointerdown", "keydown", "mousemove"].forEach(function (t) { window.addEventListener(t, poke, { passive: true }); });
    var tick = setInterval(function () {
      if (document.hidden || Date.now() - lastAct > 15000) return;
      active += 1;
      [30, 60].forEach(function (sec) {
        if (active >= sec && !fired[sec]) {
          fired[sec] = 1;
          send("engaged_reader", { seconds: sec, page: page });
          if (typeof window.fbq === "function") window.fbq("trackCustom", "EngagedReader" + sec, { page: page });
          if (window.clarity) window.clarity("set", "engaged", String(sec));
        }
      });
      if (fired[60]) clearInterval(tick);
    }, 1000);

    /* Started filling in a form: the first real edit (typing or a changed choice), once per form.
       Opening the tour sheet focuses its box, so a focus alone is not counted. No field values are sent. */
    Array.prototype.forEach.call(document.querySelectorAll("form"), function (f) {
      var started = false;
      var onEdit = function (ev) {
        if (started || !ev.isTrusted) return;
        var el = ev.target; if (!el || el.name === "botcheck") return;
        started = true;
        var which = f.getAttribute("data-form-id") || (f.hasAttribute("data-nudge-form") ? "popup" : f.hasAttribute("data-ask-form") ? "ask" : (f.getAttribute("data-from") || "contact"));
        send("form_start_custom", { form: which, page: page });
        /* Meta too, so people who started a form can be retargeted */
        if (typeof window.fbq === "function") window.fbq("trackCustom", "FormStart", { form: which, page: page });
      };
      f.addEventListener("input", onEdit);
      f.addEventListener("change", onEdit);
    });

    /* Every link and button click, with its label, so we can see what people tap */
    document.addEventListener("click", function (ev) {
      var el = ev.target.closest && ev.target.closest("a, button, summary");
      if (!el) return;
      var label = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
      var href = el.getAttribute("href") || "";
      send("tap", { label: label, target: href.slice(0, 100), page: page });
    }, true);
  });
})();
