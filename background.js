// Atalhos de teclado + timer de foco (pomodoro).

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  const msg =
    command === 'toggle-reading' ? { type: 'toggle' } :
    command === 'toggle-ruler'   ? { type: 'toggleFeature', key: 'ruler' } :
    command === 'toggle-focus'   ? { type: 'toggleFeature', key: 'focusBlock' } : null;
  if (!msg) return;
  try { await chrome.tabs.sendMessage(tab.id, msg); } catch (_) { /* página sem suporte */ }
});

async function updateBadge() {
  const { timer } = await chrome.storage.local.get('timer');
  if (!timer) { chrome.action.setBadgeText({ text: '' }); return; }
  const left = Math.max(0, Math.ceil((timer.end - Date.now()) / 60000));
  chrome.action.setBadgeBackgroundColor({ color: '#6d5dfc' });
  chrome.action.setBadgeText({ text: left + 'm' });
}

async function stopTimer() {
  await chrome.alarms.clear('lb-end');
  await chrome.alarms.clear('lb-tick');
  await chrome.storage.local.remove('timer');
  chrome.action.setBadgeText({ text: '' });
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg.type === 'timerStart') {
      const end = Date.now() + msg.minutes * 60000;
      await chrome.storage.local.set({ timer: { end, minutes: msg.minutes } });
      chrome.alarms.create('lb-end', { when: end });
      chrome.alarms.create('lb-tick', { periodInMinutes: 1 });
      await updateBadge();
    } else if (msg.type === 'timerStop') {
      await stopTimer();
    }
    sendResponse({ ok: true });
  })();
  return true;
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'lb-tick') return updateBadge();
  if (alarm.name === 'lb-end') {
    const { timer } = await chrome.storage.local.get('timer');
    await stopTimer();
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icon128.png',
      title: 'Bloco de foco concluído 🎉',
      message: `Você focou por ${timer?.minutes ?? ''} minutos. Levante, beba água e descanse uns 5 minutos.`,
      priority: 2
    });
  }
});

chrome.runtime.onStartup.addListener(updateBadge);
