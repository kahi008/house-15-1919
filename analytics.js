/* Site analytics: Google Analytics 4 and the Meta pixel.
   IDs live here so every page, including guides, loads the same tags. */
(function () {
  var GA4_ID = "G-ZVZDC6PYSN";   // GA4 property "myhawaiidreamhome.com", stream "House website"
  var META_PIXEL_ID = "1153046920535074"; // Meta dataset "myhawaiidreamhome.com site", portfolio My Hawaii Dream Home

  if (GA4_ID) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_ID);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA4_ID);
  }

  if (META_PIXEL_ID) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", META_PIXEL_ID);
    window.fbq("track", "PageView");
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
})();
