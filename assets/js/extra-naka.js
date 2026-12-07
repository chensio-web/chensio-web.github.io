const CapybaraEasterEgg = (() => {
  const GIF_URLS = [
    'https://media.giphy.com/media/hi2kPofVMW70k/giphy.gif',
    'https://i.giphy.com/hi2kPofVMW70k.gif'
  ];
  const DURATION_MS = 4500;
  let active = false;

  function trigger() {
    if (active) return;
    active = true;

    const gif = document.createElement('img');
    gif.id = 'retro-naka-gif';
    gif.alt = 'NAKA — capibara';
    gif.decoding = 'async';

    const fallback = document.createElement('div');
    fallback.id = 'retro-naka-fallback';
    fallback.textContent = '🦫🍊';
    fallback.hidden = true;
    fallback.setAttribute('aria-hidden', 'true');

    const canvas = document.createElement('canvas');
    canvas.id = 'retro-naka-confetti';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(gif, fallback, canvas);

    const ctx = canvas.getContext('2d');
    const palette = ['#ff0000', '#0000ee', '#ffd800', '#00a500', '#ff00c8', '#00caca', '#ff7b00'];
    const random = (a, b) => a + Math.random() * (b - a);
    const dots = Array.from({ length: 145 }, () => ({
      x: Math.random(), y: random(-1.1, 0.5),
      vx: random(-36, 36), vy: random(100, 235),
      width: random(3, 8), height: random(3, 6),
      color: palette[Math.floor(Math.random() * palette.length)],
      phase: random(0, Math.PI * 2), flip: random(3, 10)
    }));

    let cw = 0, ch = 0, raf = 0, finished = false, started = false;
    let startTime = 0, lastTime = 0, sourceIndex = 0, loadingTimeout;

    function resize() {
      cw = window.innerWidth;
      ch = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function cleanup() {
      if (finished) return;
      finished = true;
      clearTimeout(loadingTimeout);
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onEsc);
      gif.remove();
      fallback.remove();
      canvas.remove();
      active = false;
    }

    function onEsc(event) { if (event.key === 'Escape') cleanup(); }

    function frame(now) {
      if (finished) return;
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;
      ctx.clearRect(0, 0, cw, ch);
      const elapsed = (now - startTime) / 1000;
      for (const p of dots) {
        p.x += p.vx * dt / Math.max(1, cw);
        p.y += p.vy * dt / Math.max(1, ch);
        if (p.y > 1.05) { p.y = -0.07; p.x = Math.random(); }
        const flip = Math.max(0.5, Math.abs(Math.cos(elapsed * p.flip + p.phase)));
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x * cw, p.y * ch, p.width * flip, p.height);
      }
      if (now - startTime < DURATION_MS) raf = requestAnimationFrame(frame);
      else cleanup();
    }

    function startAnimation() {
      if (started || finished) return;
      started = true;
      clearTimeout(loadingTimeout);
      resize();
      window.addEventListener('resize', resize);
      startTime = lastTime = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function loadImage() {
      if (finished) return;
      if (sourceIndex < GIF_URLS.length) {
        gif.src = GIF_URLS[sourceIndex++];
        clearTimeout(loadingTimeout);
        loadingTimeout = setTimeout(loadImage, 5000);
      } else {
        gif.hidden = true;
        fallback.hidden = false;
        startAnimation();
      }
    }

    gif.onload = startAnimation;
    gif.onerror = loadImage;
    window.addEventListener('keydown', onEsc);
    loadImage();
  }
  return { trigger };
})();

export default CapybaraEasterEgg;
