importScripts('shared/registry.js', 'shared/themes.js', 'shared/fonts.js', 'shared/settings.js');

const BI = globalThis.BI;
const LOGS = 'bi:logs';
const PROBES = 'bi:probes';
const CODES = 'bi:codes';
const MAX_LOGS = 400;

// Writes are queued so log bursts from many frames never race each other.
let queue = Promise.resolve();
const enqueue = (fn) => (queue = queue.then(fn).catch((e) => console.warn('[betterits]', e)));

async function syncRules(s) {
  const want = !s.paused && !s.safeMode && s.features.immersiveBlock.enabled;
  const enabled = await chrome.declarativeNetRequest.getEnabledRulesets();
  const has = enabled.includes('immersive');
  if (want && !has) await chrome.declarativeNetRequest.updateEnabledRulesets({ enableRulesetIds: ['immersive'] });
  if (!want && has) await chrome.declarativeNetRequest.updateEnabledRulesets({ disableRulesetIds: ['immersive'] });
}

BI.settings.load().then(syncRules);
BI.settings.onChange(syncRules);

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === 'install') chrome.runtime.openOptionsPage();
  syncRules(await BI.settings.load());
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || typeof msg.type !== 'string') return;
  switch (msg.type) {
    case 'bi:openOptions':
      chrome.runtime.openOptionsPage();
      break;
    case 'bi:log':
      enqueue(async () => {
        const got = await chrome.storage.local.get(LOGS);
        const logs = got[LOGS] || [];
        logs.push(msg.entry);
        await chrome.storage.local.set({ [LOGS]: logs.slice(-MAX_LOGS) });
      });
      break;
    case 'bi:probe':
      enqueue(async () => {
        const got = await chrome.storage.local.get(PROBES);
        const probes = got[PROBES] || {};
        const key = `${msg.host}${msg.page}`;
        probes[key] = { at: Date.now(), results: { ...(probes[key]?.results || {}), ...msg.results } };
        const keys = Object.keys(probes).sort((a, b) => probes[b].at - probes[a].at).slice(0, 60);
        await chrome.storage.local.set({ [PROBES]: Object.fromEntries(keys.map((k) => [k, probes[k]])) });
      });
      break;
    case 'bi:codes':
      enqueue(async () => {
        const got = await chrome.storage.local.get(CODES);
        const codes = got[CODES] || {};
        for (const c of (msg.codes || []).slice(0, 200)) codes[c.subject] = { ...c, at: Date.now() };
        await chrome.storage.local.set({ [CODES]: codes });
      });
      break;
    case 'bi:clearLogs':
      enqueue(() => chrome.storage.local.remove([LOGS, PROBES])).then(() => reply(true));
      return true;
  }
});
