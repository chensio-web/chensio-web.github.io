const RandomTxt = (() => {
  const KEY = 'chensio.random.txt.v1';
  const DATE_KEY = KEY + '.updatedAt';
  const CACHE_KEY = KEY + '.sharedCache';
  const DRAFT_KEY = KEY + '.sharedDraft';
  const API = 'https://api.chensio.com/random';
  const MAX_LENGTH = 8192;
  const SAVE_DELAY = 3000;
  const LIVE = ['https://chensio.com', 'https://www.chensio.com'].includes(location.origin);
  let dialog, editor, status, counter, session;
  let closingSave = Promise.resolve();

  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
  const remove = key => { try { localStorage.removeItem(key); } catch {} };
  const readObject = key => { try { return JSON.parse(read(key)); } catch { return null; } };
  const valid = data => data && typeof data.text === 'string' && data.text.length <= MAX_LENGTH && Number.isSafeInteger(data.version) && data.version >= 0;
  const active = s => session === s && !!dialog;

  function say(s, label) {
    if (!active(s)) return;
    status.textContent = label;
    const action = label.includes('pulsa aquí');
    if (action) {
      status.setAttribute('role', 'button');
      status.tabIndex = 0;
      status.style.cursor = 'pointer';
    } else {
      status.removeAttribute('role');
      status.removeAttribute('tabindex');
      status.style.cursor = '';
    }
  }

  function dateTime(value) {
    if (!value || !Number.isFinite(Date.parse(value))) return null;
    return new Intl.DateTimeFormat('es-ES', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date(value));
  }

  function counts() {
    if (!editor) return;
    const value = editor.value.trim();
    const words = value ? value.split(/\s+/u).length : 0;
    counter.textContent = `${words} palabras · ${editor.value.length} caracteres`;
  }

  function showSaved(s) {
    const time = dateTime(s.remote ? s.base?.updatedAt : read(DATE_KEY));
    const place = s.remote && s.base?.country ? `${s.base.country} · ` : '';
    const mode = s.remote ? 'COMPARTIDO' : 'LOCAL';
    say(s, time ? `${mode} · última edición: ${place}${time}` : `${mode} · sin fecha de edición`);
  }

  function keepDraft(s) {
    const version = s.conflict && s.draftVersion !== undefined
      ? s.draftVersion
      : !s.remote && s.offlineDraftVersion !== undefined
        ? s.offlineDraftVersion : s.base?.version ?? null;

    return write(DRAFT_KEY, JSON.stringify({
      text: s.text,
      version
    }));
  }

  function localNotice(s, reason) {
    say(s, keepDraft(s)
      ? `LOCAL · borrador guardado; ${reason}`
      : `SIN GUARDAR · ${reason}; almacenamiento local no disponible`);
  }

  function remember(s) {
    if (s.base) write(CACHE_KEY, JSON.stringify(s.base));

    if (s.base && s.text === s.base.text) {
      remove(DRAFT_KEY);
      s.dirty = false;
    } else if (s.dirty) {
      keepDraft(s);
    }
  }

  async function api(method = 'GET', body) {
    return fetch(API, {
      method,
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(8000),
      ...(body ? {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      } : {})
    });
  }

  function schedule(s, delay = SAVE_DELAY) {
    clearTimeout(s.timer);

    if (!s.conflict && active(s))
      s.timer = setTimeout(() => void save(s), delay);
  }

  async function save(s, manual = false) {
    if (!s || s.loading) return;
    clearTimeout(s.timer);

    if (s.inflight) {
      await s.inflight;

      if (s.dirty && (s.closed || manual) && !s.conflict && s.text !== s.sent)
        return save(s, manual);

      return;
    }

    if (!s.dirty || (s.recovered && !manual)) return;
    s.recovered = false;

    if (!LIVE) {
      const ok = write(KEY, s.text);

      if (ok) {
        write(DATE_KEY, new Date().toISOString());
        s.dirty = false;
        showSaved(s);
      } else {
        say(s, 'SIN GUARDAR · almacenamiento local no disponible');
      }

      return;
    }

    if (s.conflict) {
      if (!manual || !active(s)) return;

      if (!confirm('Otra persona ha modificado random.txt. ¿Quieres sustituir el texto compartido por tu borrador?'))
        return;

      s.base = s.conflict;
      s.conflict = null;
      s.draftVersion = undefined;
      s.remote = true;

      keepDraft(s);
    }

    if (!s.remote || !s.base) {
      localNotice(s, 'vuelve a abrir para conectar');
      return;
    }

    const value = s.text;
    s.sent = value;
    const version = s.base.version;

    say(s, 'COMPARTIDO · guardando…');

    s.inflight = (async () => {
      try {
        const response = await api('PUT', {
          text: value,
          version
        });

        if (response.status === 409) {
          const latest = await response.json();

          if (!valid(latest))
            throw new Error('Invalid response');

          s.conflict = latest;
          write(CACHE_KEY, JSON.stringify(latest));
          localNotice(s, 'conflicto; pulsa aquí para resolver');
          return;
        }

        if (response.status === 429) {
          localNotice(s, 'límite temporal; pulsa aquí para reintentar');
          return;
        }

        if (!response.ok)
          throw new Error(`HTTP ${response.status}`);

        const data = await response.json();

        if (!valid(data))
          throw new Error('Invalid response');

        s.base = data;
        s.draftVersion = undefined;
        s.dirty = s.text !== data.text;

        remember(s);

        if (s.dirty) {
          say(s, 'COMPARTIDO · sin guardar…');
          schedule(s);
        } else {
          showSaved(s);
        }

      } catch (error) {
        localNotice(s, 'servidor no disponible; pulsa aquí para reintentar');
        console.warn('random.txt: escritura compartida fallida', error);
      }
    })();

    try {
      await s.inflight;
    } finally {
      s.inflight = null;
    }
  }

  function close() {
    if (!dialog) return;

    const s = session;
    s.closed = true;

    clearTimeout(s.timer);

    if (s.dirty && LIVE)
      keepDraft(s);

    closingSave = Promise.all([
      closingSave,
      save(s).catch(() => {})
    ]).then(() => {});

    if (dialog.open)
      dialog.close();

    dialog.remove();

    dialog = editor = status = counter = session = null;
  }

  async function open() {
    if (dialog) {
      editor.focus();
      return;
    }

    const s = {
      text: '',
      base: null,
      dirty: false,
      remote: false,
      loading: true,
      conflict: null,
      closed: false,
      timer: null,
      inflight: null
    };

    session = s;

    dialog = document.createElement('dialog');
    dialog.id = 'retro-random-dialog';
    dialog.setAttribute('aria-labelledby', 'retro-random-title');

    const header = document.createElement('header');

    const title = document.createElement('strong');
    title.id = 'retro-random-title';
    title.textContent = 'random.txt';

    const closeButton = document.createElement('button');
    closeButton.id = 'retro-random-close';
    closeButton.type = 'button';
    closeButton.textContent = '×';
    closeButton.setAttribute('aria-label', 'Cerrar random.txt');
    closeButton.addEventListener('click', close);

    header.append(title, closeButton);

    header.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target === closeButton) return;

      const rect = dialog.getBoundingClientRect();
      const dx = e.clientX - rect.left;
      const dy = e.clientY - rect.top;

      Object.assign(dialog.style, {
        left: `${rect.left}px`,
        top: `${rect.top}px`,
        margin: '0'
      });

      header.setPointerCapture(e.pointerId);

      const move = (p) => {
        dialog.style.left = `${Math.max(0, Math.min(innerWidth - dialog.offsetWidth, p.clientX - dx))}px`;
        dialog.style.top = `${Math.max(0, Math.min(innerHeight - dialog.offsetHeight, p.clientY - dy))}px`;
      };

      const end = () => {
        header.removeEventListener('pointermove', move);
        header.removeEventListener('pointerup', end);
        header.removeEventListener('pointercancel', end);
      };

      header.addEventListener('pointermove', move);
      header.addEventListener('pointerup', end);
      header.addEventListener('pointercancel', end);
    });

    editor = document.createElement('textarea');
    editor.id = 'retro-random-editor';
    editor.maxLength = MAX_LENGTH;
    editor.spellcheck = false;
    editor.setAttribute('aria-label', 'Contenido de random.txt');
    editor.value = '';
    editor.readOnly = true;

    const footer = document.createElement('footer');

    status = document.createElement('span');
    status.setAttribute('aria-live', 'polite');

    status.addEventListener('click', () => {
      if (status.getAttribute('role') === 'button')
        void save(s, true);
    });

    status.addEventListener('keydown', e => {
      if (status.getAttribute('role') === 'button' && ['Enter', ' '].includes(e.key)) {
        e.preventDefault();
        void save(s, true);
      }
    });

    counter = document.createElement('span');

    footer.append(status, counter);

    dialog.append(header, editor, footer);
    document.body.append(dialog);
    dialog.showModal();

    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      close();
    });

    dialog.addEventListener('pointerdown', (e) => {
      if (e.target === dialog) close();
    });

    dialog.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save(s, true);
      }
    });

    editor.addEventListener('input', () => {
      s.text = editor.value.slice(0, MAX_LENGTH);
      s.dirty = true;
      s.recovered = false;

      counts();

      if (LIVE) {
        const ok = keepDraft(s);

        if (s.conflict) {
          say(s, ok
            ? 'LOCAL · conflicto; pulsa aquí para resolver'
            : 'SIN GUARDAR · conflicto; pulsa aquí para resolver');
        } else {
          say(s, s.remote
            ? 'COMPARTIDO · sin guardar…'
            : (ok ? 'LOCAL · borrador guardado' : 'SIN GUARDAR'));
        }

      } else {
        if (write(KEY, s.text))
          write(DATE_KEY, new Date().toISOString());

        say(s, 'LOCAL · sin guardar…');
      }

      schedule(s, LIVE ? SAVE_DELAY : 800);
    });

    counts();

    say(s, LIVE
      ? 'COMPARTIDO · cargando…'
      : 'LOCAL · cargando…');

    await closingSave;

    if (!active(s)) return;

    if (!LIVE) {
      s.text = (read(KEY) || '').slice(0, MAX_LENGTH);
      s.loading = false;

      editor.value = s.text;
      editor.readOnly = false;

      counts();
      showSaved(s);
      editor.focus();

      return;
    }

    const cached = readObject(CACHE_KEY);
    const draft = readObject(DRAFT_KEY);

    const hasDraft = draft &&
      typeof draft.text === 'string' &&
      draft.text.length <= MAX_LENGTH;

    try {
      const response = await api();

      if (!response.ok)
        throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      if (!valid(data))
        throw new Error('Invalid response');

      if (!active(s)) return;

      s.base = data;
      s.remote = true;
      s.text = data.text;

      if (hasDraft && draft.text !== data.text) {
        if (confirm('Tienes un borrador local sin publicar. ¿Quieres recuperarlo? Cancelar muestra la versión compartida y conserva el borrador hasta que edites.')) {
          s.text = draft.text;
          s.dirty = true;
          s.recovered = true;
          s.draftVersion = draft.version;

          if (draft.version !== data.version)
            s.conflict = data;
        }

      } else if (hasDraft) {
        remove(DRAFT_KEY);
      }

      write(CACHE_KEY, JSON.stringify(data));

      if (s.dirty) {
        say(s, s.conflict
          ? 'LOCAL · conflicto; pulsa aquí para resolver'
          : 'LOCAL · borrador recuperado; pulsa aquí para publicar');
      } else {
        showSaved(s);
      }

    } catch {
      if (!active(s)) return;

      s.base = valid(cached) ? cached : null;

      s.text = hasDraft
        ? draft.text
        : (s.base?.text ?? (read(KEY) || '').slice(0, MAX_LENGTH));

      s.dirty = !!hasDraft;

      if (hasDraft)
        s.offlineDraftVersion = draft.version;

      say(s, 'LOCAL · servidor no disponible');
    }

    if (!active(s)) return;

    s.loading = false;

    editor.value = s.text;
    editor.readOnly = false;

    counts();
    editor.focus();
  }

  return { open };
})();

export default RandomTxt;
