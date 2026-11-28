/* Guide pages: an on-page request form, so readers never have to leave the guide to reach the owner */
(function () {
  "use strict";
  var S = window.SITE || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var track = function (name, params) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, params || {}));
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
    if (typeof window.fbq === "function" && name === "generate_lead") window.fbq("track", "Lead");
    if (typeof window.gtag === "function" && name === "generate_lead") window.gtag("event", "manual_event_SUBMIT_LEAD_FORM", params || {});  /* Google Ads lead conversion */
  };
  var form = $("[data-form]"), status = $("[data-status]");
  if (!form) return;
  var from = form.dataset.from || "";
  var map = { assume: "Loan details and fact sheet", offer: "Make an offer", brokerage: "Make an offer", agent: "Make an offer", acre: "Second acre", showing: "In-person showing", video: "Live video tour", moving: "Help with moving to the Big Island" };

  /* Links that used to send readers to the home page form now open this page's form */
  $$('a[href*="#contact"]').forEach(function (a) {
    var href = a.getAttribute("href") || "";
    if (!/^\.\.\/(\?[^#]*)?#contact$/.test(href)) return;
    var ask = null;
    try { ask = new URLSearchParams((href.split("?")[1] || "").split("#")[0]).get("ask"); } catch (e) {}
    a.setAttribute("href", "#ask");
    a.addEventListener("click", function () {
      track("cta_click", { location: "guide-" + from });
      if (ask && map[ask]) form.elements.interest.value = map[ask];
      if (ask === "offer" || ask === "brokerage") form.elements.brokerage.checked = true;
    });
  });
  $$('a[href="#ask"]').forEach(function (a) {
    a.addEventListener("click", function () { setTimeout(function () { form.elements.contact.focus({ preventScroll: true }); }, 450); });
  });

  /* Phone: a button to the form appears once the reader is past the top, and hides at the form */
  var sticky = $(".sticky-cta"), head = $(".guide-head"), box = $("#ask");
  if (sticky && head && box) {
    window.addEventListener("scroll", function () {
      var past = head.getBoundingClientRect().bottom < 0;
      var near = box.getBoundingClientRect().top < window.innerHeight * 0.9;
      sticky.classList.toggle("show", past && !near);
    }, { passive: true });
  }

  var agent = form.elements.agent;
  if (agent) agent.addEventListener("change", function () { if (agent.value === "I'm an agent") form.elements.brokerage.checked = false; });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var contactEl = form.elements.contact;
    var bad = function (msg, el) { status.className = "form-status err"; status.textContent = msg; el.focus(); };
    var c = contactEl.value.trim(), digits = c.replace(/\D/g, "");
    var data = {};
    new FormData(form).forEach(function (v, k) { if (k === "botcheck") { data.botcheck = true; return; } data[k] = data[k] ? data[k] + ", " + v : v; });
    if (data.botcheck) return;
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
    data.came_from_guide = from;
    try { data.time_zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (err) {}
    if (!S.web3formsKey) { status.className = "form-status err"; status.textContent = "This preview isn't connected to email yet, so nothing was sent."; return; }
    status.className = "form-status";
    status.textContent = "Sending…";
    if (typeof window.leadSource === "function") data = Object.assign(window.leadSource(), data);
    var payload = Object.assign({
      access_key: S.web3formsKey,
      subject: "House website: " + (data.interest || "new message") + " from " + (data.name || c) + " (" + from + " guide)",
      from_name: "15-1919 9th Ave website"
    }, data);
    fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!(j && j.success)) throw new Error("fail");
        status.className = "form-status ok";
        status.textContent = "Sent. The owner will get back to you within a day.";
        form.reset();
        track("generate_lead", { form: "guide", guide: from });
        try { window.localStorage.setItem("hp_lead", "1"); } catch (err) {}
      })
      .catch(function () { status.className = "form-status err"; status.textContent = "That didn't go through. Check your connection and try again."; });
  });
})();
