const DEFAULTS = {
  bionic: true, intensity: 45,
  ruler: false, rulerHeight: 90,
  focusBlock: false,
  typography: true,
  progress: true,
  calm: false
};
const $ = (id) => document.getElementById(id);
let settings = { ...DEFAULTS };
let sites = {};
let tab = null;
let host = '';

function saveSettings() { chrome.storage.sync.set({ settings }); }

function renderPreview() {
  const text = 'Ler documentação com foco fica bem mais fácil assim.';
  const el = $('preview');
  el.textContent = '';
  for (const part of text.split(/([\p{L}\p{N}]+)/u)) {
    if (!/[\p{L}\p{N}]/u.test(part)) { el.append(part); continue; }
    const n = part.length <= 3 ? 1 : Math.max(1, Math.min(part.length - 1, Math.round(part.length * settings.intensity / 100)));
    const b = document.createElement('b');
    b.textContent = part.slice(0, n);
    el.append(b, part.slice(n));
  }
}

function render() {
  document.querySelectorAll('[data-key]').forEach((el) => { el.checked = !!settings[el.dataset.key]; });
  $('intensity').value = settings.intensity;
  $('intensityOut').textContent = settings.intensity + '%';
  $('rulerHeight').value = settings.rulerHeight;
  $('rulerHeightOut').textContent = settings.rulerHeight + 'px';
  renderPreview();
}

async function send(msg) {
  return chrome.tabs.sendMessage(tab.id, msg);
}

// Abas abertas antes da instalação não têm o script: injeta na hora.
async function ensureContentScript() {
  try { return await send({ type: 'getState' }); } catch (_) {}
  await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['content.css'] });
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
  await new Promise((r) => setTimeout(r, 100));
  return await send({ type: 'getState' });
}

async function setPageEnabled(v) {
  try { await send({ type: 'setEnabled', value: v }); } catch (_) {}
  $('enabled').checked = v;
}

/* ---------- Timer ---------- */
let timerInterval = null;
function renderTimer(timer) {
  clearInterval(timerInterval);
  const running = timer && timer.end > Date.now();
  $('timerButtons').style.display = running ? 'none' : 'flex';
  $('timerRunning').style.display = running ? 'flex' : 'none';
  if (!running) return;
  const tick = () => {
    const s = Math.max(0, Math.round((timer.end - Date.now()) / 1000));
    $('timerLeft').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    if (s === 0) renderTimer(null);
  };
  tick();
  timerInterval = setInterval(tick, 1000);
}

document.querySelectorAll('#timerButtons button').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const minutes = Number(btn.dataset.min);
    await chrome.runtime.sendMessage({ type: 'timerStart', minutes });
    renderTimer({ end: Date.now() + minutes * 60000, minutes });
  });
});
$('timerStop').addEventListener('click', async () => {
  await chrome.runtime.sendMessage({ type: 'timerStop' });
  renderTimer(null);
});

/* ---------- Eventos ---------- */
document.querySelectorAll('[data-key]').forEach((el) => {
  el.addEventListener('change', async () => {
    settings[el.dataset.key] = el.checked;
    saveSettings();
    // Ligar uma ferramenta já ativa o modo leitura na página
    if (el.checked && !$('enabled').checked && tab) await setPageEnabled(true);
  });
});

for (const [id, unit] of [['intensity', '%'], ['rulerHeight', 'px']]) {
  $(id).addEventListener('input', () => {
    $(id + 'Out').textContent = $(id).value + unit;
    if (id === 'intensity') { settings.intensity = Number($(id).value); renderPreview(); }
  });
  $(id).addEventListener('change', () => { settings[id] = Number($(id).value); saveSettings(); });
}

$('enabled').addEventListener('change', () => setPageEnabled($('enabled').checked));

$('always').addEventListener('change', async () => {
  if ($('always').checked) {
    sites[host] = true;
    await setPageEnabled(true);
  } else delete sites[host];
  chrome.storage.sync.set({ sites });
});

/* ---------- Início ---------- */
(async () => {
  const data = await chrome.storage.sync.get({ settings: DEFAULTS, sites: {} });
  settings = { ...DEFAULTS, ...data.settings };
  sites = data.sites;
  render();

  const { timer } = await chrome.storage.local.get('timer');
  renderTimer(timer);

  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const url = new URL(tab.url);
    host = url.hostname;
    $('host').textContent = host || url.protocol;
    if (!/^(https?|file):$/.test(url.protocol)) throw new Error('unsupported');
    const state = await ensureContentScript();
    $('enabled').checked = !!state?.enabled;
    $('always').checked = !!sites[host];
  } catch (_) {
    document.body.classList.add('unsupported');
  }
})();
