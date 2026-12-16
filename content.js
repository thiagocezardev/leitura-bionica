(() => {
  if (window.__leituraBionica) return;
  window.__leituraBionica = true;

  const DEFAULTS = {
    bionic: true, intensity: 45,
    ruler: false, rulerHeight: 90,
    focusBlock: false,
    typography: true,
    progress: true,
    calm: false
  };
  const host = location.hostname;
  let settings = { ...DEFAULTS };
  let enabled = false;

  // Elementos que nunca devem ser alterados (código de documentação, campos, etc.)
  const SKIP = 'script,style,noscript,template,textarea,input,select,option,code,pre,kbd,samp,var,tt,svg,math,canvas,iframe,[contenteditable=""],[contenteditable="true"],[data-lb],#lb-ui';
  const BLOCKS = 'p,li,h1,h2,h3,h4,h5,h6,pre,blockquote,dd,dt,td,th,figcaption,summary,table';
  const WORD = /[\p{L}\p{M}\p{N}]+/gu; // inclui acentos (ç, ã, é...)
  const HAS_WORD = /[\p{L}\p{N}]/u;

  /* ================= Leitura biônica ================= */
  let bionicOn = false, bionicIntensity = null, gen = 0;

  function boldLen(len) {
    if (len <= 3) return 1;
    return Math.max(1, Math.min(len - 1, Math.round(len * settings.intensity / 100)));
  }

  function transform(node) {
    const text = node.nodeValue;
    if (!HAS_WORD.test(text)) return;
    const span = document.createElement('span');
    span.setAttribute('data-lb', '');
    let last = 0, m;
    WORD.lastIndex = 0;
    while ((m = WORD.exec(text))) {
      if (m.index > last) span.append(text.slice(last, m.index));
      const w = m[0], n = boldLen(w.length);
      const b = document.createElement('b');
      b.className = 'lb-b';
      b.textContent = w.slice(0, n);
      span.append(b);
      if (n < w.length) span.append(w.slice(n));
      last = m.index + w.length;
    }
    if (last < text.length) span.append(text.slice(last));
    node.replaceWith(span);
  }

  function collect(root) {
    const out = [];
    const start = root.nodeType === 3 ? root.parentElement : root;
    if (!start || start.closest(SKIP)) return out;
    if (root.nodeType === 3) { out.push(root); return out; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (n.nodeType === 1) return n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    while (walker.nextNode()) out.push(walker.currentNode);
    return out;
  }

  // Processa em lotes para não travar páginas grandes de documentação
  function processBionic(root) {
    const myGen = gen;
    const nodes = collect(root);
    let i = 0;
    (function step() {
      if (myGen !== gen) return;
      const end = Math.min(i + 400, nodes.length);
      for (; i < end; i++) {
        const n = nodes[i];
        if (n.isConnected && n.parentElement && !n.parentElement.closest('[data-lb]')) transform(n);
      }
      if (i < nodes.length) setTimeout(step, 0);
    })();
  }

  function revertBionic() {
    gen++;
    document.querySelectorAll('span[data-lb]').forEach((s) => s.replaceWith(document.createTextNode(s.textContent)));
  }

  // Conteúdo carregado depois (sites de docs em SPA: React, Vue, Docusaurus...)
  let pending = [], pendingTimer = null;
  const observer = new MutationObserver((muts) => {
    if (!bionicOn) return;
    for (const mu of muts) {
      for (const n of mu.addedNodes) {
        if (n.nodeType === 1 && !n.hasAttribute('data-lb') && n.id !== 'lb-ui') pending.push(n);
        else if (n.nodeType === 3 && !n.parentElement?.closest('[data-lb]')) pending.push(n);
      }
    }
    if (pending.length && !pendingTimer) {
      pendingTimer = setTimeout(() => {
        const batch = pending; pending = []; pendingTimer = null;
        batch.forEach((n) => n.isConnected && processBionic(n));
        scheduleWordCount();
      }, 150);
    }
  });

  /* ================= Régua de leitura ================= */
  let ui = null, shadeTop, shadeBottom, progressBar, timeBadge;
  let mouseY = window.innerHeight / 3, rulerOn = false, rafPending = false;

  function ensureUI() {
    if (ui && ui.isConnected) return;
    ui = document.createElement('div');
    ui.id = 'lb-ui';
    shadeTop = Object.assign(document.createElement('div'), { className: 'lb-shade lb-shade-top' });
    shadeBottom = Object.assign(document.createElement('div'), { className: 'lb-shade lb-shade-bottom' });
    progressBar = Object.assign(document.createElement('div'), { className: 'lb-progress' });
    timeBadge = Object.assign(document.createElement('div'), { className: 'lb-time' });
    ui.append(shadeTop, shadeBottom, progressBar, timeBadge);
    document.documentElement.append(ui);
  }

  function drawRuler() {
    rafPending = false;
    if (!rulerOn) return;
    const h = settings.rulerHeight;
    const top = Math.max(0, mouseY - h / 2);
    shadeTop.style.height = top + 'px';
    shadeBottom.style.height = Math.max(0, window.innerHeight - (top + h)) + 'px';
  }
  function onMouseMove(e) {
    mouseY = e.clientY;
    if (!rafPending) { rafPending = true; requestAnimationFrame(drawRuler); }
  }
  function setRuler(on) {
    rulerOn = on;
    if (on) ensureUI();
    if (ui) { shadeTop.style.display = shadeBottom.style.display = on ? 'block' : 'none'; }
    if (on) { window.addEventListener('mousemove', onMouseMove, { passive: true }); drawRuler(); }
    else window.removeEventListener('mousemove', onMouseMove);
  }

  /* ================= Foco no parágrafo ================= */
  let focused = null;
  function setFocusEl(el) {
    if (focused === el) return;
    focused?.classList.remove('lb-focus');
    focused = el;
    el?.classList.add('lb-focus');
    document.documentElement.classList.toggle('lb-has-focus', !!el);
  }
  function onMouseOver(e) {
    const el = e.target.closest?.(BLOCKS);
    if (el && !el.closest('#lb-ui')) {
      // usa o bloco mais interno (ex.: <p> dentro de <li>)
      setFocusEl(el);
    }
  }
  function leafBlocks() {
    return [...document.body.querySelectorAll(BLOCKS)].filter((el) =>
      !el.querySelector(BLOCKS) && el.offsetParent !== null && el.textContent.trim());
  }
  function moveFocus(dir) {
    const list = leafBlocks();
    if (!list.length) return;
    let idx = focused ? list.indexOf(focused) : -1;
    if (idx === -1) {
      // começa pelo primeiro bloco visível
      idx = list.findIndex((el) => el.getBoundingClientRect().top >= 0);
      if (idx === -1) idx = 0;
    } else idx = Math.min(list.length - 1, Math.max(0, idx + dir));
    setFocusEl(list[idx]);
    list[idx].scrollIntoView({ block: 'center', behavior: settings.calm ? 'auto' : 'smooth' });
  }
  function onKeyDown(e) {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    e.preventDefault();
    moveFocus(e.key === 'ArrowDown' ? 1 : -1);
  }
  let focusOn = false;
  function setFocusMode(on) {
    if (on === focusOn) return;
    focusOn = on;
    document.documentElement.classList.toggle('lb-dim', on);
    if (on) {
      document.addEventListener('mouseover', onMouseOver, { passive: true });
      document.addEventListener('keydown', onKeyDown, true);
    } else {
      document.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('keydown', onKeyDown, true);
      setFocusEl(null);
    }
  }

  /* ================= Progresso + tempo restante ================= */
  let progressOn = false, totalWords = 0, wcTimer = null;
  const WPM = 200;

  function countWords() {
    const root = document.querySelector('main, article, [role="main"]') || document.body;
    totalWords = (root.innerText.match(/[\p{L}\p{N}]+/gu) || []).length;
    updateProgress();
  }
  function scheduleWordCount() {
    if (!progressOn) return;
    clearTimeout(wcTimer);
    wcTimer = setTimeout(countWords, 1500);
  }
  function updateProgress() {
    if (!progressOn || !ui) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, window.scrollY / max) : 1;
    progressBar.style.width = (p * 100).toFixed(1) + '%';
    if (p > 0.98) timeBadge.textContent = '✓ Fim da página';
    else {
      const mins = Math.max(1, Math.ceil((totalWords * (1 - p)) / WPM));
      timeBadge.textContent = `${Math.round(p * 100)}% · ~${mins} min restantes`;
    }
  }
  function onScroll() { requestAnimationFrame(updateProgress); }
  function setProgress(on) {
    if (on === progressOn) return;
    progressOn = on;
    if (on) {
      ensureUI();
      progressBar.style.display = timeBadge.style.display = 'block';
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      countWords();
    } else {
      if (ui) progressBar.style.display = timeBadge.style.display = 'none';
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    }
  }

  /* ================= Aplicar estado ================= */
  function apply() {
    const root = document.documentElement;
    root.classList.toggle('lb-typo', enabled && settings.typography);
    root.classList.toggle('lb-calm', enabled && settings.calm);
    if (enabled && settings.calm) {
      document.querySelectorAll('video').forEach((v) => { if (!v.paused && v.muted) v.pause(); });
    }

    const wantBionic = enabled && settings.bionic;
    if (wantBionic && (!bionicOn || bionicIntensity !== settings.intensity)) {
      if (bionicOn) revertBionic();
      bionicOn = true; bionicIntensity = settings.intensity;
      processBionic(document.body);
      observer.observe(document.body, { childList: true, subtree: true });
    } else if (!wantBionic && bionicOn) {
      bionicOn = false; observer.disconnect(); revertBionic();
    }

    setRuler(enabled && settings.ruler);
    setFocusMode(enabled && settings.focusBlock);
    setProgress(enabled && settings.progress);
    if (rulerOn) drawRuler();
  }

  function setEnabled(v) { enabled = v; apply(); }

  chrome.storage.sync.get({ settings: DEFAULTS, sites: {} }, (data) => {
    settings = { ...DEFAULTS, ...data.settings };
    if (data.sites[host]) setEnabled(true);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.settings) {
      settings = { ...DEFAULTS, ...changes.settings.newValue };
      apply();
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'getState') sendResponse({ enabled, host });
    else if (msg.type === 'setEnabled') { setEnabled(!!msg.value); sendResponse({ enabled }); }
    else if (msg.type === 'toggle') { setEnabled(!enabled); sendResponse({ enabled }); }
    else if (msg.type === 'toggleFeature') {
      const turningOn = !settings[msg.key];
      const next = { ...settings, [msg.key]: turningOn };
      if (turningOn && !enabled) enabled = true;
      chrome.storage.sync.set({ settings: next }); // onChanged chama apply()
      sendResponse({ ok: true });
    }
    return false;
  });
})();
