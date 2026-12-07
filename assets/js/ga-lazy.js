"use strict";
(() => {
  var GA_ID = "G-3BE6K70FVB";
  var loaded = false;

  function loadGA() {
    if (loaded) return;
    loaded = true;

    var s = document.createElement("script");
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    s.async = true;
    document.head.appendChild(s);

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", GA_ID);
  }

  // Carga en cuanto haya la primera interacción real del usuario
  var events = ["scroll", "mousemove", "keydown", "touchstart"];
  function trigger() {
    events.forEach(function (e) { window.removeEventListener(e, trigger); });
    loadGA();
  }
  events.forEach(function (e) {
    window.addEventListener(e, trigger, { passive: true, once: true });
  });

  // Si no hay interacción, se carga igualmente tras un rato de inactividad
  if ("requestIdleCallback" in window) {
    requestIdleCallback(trigger, { timeout: 4000 });
  } else {
    setTimeout(trigger, 3000);
  }
})();
