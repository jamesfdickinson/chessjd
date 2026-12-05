/* Google Analytics 4, only when a measurement ID is set in config.js. */
export class Analytics {
  static start(measurementId) {
    if (!measurementId) return;
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    // gtag must push the arguments object itself, so this stays a plain function.
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", measurementId);
  }
}
