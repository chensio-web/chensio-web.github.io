"use strict";
(() => {
  const deck = document.querySelector(".g-deck");
  if (!deck) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const portraitMQ = window.matchMedia("(orientation: portrait)");

  // Ancla inicial (flecha ↓) con scroll suave dentro del contenedor
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    });
  });

  // ---- Variantes verticales (imágenes) ----
  // Si existe de verdad el fichero -ver, se añade como <source> para portrait.
  document.querySelectorAll("picture[data-portrait]").forEach((pic) => {
    const portraitSrc = pic.dataset.portrait;
    const probe = new Image();
    probe.onload = () => {
      const source = document.createElement("source");
      source.srcset = portraitSrc;
      source.media = "(orientation: portrait)";
      pic.insertBefore(source, pic.firstChild);
    };
    // Si falla (no existe esa variante), no hacemos nada: se queda con la horizontal.
    probe.src = portraitSrc;
  });

  // ---- Variantes verticales (vídeo) ----
  // <picture> no funciona con <video>, así que aquí comprobamos con HEAD
  // y cambiamos la fuente a mano si existe. Mismo criterio que las imágenes.
  document.querySelectorAll("video[data-portrait]").forEach((video) => {
    const sourceEl = video.querySelector("source");
    const landscapeSrc = sourceEl.src;
    const portraitSrc = video.dataset.portrait;
    let portraitExists = null; // null = sin comprobar todavía

    const applyState = () => {
      const wanted = portraitMQ.matches && portraitExists ? portraitSrc : landscapeSrc;
      if (sourceEl.src === wanted) return;
      const wasPlaying = !video.paused;
      sourceEl.src = wanted;
      video.load();
      if (wasPlaying) video.play().catch(() => {});
    };

    fetch(portraitSrc, { method: "HEAD" })
      .then((res) => { portraitExists = res.ok; })
      .catch(() => { portraitExists = false; })
      .finally(applyState);

    portraitMQ.addEventListener("change", applyState);
  });

  // Reproducir/pausar vídeos solo cuando están en pantalla
  const videos = document.querySelectorAll(".g-slide video");
  if (!reduceMotion && videos.length) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.play();
          else entry.target.pause();
        });
      },
      { root: deck, threshold: 0.6 }
    );
    videos.forEach((v) => videoObserver.observe(v));
  } else {
    videos.forEach((v) => v.removeAttribute("autoplay"));
  }

  // Contador de slide (03 / 12) + título de proyecto en el HUD
  const slides = document.querySelectorAll(".g-slide");
  const countEl = document.getElementById("g-count");
  const projectEl = document.getElementById("g-project");
  if (slides.length && countEl) {
    const total = slides.length;
    const pad = (n) => String(n).padStart(2, "0");
    const countObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Array.prototype.indexOf.call(slides, entry.target) + 1;
            countEl.textContent = `${pad(idx)} / ${pad(total)}`;
            if (projectEl) projectEl.textContent = entry.target.dataset.project || "";
          }
        });
      },
      { root: deck, threshold: 0.6 }
    );
    slides.forEach((s) => countObserver.observe(s));
  }
})();
