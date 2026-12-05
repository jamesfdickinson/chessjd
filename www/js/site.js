/* Runs on every page: analytics. */
(function () {
  "use strict";

  var config = window.CHESSJD_CONFIG || {};

  // Google Analytics 4, only when a measurement ID is set in js/config.js.
  var gaId = config.GA_MEASUREMENT_ID;
  if (gaId) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gaId);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", gaId);
  }
})();
