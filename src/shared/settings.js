// One settings object in chrome.storage.local, coerced against the feature
// catalogue on every read so a broken import or an old version can never hand
// a feature the wrong type.
(() => {
  const BI = (globalThis.BI ||= {});
  const KEY = 'bi:settings';
  const SCHEMA_VERSION = 1;

  function featureDefaults(f) {
    const out = { enabled: !!f.default };
    for (const [k, s] of Object.entries(f.settings || {})) out[k] = clone(s.default);
    return out;
  }

  function defaults() {
    return {
      v: SCHEMA_VERSION,
      paused: false,
      safeMode: false,
      features: Object.fromEntries(BI.FEATURES.map((f) => [f.id, featureDefaults(f)])),
      theme: { id: 'default', font: 'default', accent: '', customCss: '', imported: [] },
      names: { overrides: {} },
      sync: { provider: 'local', melonUrl: 'https://melon.matthiaz.dev' },
    };
  }

  const clone = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const HEX = /^#[0-9a-f]{6}$/i;

  function coerceSetting(s, v) {
    switch (s.type) {
      case 'boolean':
        return typeof v === 'boolean' ? v : s.default;
      case 'number': {
        const n = typeof v === 'number' && Number.isFinite(v) ? v : s.default;
        return Math.min(s.max ?? Infinity, Math.max(s.min ?? -Infinity, n));
      }
      case 'select':
        return s.options.some((o) => o.value === v) ? v : s.default;
      case 'color':
        return typeof v === 'string' && (v === '' || HEX.test(v)) ? v : s.default;
      case 'text':
        return typeof v === 'string' ? v.slice(0, s.maxLength ?? 4000) : s.default;
      case 'names': {
        if (!isObj(v)) return clone(s.default);
        const out = {};
        for (const [k, name] of Object.entries(v).slice(0, 500)) {
          if (typeof name === 'string' && name && name.length <= 100) out[String(k).slice(0, 40)] = name;
        }
        return out;
      }
      default:
        return s.default;
    }
  }

  function coerceOverrides(v) {
    const out = {};
    if (!isObj(v)) return out;
    for (const [k, n] of Object.entries(v).slice(0, 500)) {
      const key = String(k).trim().toLowerCase().slice(0, 20);
      if (!key || !isObj(n)) continue;
      const nl = typeof n.nl === 'string' ? n.nl.trim().slice(0, 80) : '';
      const en = typeof n.en === 'string' ? n.en.trim().slice(0, 80) : '';
      if (nl || en) out[key] = { nl, en };
    }
    return out;
  }

  function coerce(raw) {
    const d = defaults();
    if (!isObj(raw)) return d;
    const out = d;
    out.paused = raw.paused === true;
    out.safeMode = raw.safeMode === true;
    for (const f of BI.FEATURES) {
      const r = isObj(raw.features) && isObj(raw.features[f.id]) ? raw.features[f.id] : {};
      const target = out.features[f.id];
      if (typeof r.enabled === 'boolean') target.enabled = r.enabled;
      for (const [k, s] of Object.entries(f.settings || {})) if (k in r) target[k] = coerceSetting(s, r[k]);
    }
    if (isObj(raw.theme)) {
      const imported = Array.isArray(raw.theme.imported)
        ? raw.theme.imported.map((t) => BI.themes.parseThemeFile(t).theme).filter(Boolean).slice(0, 30)
        : [];
      out.theme.imported = imported;
      const ids = new Set(BI.themes.allThemes(out).map((t) => t.id));
      if (typeof raw.theme.id === 'string' && ids.has(raw.theme.id)) out.theme.id = raw.theme.id;
      if (typeof raw.theme.accent === 'string' && (raw.theme.accent === '' || HEX.test(raw.theme.accent))) out.theme.accent = raw.theme.accent;
      if (BI.fonts && BI.fonts.FONTS.some((f) => f.id === raw.theme.font)) out.theme.font = raw.theme.font;
      if (typeof raw.theme.customCss === 'string') out.theme.customCss = raw.theme.customCss.slice(0, 100000);
    }
    if (isObj(raw.names)) out.names.overrides = coerceOverrides(raw.names.overrides);
    if (isObj(raw.sync)) {
      if (['local', 'melon'].includes(raw.sync.provider)) out.sync.provider = raw.sync.provider;
      if (typeof raw.sync.melonUrl === 'string' && /^https:\/\//.test(raw.sync.melonUrl)) out.sync.melonUrl = raw.sync.melonUrl.slice(0, 200);
    }
    return out;
  }

  async function load() {
    const got = await chrome.storage.local.get(KEY);
    return coerce(got[KEY]);
  }

  async function save(settings) {
    await chrome.storage.local.set({ [KEY]: coerce(settings) });
  }

  function onChange(cb) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[KEY]) cb(coerce(changes[KEY].newValue));
    });
  }

  BI.settings = { KEY, defaults, coerce, coerceOverrides, load, save, onChange, featureDefaults };
})();
