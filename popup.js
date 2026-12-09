/* Lead magnet pop-up: offers the free "Before you buy in Puna" checklist for an email.
   Desktop: opens when the pointer heads off the top of the page. Phones: after 45 s or 60% scroll.
   Shows once per visitor (30 days), never while a form is being filled, never if they already sent one. */
(function () {
  "use strict";
  var S = window.SITE || {};
  var KEY = "mhdh_popup_v1", PDF = "/guides/before-you-buy-in-puna.pdf";
  var PREVIEW = /[?&]popup=preview/.test(location.search) || window.POPUP_PREVIEW;
  var store = {
    get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  };
  var track = function (name, params) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, params || {}));
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    if (typeof window.fbq === "function" && name === "generate_lead") window.fbq("track", "Lead");
    if (typeof window.gtag === "function" && name === "generate_lead") window.gtag("event", "manual_event_SUBMIT_LEAD_FORM", params || {});
  };
  var seen = store.get();
  if (!PREVIEW && seen && (seen === "sent" || Date.now() - Number(seen) < 30 * 864e5)) return;

  var css = ".lm-back{position:fixed;inset:0;background:rgba(15,30,35,.55);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9999}" +
    ".lm{background:#fff;color:#1d2a33;max-width:420px;width:100%;border-radius:14px;padding:26px 24px 18px;box-shadow:0 18px 50px rgba(0,0,0,.25);position:relative;font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}" +
    ".lm h2{margin:0 0 8px;font-size:21px;line-height:1.25;color:#0f6e6e;text-wrap:balance}" +
    ".lm p{margin:0 0 14px}.lm ul{margin:0 0 16px;padding-left:18px}.lm li{margin:2px 0}" +
    ".lm input{width:100%;box-sizing:border-box;font:inherit;padding:11px 12px;border:1px solid #9fb3b3;border-radius:8px;margin:0 0 10px}" +
    ".lm button.go{width:100%;font:inherit;font-weight:600;padding:12px;border:0;border-radius:8px;background:#0f6e6e;color:#fff;cursor:pointer}" +
    ".lm button.go:focus-visible,.lm .x:focus-visible,.lm a:focus-visible{outline:3px solid #f2b134;outline-offset:2px}" +
    ".lm .x{position:absolute;top:8px;right:10px;border:0;background:none;font-size:26px;line-height:1;color:#4a5a63;cursor:pointer;padding:6px}" +
    ".lm .fine{font-size:12px;color:#4a5a63;margin:10px 0 0}.lm .err{color:#a32;font-size:13px;margin:-4px 0 8px}" +
    ".lm a.dl{display:block;text-align:center;font-weight:600;padding:12px;border-radius:8px;background:#0f6e6e;color:#fff;text-decoration:none;margin:4px 0 6px}" +
    "@media (prefers-color-scheme:dark){.lm{background:#18252b;color:#e6eeee}.lm h2{color:#7fd0c8}.lm input{background:#0f1a1e;color:#e6eeee;border-color:#40575c}.lm .fine,.lm .x{color:#a7b8bb}}";

  var shown = false;
  function open(trigger) {
    if (shown) return;
    var a = document.activeElement;
    if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
    shown = true;
    if (!PREVIEW) store.set(String(Date.now()));
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var back = document.createElement("div"); back.className = "lm-back";
    back.innerHTML =
      '<div class="lm" role="dialog" aria-modal="true" aria-labelledby="lm-t">' +
      '<button class="x" type="button" aria-label="Close">&times;</button>' +
      '<h2 id="lm-t">Buying on the Big Island? Get the free Puna buyer checklist</h2>' +
      '<p>10 things to check before you buy in Hawaiian Paradise Park or Puna:</p>' +
      '<ul><li>Lava zones and insurance</li><li>Cesspools and the 2050 rule</li><li>Catchment water, private roads and VA rules</li></ul>' +
      '<form novalidate><label for="lm-e" style="position:absolute;left:-9999px">Email</label>' +
      '<input id="lm-e" type="email" name="email" autocomplete="email" placeholder="Your email" required>' +
      '<div class="err" hidden>Please enter a valid email.</div>' +
      '<button class="go" type="submit">Get the checklist</button></form>' +
      '<p class="fine">We use your email only to send the checklist and answer questions about this home. Never shared or sold. Equal Housing Opportunity.</p></div>';
    document.body.appendChild(back);
    var box = back.querySelector(".lm"), form = back.querySelector("form"), input = back.querySelector("input"), err = back.querySelector(".err");
    var close = function () { back.remove(); document.removeEventListener("keydown", onKey); if (a && a.focus) a.focus(); };
    var onKey = function (e) { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    back.addEventListener("click", function (e) { if (e.target === back) close(); });
    back.querySelector(".x").addEventListener("click", close);
    track("popup_view", { trigger: trigger });
    setTimeout(function () { input.focus(); }, 50);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.hidden = false; input.focus(); return; }
      err.hidden = true;
      var done = function () {
        if (!PREVIEW) store.set("sent");
        track("generate_lead", { form: "popup_checklist" });
        box.innerHTML = '<button class="x" type="button" aria-label="Close">&times;</button>' +
          '<h2 id="lm-t">Here\'s your checklist</h2>' +
          '<a class="dl" href="' + PDF + '" target="_blank" rel="noopener">Open the Puna buyer checklist (PDF)</a>' +
          '<p class="fine">Questions about this home? Call or text Kahi at ' + (S.businessPhone || "") + '.</p>';
        box.querySelector(".x").addEventListener("click", close);
      };
      if (PREVIEW || !S.web3formsKey) return done();
      box.querySelector(".go").disabled = true;
      fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: S.web3formsKey, subject: "House website: checklist download from " + email, from_name: "myhawaiidreamhome.com", email: email,
          message: "Downloaded the Puna buyer checklist from the pop-up on " + location.pathname, botcheck: "" }) })
        .then(function () { done(); }, function () { done(); });
    });
  }

  if (PREVIEW) { open("preview"); return; }
  var touch = window.matchMedia && matchMedia("(hover: none)").matches;
  if (!touch) {
    document.addEventListener("mouseout", function (e) { if (!e.relatedTarget && e.clientY <= 8) open("exit"); });
  } else {
    setTimeout(function () { open("timer"); }, 45000);
    window.addEventListener("scroll", function () {
      var h = document.documentElement; if ((h.scrollTop + innerHeight) / h.scrollHeight > 0.6) open("scroll");
    }, { passive: true });
  }
})();
