(() => {
  'use strict';
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const root = document.documentElement;

  /* 1. ORDENACIÓN DE DIRECTORIO APACHE */
  const indexNav = $('main > section:has(> nav) > nav');
  const sortButtons = indexNav ? $$('p > button[value]', indexNav) : [];
  let sortColumn = '';
  let sortDirection = 'asc';
  const sorter = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

  function sortDirectory(column, direction) {
    if (!indexNav) return;
    const lists = [$(':scope > ul', indexNav), ...$$('details > ul', indexNav)];
    const getKey = (li, col) => {
      const summary = $(':scope > details > summary', li);
      const scope = summary || li;
      if (col === 'date') return $(':scope > time', scope)?.dateTime || '';
      if (col === 'type') {
        return (summary
          ? $(':scope > span:nth-of-type(2)', summary)
          : $(':scope > span', li))?.textContent.trim() || '';
      }
      return (summary
        ? $(':scope > span:first-child', summary)
        : $(':scope > a', li))?.textContent.trim() || '';
    };
    lists.forEach((list) => {
      if (!list) return;
      const items = Array.from(list.children).filter((li) => li.tagName === 'LI');
      items.sort((a, b) => direction * sorter.compare(getKey(a, column), getKey(b, column)));
      list.append(...items);
    });
  }

  sortButtons.forEach((button) => {
    button.setAttribute('aria-label', `Ordenar por ${button.textContent.trim()}`);
    button.addEventListener('click', () => {
      const selected = button.value;
      sortDirection = sortColumn === selected
        ? (sortDirection === 'asc' ? 'desc' : 'asc')
        : (selected === 'date' ? 'desc' : 'asc');
      sortColumn = selected;
      sortDirectory(selected, sortDirection === 'asc' ? 1 : -1);

      sortButtons.forEach((b) => {
        const isActive = b === button;
        b.setAttribute('aria-label', isActive
          ? `${b.textContent.trim()}: orden ${sortDirection === 'asc' ? 'ascendente' : 'descendente'}. Pulsar para invertir.`
          : `Ordenar por ${b.textContent.trim()}`);
      });
    });
  });

  /* 2. FILTROS DE BLOG POR ETIQUETAS SEMÁNTICAS
     Identificador técnico: minúsculas, sin tildes, con guiones.
     La etiqueta visible sigue traducida en el HTML. */
  const normalizeTag = (value = '') => String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const blogSection = $('main > section:has(> search)');
  const filterFieldset = blogSection ? $('search fieldset', blogSection) : null;
  const blogArticles = blogSection ? $$('article', blogSection) : [];

  const getArticleTags = (art) =>
    $$(':scope > ul button', art).map((b) =>
      normalizeTag(b.textContent.replace(/^\[|\]$/g, '').trim())
    );

  function applyBlogFilter(chosen, syncUrl = true) {
    if (!filterFieldset) return;
    const radios = $$('input[type="radio"]', filterFieldset);
    if (!radios.length) return;

    const defaultTag = normalizeTag(radios[0].value); // all / todos, según idioma
    const selected = normalizeTag(chosen || defaultTag);
    const targetTag = radios.some((r) => normalizeTag(r.value) === selected)
      ? selected : defaultTag;

    radios.forEach((radio) => {
      radio.checked = normalizeTag(radio.value) === targetTag;
    });
    blogArticles.forEach((art) => {
      art.hidden = targetTag !== defaultTag && !getArticleTags(art).includes(targetTag);
    });
    if (syncUrl && 'replaceState' in history) {
      const url = new URL(location.href);
      url.searchParams.set('tag', targetTag); // incluso ?tag=all / ?tag=todos
      history.replaceState(null, '', url);
    }
  }

  if (filterFieldset) {
    const initialTag = new URLSearchParams(location.search).get('tag');
    if (initialTag !== null) applyBlogFilter(initialTag); // normaliza también URLs antiguas
  }

  filterFieldset?.closest('form')?.addEventListener('submit', (e) => e.preventDefault());
  filterFieldset?.addEventListener('change', (e) => {
    const radio = e.target.closest('input[type="radio"]');
    if (radio) applyBlogFilter(radio.value);
  });

  document.addEventListener('click', (e) => {
    const tagBtn = e.target.closest('article ul button');
    if (!tagBtn) return;
    const tag = normalizeTag(tagBtn.textContent.replace(/^\[|\]$/g, '').trim());
    if (blogSection) {
      applyBlogFilter(tag);
    } else {
      const blogUrl = root.lang.toLowerCase().startsWith('es') ? '/es/blog' : '/blog';
      location.href = `${blogUrl}?tag=${encodeURIComponent(tag)}`;
    }
  });

  /* 3. ESTADÍSTICAS DEL ARTÍCULO + SCROLL-SPY CON INTERSECTION OBSERVER */
  const fullArticle = $('main > article');
  if (fullArticle) {
    const statsEl = $(':scope > header > time + span', fullArticle);
    if (statsEl) {
      const words = fullArticle.textContent.trim().split(/\s+/).filter(Boolean).length;
      const mins = Math.max(1, Math.round(words / 200));
      const kb = (fullArticle.innerHTML.length / 1024).toFixed(1);
      statsEl.textContent = ` · ~${mins} min · ${words} palabras · ${kb} KB`;
    }

    const tocLinks = $$(':scope > nav a', fullArticle);
    const headings = tocLinks
      .map((a) => document.getElementById(a.getAttribute('href').slice(1)))
      .filter(Boolean);

    if (headings.length && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (!visible) return;
        tocLinks.forEach((link) => {
          if (link.getAttribute('href') === `#${visible.target.id}`) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      }, { rootMargin: '0px 0px -75% 0px' });

      headings.forEach((h) => observer.observe(h));
    }
  }

  /* 4. BOTONES CTA (RESPUESTA INP INSTANTÁNEA + RELOJ DE ARENA VISUAL 350ms) */
  let busyTimer = 0;
  const flashWaitCursor = (ms = 350) => {
    clearTimeout(busyTimer);
    root.setAttribute('aria-busy', 'true');
    busyTimer = setTimeout(() => root.removeAttribute('aria-busy'), ms);
  };

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (!ok) throw new Error('copy-failed');
  }

  $$('pre + button').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const code = btn.previousElementSibling?.querySelector('code');
      if (!code) return;
      flashWaitCursor();
      try {
        await copyText(code.textContent);
        btn.textContent = 'Copied!';
        setTimeout(() => (btn.textContent = 'Copy'), 1600);
      } catch {
        btn.textContent = 'Error';
      }
    });
  });

  $$('article aside button').forEach((buyBtn) => {
    buyBtn.addEventListener('click', () => {
      flashWaitCursor();
      buyBtn.textContent = 'RESERVADO — hola@chensio.com';
    });
  });

  /* 5. TEMA CLARO / OSCURO PERSISTENTE */
  const themeBtns = $$('footer button[value]');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');

  const syncThemeUI = () => {
    const isDark = root.dataset.theme === 'dark' || (!root.dataset.theme && systemDark.matches);
    themeBtns.forEach((btn) => btn.setAttribute('aria-pressed', String((btn.value === 'dark') === isDark)));
  };

  themeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      root.dataset.theme = btn.value;
      try { localStorage.setItem('chensio-theme', btn.value); } catch {}
      syncThemeUI();
    });
  });

  systemDark.addEventListener('change', syncThemeUI);
  syncThemeUI();

  
/* 6. TELEMETRÍA EN EL PIE */
const tel = $('body > footer > p:nth-child(2)');
if (tel) {
  const ms = Math.max(1, Math.round(performance.now() - (window.__t0 || 0)));

  const renderTelemetry = () => {
    const lang = document.documentElement.lang.toLowerCase();
    const label = lang.startsWith('en') ? 'loaded in' : 'cargado en';

    const nav = performance.getEntriesByType?.('navigation')[0];
    const netBytes = nav?.transferSize || nav?.encodedBodySize || nav?.decodedBodySize;

    if (netBytes > 0) {
      tel.textContent = `${(netBytes / 1024).toFixed(1)} KB · ${label} ${ms} ms`;
    } else {
      const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 0));
      idle(() => {
        const kb = (document.documentElement.outerHTML.length / 1024).toFixed(1);
        tel.textContent = `${kb} KB · ${label} ${ms} ms`;
      });
    }
  };

  if (document.readyState === 'complete') renderTelemetry();
  else window.addEventListener('load', renderTelemetry, { once: true });
}
})();

