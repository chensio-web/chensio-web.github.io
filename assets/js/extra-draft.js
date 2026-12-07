const RepaintBug = (() => {
  const page = document.body;
  const MIN_DURATION_MS = 1500;
  const IDLE_MS = 650;
  const MIN_MOUSE_DISTANCE = 2.5;
  const MAX_PATCHES = 140;
  const patches = [];
  let active = false, startedAt = 0, lastMovementAt = 0;
  let lastX = null, lastY = null, lastPatchAt = 0;
  let overlay = null, snapshot = null, watchdog = null;

  const between = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function patchBeneath(left, top, w, h, x, y) {
    for (let i = patches.length - 1; i >= 0; i--) {
      const p = patches[i];
      if (x >= p.left && x <= p.left + p.w && y >= p.top && y <= p.top + p.h) return p;
    }
    for (let i = patches.length - 1; i >= 0; i--) {
      const p = patches[i];
      const overlapX = Math.min(left + w, p.left + p.w) - Math.max(left, p.left);
      const overlapY = Math.min(top + h, p.top + p.h) - Math.max(top, p.top);
      if (overlapX > 12 && overlapY > 3) return p;
    }
    return null;
  }

  function addPatch(x, y, large = false) {
    if (!active) return;
    while (patches.length >= MAX_PATCHES) {
      patches.shift().el.remove();
    }
    const w = Math.round(between(large ? 120 : 48, large ? 310 : 166));
    const h = Math.round(between(large ? 14 : 7, large ? 44 : 29));
    const left = Math.round(clamp(x - between(6, w * 0.48), 0, Math.max(0, innerWidth - w)));
    const top = Math.round(clamp(y - between(2, h * 0.55), 0, Math.max(0, innerHeight - h)));
    const beneath = patchBeneath(left, top, w, h, x, y);

    const deltaX = Math.round(between(12, 56)) * (Math.random() < 0.5 ? -1 : 1);
    const deltaY = Math.round(between(-2, 2));
    let shiftX = (beneath ? beneath.shiftX : 0) + deltaX;
    let shiftY = (beneath ? beneath.shiftY : 0) + deltaY;
    if (Math.abs(shiftX) > 250) shiftX = Math.round(shiftX * 0.28);

    const patch = document.createElement('div');
    patch.style.cssText = `left:${left}px;top:${top}px;width:${w}px;height:${h}px;`;

    const layers = beneath ? beneath.layers.slice(-2) : [];
    layers.push({ x: shiftX, y: shiftY });
    const pageRect = page.getBoundingClientRect();
    for (const layer of layers) {
      const ghost = snapshot.cloneNode(true);
      ghost.style.width = pageRect.width + 'px';
      ghost.style.left = (pageRect.left - left + layer.x) + 'px';
      ghost.style.top = (pageRect.top - top + layer.y) + 'px';
      ghost.style.margin = '0';
      patch.appendChild(ghost);
    }
    overlay.appendChild(patch);
    patches.push({ el: patch, left, top, w, h, shiftX, shiftY, layers });
  }

  function initialErrors() {
    const candidates = [...page.querySelectorAll(':scope > header h1, main nav > p, main nav li, :scope > footer p')];
    for (let i = 0; i < 7; i++) {
      const el = candidates[Math.floor(Math.random() * candidates.length)];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= innerHeight) continue;
      const x = clamp(r.left + between(12, Math.min(450, r.width)), 5, innerWidth - 5);
      const y = clamp(r.top + between(1, Math.max(2, r.height - 1)), 5, innerHeight - 5);
      addPatch(x, y, i % 3 === 0);
    }
  }

  function onPointerMove(e) {
    if (!active || e.pointerType === 'touch') return;
    const x = e.clientX, y = e.clientY;
    if (lastX !== null && Math.hypot(x - lastX, y - lastY) < MIN_MOUSE_DISTANCE) return;
    lastX = x; lastY = y;
    lastMovementAt = performance.now();
    if (lastMovementAt - lastPatchAt < 24) return;
    lastPatchAt = lastMovementAt;
    addPatch(x, y, Math.random() < 0.25);
    if (Math.random() < 0.34) addPatch(x + between(-25, 25), y + between(-8, 8));
  }

  function reloadIfIdle() {
    if (!active) return;
    const now = performance.now();
    if (now - startedAt >= MIN_DURATION_MS && now - lastMovementAt >= IDLE_MS) {
      active = false;
      clearInterval(watchdog);
      window.location.reload();
    }
  }

  function start(event) {
    event.preventDefault();
    if (active) return;
    active = true;
    startedAt = lastMovementAt = performance.now();
    lastPatchAt = 0;
    lastX = lastY = null;
    patches.length = 0;

    overlay = document.createElement('div');
    overlay.id = 'retro-draft-layer';
    overlay.setAttribute('aria-hidden', 'true');

    snapshot = page.cloneNode(false);
    snapshot.style.margin = '0';
    const header = page.querySelector(':scope > header');
    const main = page.querySelector(':scope > main');
    const footer = page.querySelector(':scope > footer');
    if (header) snapshot.appendChild(header.cloneNode(true));
    if (main) snapshot.appendChild(main.cloneNode(true));
    if (footer) snapshot.appendChild(footer.cloneNode(true));

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.body.appendChild(overlay);
    initialErrors();
    [160, 380, 740].forEach((ms) => setTimeout(() => { if (active) initialErrors(); }, ms));
    watchdog = setInterval(reloadIfIdle, 75);
  }

  return { start };
})();

export default RepaintBug;
