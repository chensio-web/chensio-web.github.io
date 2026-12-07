(() => {
  'use strict';
  const cache = new Map();

  function load(name) {
    if (!cache.has(name)) cache.set(name, (async () => {
      await new Promise((resolve, reject) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `/assets/css/extra-${name}.css`;
        link.onload = resolve;
        link.onerror = reject;
        document.head.append(link);
      });
      return (await import(`/assets/js/extra-${name}.js?v=12`)).default;
    })());
    return cache.get(name);
  }

  async function run(name, event) {
    event?.preventDefault();
    try {
      const mod = await load(name);
      if (name === 'pong' || name === 'draft') mod.start(event);
      else if (name === 'random') mod.open();
      else mod.trigger();
    } catch (error) {
      console.error(`Extra ${name}:`, error);
    }
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href="#pong"], a[href="#draft"], a[href="#random"]');
    if (link) run(link.getAttribute('href').slice(1), event);
  });

  let buffer = '';
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1 ||
        event.target.closest('input,textarea,select,[contenteditable]')) return;
    buffer = (buffer + event.key.toLowerCase()).slice(-4);
    if (buffer === 'naka') { buffer = ''; run('naka'); }
  });

  let clicks = 0, reset;
  document.querySelector('body > header')?.addEventListener('click', () => {
    clearTimeout(reset);
    if (++clicks >= 5) { clicks = 0; run('naka'); }
    else reset = setTimeout(() => { clicks = 0; }, 1500);
  });
})();
