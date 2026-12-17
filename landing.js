/* Homepage: the "Join the list" signup, plus the sticky bar on phones. */
(function () {
  var S = window.SITE || {};
  var KEY = S.web3formsKey || "ebda5fcd-73cc-429d-9e97-d25fcb842750";
  /* Our own test sends: open the page with ?formtest=1 so the email says TEST and nothing is counted as a signup */
  var isTest = /[?&]formtest=1/.test(location.search);
  var loadedAt = Date.now();

  var form = document.querySelector("form[data-form-id='dream-list']");
  var done = document.querySelector(".done");
  var sticky = document.querySelector(".sticky");
  var EMAIL = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i;

  var track = function (fn) { try { fn(); } catch (e) {} };

  /* "Join the list" buttons scroll to the form and put the cursor in the first box */
  Array.prototype.forEach.call(document.querySelectorAll("[data-join]"), function (a) {
    a.addEventListener("click", function (e) {
      if (!form) return;
      e.preventDefault();
      var target = done && !done.hidden ? done : (document.querySelector(".hero-form") || form);
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      if (done.hidden) setTimeout(function () { var n = form.querySelector("#f-name"); if (n) n.focus({ preventScroll: true }); }, 450);
    });
  });

  /* Phones: show the bottom bar once the form has scrolled out of view, hide it again near the footer CTA */
  if (sticky && "IntersectionObserver" in window && form) {
    var formOut = false, lastIn = false;
    var lastSec = document.querySelector(".last");
    var sync = function () {
      var show = formOut && !lastIn;
      sticky.hidden = !show;
      document.body.classList.toggle("has-sticky", show);
    };
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { formOut = !e.isIntersecting && e.boundingClientRect.top < 0; });
      sync();
    }).observe(document.querySelector(".hero-form"));
    if (lastSec) new IntersectionObserver(function (es) { es.forEach(function (e) { lastIn = e.isIntersecting; }); sync(); }).observe(lastSec);
  }

  /* Desktops can't send texts from a link, so the text buttons call instead */
  if (window.matchMedia("(min-width: 900px)").matches) Array.prototype.forEach.call(document.querySelectorAll("a[href^='sms:']"), function (a) { a.href = a.href.replace(/^sms:/, "tel:"); a.textContent = a.textContent.replace(/^Text /, "Call "); });

  if (!form) return;
  var status = form.querySelector(".form-status");
  var btn = form.querySelector("button[type=submit]");
  var sending = false;

  var setErr = function (el, bad) { if (el) el.setAttribute("aria-invalid", bad ? "true" : "false"); };
  var showDone = function (sheet) {
    var ds = done.querySelector(".done-sheet");
    if (ds) ds.hidden = !sheet;
    form.hidden = true;
    done.hidden = false;
    if (sticky) { sticky.remove(); sticky = null; document.body.classList.remove("has-sticky"); }
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: "center" });
  };

  /* Back from a signup sent without JavaScript */
  if (/[?&]joined=1/.test(location.search)) showDone(false);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    status.className = "form-status";
    status.textContent = "";

    var name = form.elements.name, email = form.elements.email, phone = form.elements.phone;
    var nameVal = name.value.trim().replace(/\s+/g, " ");
    var emailVal = email.value.trim();
    var phoneVal = phone.value.trim();
    var looking = Array.prototype.filter.call(form.querySelectorAll("input[name=looking]"), function (c) { return c.checked; }).map(function (c) { return c.value; });
    var wantsHouse = form.elements.house_details.checked;

    var badName = nameVal.length < 1, badEmail = !EMAIL.test(emailVal);
    var digits = phoneVal.replace(/\D/g, "");
    var badPhone = phoneVal !== "" && (digits.length < 10 || digits.length > 15);
    setErr(name, badName); setErr(email, badEmail); setErr(phone, badPhone);
    if (badName || badEmail || badPhone) {
      status.className = "form-status err";
      status.textContent = badName ? "Please add your first name." : badEmail ? "Please check your email address." : "Please check the phone number, or leave it blank.";
      (badName ? name : badEmail ? email : phone).focus();
      return;
    }

    /* Spam: the hidden box is ticked, so show success and send nothing. Very fast sends still go, marked CHECK, since autofill can be that fast. */
    if (form.elements.botcheck.checked) { showDone(wantsHouse); return; }
    var tooFast = Date.now() - loadedAt < 2500;

    sending = true;
    btn.disabled = true;
    btn.textContent = "Joining…";

    var src = typeof window.leadSource === "function" ? window.leadSource() : {};
    var payload = {
      access_key: KEY,
      subject: (isTest ? "TEST " : "") + (tooFast ? "CHECK: " : "") + "Dream Home list signup: " + nameVal + (looking.length ? " (" + looking.join(", ") + ")" : "") + (wantsHouse ? " + wants the Keaau loan fact sheet" : ""),
      from_name: "My Hawaii Dream Home",
      name: nameVal,
      email: emailVal,
      phone: phoneVal || "not given",
      looking_for: looking.join(", ") || "not given",
      wants_keaau_fact_sheet: wantsHouse ? "yes" : "no",
      list: "Dream Home list (homepage)",
      page: location.pathname,
      time_zone: (Intl.DateTimeFormat().resolvedOptions().timeZone || "").slice(0, 60)
    };
    Object.keys(src).forEach(function (k) { payload[k] = src[k]; });
    if (isTest) payload.test = "yes, sent with ?formtest=1";

    var ctl = "AbortController" in window ? new AbortController() : null;
    var timer = ctl && setTimeout(function () { ctl.abort(); }, 15000);
    fetch("https://api.web3forms.com/submit", { signal: ctl ? ctl.signal : undefined, method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().catch(function () { return { success: r.ok }; }); })
      .then(function (res) {
        clearTimeout(timer);
        if (!res || !res.success) throw new Error("not sent");
        if (!isTest && !tooFast) {
          track(function () { window.gtag && window.gtag("event", "sign_up", { method: "dream_home_list", looking_for: looking.join(", ").slice(0, 100), wants_house: wantsHouse ? "yes" : "no" }); });
          track(function () { window.fbq && window.fbq("track", "CompleteRegistration", { content_name: "dream_home_list" }); });
          track(function () { window.clarity && (window.clarity("event", "signup"), window.clarity("set", "signup", "yes")); });
          if (wantsHouse) {
            track(function () { window.gtag && window.gtag("event", "generate_lead", { form: "dream_list" }); });
            track(function () { window.gtag && window.gtag("event", "manual_event_SUBMIT_LEAD_FORM", { form: "dream_list" }); });
            track(function () { window.fbq && window.fbq("track", "Lead", { content_name: "dream_list_house" }); });
          }
        }
        showDone(wantsHouse);
      })
      .catch(function () {
        clearTimeout(timer);
        sending = false;
        btn.disabled = false;
        btn.textContent = "Join the free list";
        status.className = "form-status err";
        status.innerHTML = 'That didn\u2019t go through. Please try again, or text <a href="sms:+18087965007">(808) 796-5007</a>.';
      });
  });

  /* Clear the red outline as soon as a box is fixed */
  form.addEventListener("input", function (e) { if (e.target.getAttribute("aria-invalid") === "true") setErr(e.target, false); });
})();
