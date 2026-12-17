// Sync layer. Today only "local" exists; the provider interface is what a
// Melon integration plugs into later (see README, "Melon sync").
//
// A provider is { id, name, available, pull(settings) -> partial, push(settings) }.
// pull returns only the parts it owns (e.g. { names: { overrides } }), which
// are merged over the local settings, so providers never clobber each other.
(() => {
  const BI = (globalThis.BI ||= {});
  const FORMAT = 'betterits-export';

  const providers = {
    local: {
      id: 'local',
      name: 'Alleen deze browser',
      available: true,
      async pull() {
        return {};
      },
      async push() {},
    },
    melon: {
      id: 'melon',
      name: 'Melon',
      available: false,
      async pull() {
        throw new Error('Melon-sync bestaat nog niet.');
      },
      async push() {
        throw new Error('Melon-sync bestaat nog niet.');
      },
    },
  };

  // The shareable part of the settings, in a shape Melon can read directly:
  // subject overrides as { code: { nl, en } } like Melon's subjects.Name.
  function exportData(settings, version) {
    return {
      format: FORMAT,
      version: 1,
      app: version || '',
      exportedAt: new Date().toISOString(),
      settings: {
        features: settings.features,
        theme: { id: settings.theme.id, font: settings.theme.font, accent: settings.theme.accent, customCss: settings.theme.customCss, imported: settings.theme.imported },
      },
      subjects: settings.names.overrides,
    };
  }

  function importData(current, json) {
    let data;
    try {
      data = typeof json === 'string' ? JSON.parse(json) : json;
    } catch {
      return { error: 'Dit is geen geldige JSON.' };
    }
    if (!data || data.format !== FORMAT) return { error: 'Dit is geen betterits-export.' };
    const merged = {
      ...current,
      features: data.settings?.features ?? current.features,
      theme: data.settings?.theme ?? current.theme,
      names: { overrides: data.subjects ?? current.names.overrides },
    };
    return { settings: BI.settings.coerce(merged) };
  }

  async function pullAndMerge(settings) {
    const p = providers[settings.sync.provider] || providers.local;
    if (!p.available) return settings;
    const partial = await p.pull(settings);
    return BI.settings.coerce({ ...settings, ...partial });
  }

  BI.sync = { providers, exportData, importData, pullAndMerge, FORMAT };
})();
