(() => {
  const BI = globalThis.BI;
  const $ = (sel) => document.querySelector(sel);
  const h = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat().filter((k) => k != null && k !== false));
    return el;
  };
  const svg = (paths) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 20 20');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = paths;
    return s;
  };
  const ICONS = {
    bolt: '<path d="M11 2.5 4.5 11H10l-1 6.5L15.5 9H10z"/>',
    grid: '<rect x="3.5" y="3.5" width="5.5" height="5.5" rx="1.2"/><rect x="11" y="3.5" width="5.5" height="5.5" rx="1.2"/><rect x="3.5" y="11" width="5.5" height="5.5" rx="1.2"/><rect x="11" y="11" width="5.5" height="5.5" rx="1.2"/>',
    compass: '<circle cx="10" cy="10" r="6.5"/><path d="m12.8 7.2-1.6 4-4 1.6 1.6-4z"/>',
    calendar: '<rect x="3.5" y="4.5" width="13" height="12" rx="2"/><path d="M3.5 8.5h13M7 2.8v3M13 2.8v3"/>',
    bell: '<path d="M5.5 13.5V9a4.5 4.5 0 0 1 9 0v4.5l1.5 1.5H4zM8.5 17h3"/>',
    check: '<rect x="3.5" y="3.5" width="13" height="13" rx="2.5"/><path d="m7 10 2 2 4-4"/>',
    cog: '<g transform="scale(.8333)"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></g>',
  };

  let settings = null;
  let manifest = chrome.runtime.getManifest();
  const expanded = new Set();

  // Saving
  let saveTimer = 0;
  function save(msg = 'Opgeslagen') {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      await BI.settings.save(settings);
      toast(msg);
    }, 200);
  }
  let toastTimer = 0;
  function toast(text) {
    const t = $('#toast');
    t.textContent = text;
    t.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('visible'), 1600);
  }

  // Tabs
  const TABS = ['features', 'look', 'names', 'sync', 'trouble', 'about'];
  function selectTab(id) {
    if (!TABS.includes(id)) id = 'features';
    for (const t of TABS) {
      $('#tab-' + t).setAttribute('aria-selected', String(t === id));
      $('#tab-' + t).tabIndex = t === id ? 0 : -1;
      $('#panel-' + t).hidden = t !== id;
    }
    if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
    if (id === 'names') renderNames();
    if (id === 'trouble') renderTrouble();
  }
  for (const t of TABS) $('#tab-' + t).addEventListener('click', () => selectTab(t));
  $('.tabs').addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const i = TABS.indexOf(location.hash.slice(1) || 'features');
    const next = TABS[(i + (e.key === 'ArrowDown' ? 1 : TABS.length - 1)) % TABS.length];
    selectTab(next);
    $('#tab-' + next).focus();
    e.preventDefault();
  });

  // Page theme follows the chosen betterits theme, like Slick's options page.
  function themePage() {
    const t = BI.themes.resolveTheme(settings);
    const root = document.documentElement;
    if (!t.colors) {
      root.removeAttribute('data-theme-mode');
      return;
    }
    root.dataset.themeMode = t.mode;
    for (const [k, v] of Object.entries(t.colors)) root.style.setProperty('--t-' + k, v);
    if (settings.theme.accent) root.style.setProperty('--t-accent', settings.theme.accent);
  }

  let facesLoaded = false;
  function fontPage() {
    if (!facesLoaded) {
      facesLoaded = true;
      const st = document.createElement('style');
      st.textContent = BI.fonts.FONTS.map((f) => BI.fonts.fontFaceCss(f, (file) => '../../' + file)).join('\n');
      document.head.append(st);
    }
    const f = BI.fonts.resolveFont(settings);
    if (f.id === 'default') document.documentElement.style.removeProperty('--ui-font');
    else document.documentElement.style.setProperty('--ui-font', BI.fonts.family(f));
  }

  function renderFonts() {
    $('#fonts').replaceChildren(
      ...BI.fonts.FONTS.map((f) => {
        const selected = (settings.theme.font || 'default') === f.id;
        const pick = () => {
          settings.theme.font = f.id;
          save(`Lettertype: ${f.name}`);
          renderFonts();
          fontPage();
        };
        return h(
          'div',
          {
            class: 'font',
            role: 'radio',
            tabindex: selected ? '0' : '-1',
            'aria-checked': String(selected),
            onclick: pick,
            onkeydown: (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                pick();
              }
            },
          },
          h('span', { class: 'font__sample', style: `font-family:${BI.fonts.family(f) || 'Lato, "Segoe UI", sans-serif'}` }, 'Aa'),
          h('span', { class: 'font__name' }, f.name),
          h('span', { class: 'font__desc' }, f.description),
        );
      }),
    );
  }

  function renderPaused() {
    const b = $('#paused-banner');
    b.hidden = !settings.paused && !settings.safeMode;
    $('#paused-text').textContent = settings.paused ? 'betterits is gepauzeerd.' : 'Veilige modus staat aan: alleen je thema is actief.';
  }
  $('#resume').addEventListener('click', () => {
    settings.paused = false;
    settings.safeMode = false;
    save('Weer aan');
    renderAll();
  });

  // Features
  function control(setting, value, onInput) {
    switch (setting.type) {
      case 'boolean':
        return h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: !!value, 'aria-label': setting.label, onchange: (e) => onInput(e.target.checked) }), h('span'));
      case 'select':
        return h(
          'select',
          { class: 'input', 'aria-label': setting.label, onchange: (e) => onInput(e.target.value) },
          setting.options.map((o) => h('option', { value: o.value, selected: o.value === value }, o.label)),
        );
      case 'number':
        return h('input', { class: 'input', type: 'number', value: String(value), min: setting.min, max: setting.max, style: 'width:90px', 'aria-label': setting.label, onchange: (e) => onInput(Number(e.target.value)) });
      case 'color':
        return h('input', { class: 'color', type: 'color', value: value || '#000000', 'aria-label': setting.label, oninput: (e) => onInput(e.target.value) });
      case 'text':
        return h('input', { class: 'input', type: 'text', value, maxlength: setting.maxLength, 'aria-label': setting.label, onchange: (e) => onInput(e.target.value) });
      default:
        return h('span', { class: 'hint' }, 'Niet ondersteund');
    }
  }

  function featureRow(f) {
    const cfg = settings.features[f.id];
    const entries = Object.entries(f.settings || {});
    const open = expanded.has(f.id);
    const head = h(
      'div',
      { class: 'row' },
      h('div', { class: 'row__text' }, h('div', { class: 'row__name' }, f.name), h('div', { class: 'hint' }, f.description)),
      h(
        'div',
        { class: 'row__control' },
        entries.length
          ? h(
              'button',
              {
                class: 'cog',
                type: 'button',
                title: 'Instellingen',
                'aria-label': `Instellingen voor ${f.name}`,
                'aria-expanded': String(open),
                onclick: () => {
                  open ? expanded.delete(f.id) : expanded.add(f.id);
                  renderFeatures();
                },
              },
              svg(ICONS.cog),
            )
          : null,
        h(
          'label',
          { class: 'switch' },
          h('input', {
            type: 'checkbox',
            checked: cfg.enabled,
            'aria-label': f.name,
            onchange: (e) => {
              cfg.enabled = e.target.checked;
              save(e.target.checked ? `${f.name} aan` : `${f.name} uit`);
              renderFeatures();
            },
          }),
          h('span'),
        ),
      ),
    );
    if (!open || !entries.length) return [head];
    const panel = h(
      'div',
      { class: 'feature__settings' },
      entries
        .filter(([, s]) => !s.when || cfg[s.when.setting] === s.when.is)
        .map(([key, s]) =>
          h(
            'div',
            { class: 'row' + (cfg.enabled ? '' : ' row--disabled') },
            h('div', { class: 'row__text' }, h('div', { class: 'row__name' }, s.label), s.description ? h('div', { class: 'hint' }, s.description) : null, s.reload ? h('div', { class: 'hint' }, 'Vernieuw itslearning om dit toe te passen.') : null),
            h(
              'div',
              { class: 'row__control' },
              control(s, cfg[key], (v) => {
                cfg[key] = v;
                save();
                if (entries.some(([, x]) => x.when?.setting === key)) renderFeatures();
              }),
            ),
          ),
        ),
    );
    return [head, panel];
  }

  function renderFeatures() {
    const q = $('#search').value.trim().toLowerCase();
    const root = $('#features');
    root.replaceChildren();
    let shown = 0;
    for (const [cat, meta] of Object.entries(BI.CATEGORIES)) {
      const list = BI.FEATURES.filter((f) => f.category === cat).filter(
        (f) => !q || `${f.name} ${f.description} ${Object.values(f.settings || {}).map((s) => s.label).join(' ')}`.toLowerCase().includes(q),
      );
      if (!list.length) continue;
      shown += list.length;
      const on = list.filter((f) => settings.features[f.id].enabled).length;
      root.append(
        h('div', { class: 'section-head' }, h('h3', {}, svg(ICONS[meta.icon] || ''), meta.label), h('span', { class: 'count' }, `${on} van ${list.length} aan`)),
        h('div', { class: 'card' }, list.flatMap(featureRow)),
      );
    }
    $('#no-results').hidden = shown > 0;
  }
  $('#search').addEventListener('input', renderFeatures);

  // Appearance
  function themeCard(t) {
    const c = t.colors || { bg: '#f2f2f2', surface: '#ffffff', surface2: '#e8e8e8', text: '#333333', text3: '#999999', accent: '#5a3e8e', border: '#dddddd' };
    const selected = settings.theme.id === t.id;
    const preview = h(
      'div',
      { class: 'theme__preview', style: `background:${c.bg}` },
      h('div', { class: 'theme__bar', style: `background:${c.surface};border-bottom:1px solid ${c.border}` }, h('i', { style: `background:${c.accent}` }), h('i', { style: `background:${c.text3}` }), h('i', { style: `background:${c.text3}` })),
      h(
        'div',
        { class: 'theme__body', style: `--line:${c.text}` },
        h('b', { style: `background:${c.surface};border:1px solid ${c.border}` }),
        h('b', { style: `background:${c.surface2};border:1px solid ${c.border}` }),
        h('b', { style: `background:${c.surface2};border:1px solid ${c.border}` }),
        h('b', { style: `background:${c.surface};border:1px solid ${c.border}` }),
      ),
    );
    return h(
      'div',
      {
        class: 'theme',
        role: 'radio',
        tabindex: selected ? '0' : '-1',
        'aria-checked': String(selected),
        onclick: () => pickTheme(t.id),
        onkeydown: (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            pickTheme(t.id);
          }
        },
      },
      preview,
      h('div', {}, h('div', { class: 'theme__name' }, t.name), h('div', { class: 'theme__desc' }, t.description)),
      t.imported
        ? h(
            'button',
            {
              class: 'theme__remove',
              type: 'button',
              title: 'Verwijderen',
              'aria-label': `Thema ${t.name} verwijderen`,
              onclick: (e) => {
                e.stopPropagation();
                settings.theme.imported = settings.theme.imported.filter((x) => x.id !== t.id);
                if (settings.theme.id === t.id) settings.theme.id = 'default';
                save('Thema verwijderd');
                renderLook();
              },
            },
            '×',
          )
        : null,
    );
  }

  function pickTheme(id) {
    settings.theme.id = id;
    save(`Thema: ${BI.themes.resolveTheme(settings).name}`);
    renderLook();
    themePage();
  }

  function renderLook() {
    $('#themes').replaceChildren(...BI.themes.allThemes(settings).map(themeCard));
    renderFonts();
    const t = BI.themes.resolveTheme(settings);
    $('#accent').value = settings.theme.accent || t.colors?.accent || '#7c4dff';
    $('#accent').disabled = !t.colors;
    $('#accent-reset').hidden = !settings.theme.accent;
    if (document.activeElement !== $('#css')) $('#css').value = settings.theme.customCss;
  }

  $('#accent').addEventListener('input', (e) => {
    settings.theme.accent = e.target.value;
    $('#accent-reset').hidden = false;
    themePage();
    save('Accentkleur opgeslagen');
  });
  $('#accent-reset').addEventListener('click', () => {
    settings.theme.accent = '';
    save('Accentkleur hersteld');
    renderLook();
    themePage();
  });

  function saveCss() {
    settings.theme.customCss = $('#css').value;
    save('CSS opgeslagen');
    $('#css-status').textContent = '';
  }
  $('#save-css').addEventListener('click', saveCss);
  $('#css').addEventListener('input', () => ($('#css-status').textContent = 'Niet opgeslagen'));
  $('#css').addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      saveCss();
    }
    if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      document.execCommand('insertText', false, '  ');
    }
  });

  $('#import-theme').addEventListener('click', () => $('#theme-file').click());
  $('#theme-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const { theme, error } = BI.themes.parseThemeFile(await file.text());
    if (error) {
      $('#theme-status').textContent = error;
      return;
    }
    settings.theme.imported = [...settings.theme.imported.filter((t) => t.id !== theme.id), theme];
    settings.theme.id = theme.id;
    $('#theme-status').textContent = `“${theme.name}” geïmporteerd.`;
    save('Thema geïmporteerd');
    renderLook();
    themePage();
  });
  $('#template-theme').addEventListener('click', () => download('betterits-thema.json', BI.themes.TEMPLATE));

  // Subject names
  async function renderNames() {
    const got = await chrome.storage.local.get('bi:codes');
    const seen = Object.values(got['bi:codes'] || {});
    const overrides = settings.names.overrides;
    const keys = new Map();
    for (const c of seen) {
      const k = BI.subjects.lookup(c.subject, {})?.key || c.base;
      if (!keys.has(k)) keys.set(k, c.raw);
    }
    for (const k of Object.keys(overrides)) if (!keys.has(k)) keys.set(k, '');

    const rows = [...keys.entries()].sort(([a], [b]) => a.localeCompare(b));
    $('#seen-empty').hidden = rows.length > 0;
    $('#seen').hidden = rows.length === 0;
    $('#seen').replaceChildren(
      h('div', { class: 'names-row names-row--head' }, h('span', {}, 'Vak'), h('span', {}, 'Naam'), h('span', {}, 'English'), h('span')),
      ...rows.map(([key, raw]) => {
        const def = BI.subjects.DEFAULTS[key];
        const o = overrides[key] || { nl: '', en: '' };
        const set = (lang) => (e) => {
          const cur = settings.names.overrides[key] || { nl: '', en: '' };
          cur[lang] = e.target.value.trim();
          if (cur.nl || cur.en) settings.names.overrides[key] = cur;
          else delete settings.names.overrides[key];
          save('Opgeslagen');
        };
        return h(
          'div',
          { class: 'names-row' },
          h('span', { class: 'names-code', title: raw }, h('b', {}, key), raw ? h('small', {}, raw) : null),
          h('input', { class: 'input', value: o.nl, placeholder: def?.nl || 'Onbekend', maxlength: '80', 'aria-label': `Naam voor ${key}`, onchange: set('nl') }),
          h('input', { class: 'input', value: o.en, placeholder: def?.en || 'Unknown', maxlength: '80', 'aria-label': `English name for ${key}`, onchange: set('en') }),
          overrides[key]
            ? h(
                'button',
                {
                  class: 'x',
                  type: 'button',
                  title: 'Terug naar standaard',
                  'aria-label': `${key} terug naar standaard`,
                  onclick: () => {
                    delete settings.names.overrides[key];
                    save('Teruggezet');
                    renderNames();
                  },
                },
                '×',
              )
            : h('span'),
        );
      }),
    );
    renderDefaults();
  }

  function renderDefaults() {
    const q = $('#defaults-search').value.trim().toLowerCase();
    const list = Object.entries(BI.subjects.DEFAULTS).filter(([k, n]) => !q || `${k} ${n.nl} ${n.en}`.toLowerCase().includes(q));
    $('#defaults').replaceChildren(...list.map(([k, n]) => h('div', { class: 'defaults-row' }, h('span', { class: 'mono' }, k), h('span', {}, n.nl), h('span', { class: 'hint' }, n.en))));
  }
  $('#defaults-search').addEventListener('input', renderDefaults);

  $('#add-code').addEventListener('submit', (e) => {
    e.preventDefault();
    const key = $('#add-key').value.trim().toLowerCase().replace(/[^a-z0-9&]/g, '');
    const nl = $('#add-nl').value.trim();
    const en = $('#add-en').value.trim();
    if (!key || (!nl && !en)) {
      toast('Vul een code en een naam in');
      return;
    }
    settings.names.overrides[key] = { nl, en };
    e.target.reset();
    save('Vak toegevoegd');
    renderNames();
  });

  // Sync
  function renderSync() {
    const root = $('#providers');
    root.replaceChildren(
      ...Object.values(BI.sync.providers).map((p) =>
        h(
          'div',
          { class: 'row' + (p.available ? '' : ' row--disabled') },
          h(
            'div',
            { class: 'row__text' },
            h('div', { class: 'row__name' }, p.name, p.available ? null : h('span', { class: 'tag' }, 'binnenkort')),
            h(
              'div',
              { class: 'hint' },
              p.id === 'local' ? 'Alles staat in deze browser.' : 'Je instellingen overal, via je Melon-account.',
            ),
          ),
          h(
            'div',
            { class: 'row__control' },
            h('input', {
              type: 'radio',
              name: 'provider',
              checked: settings.sync.provider === p.id,
              disabled: !p.available,
              'aria-label': p.name,
              onchange: () => {
                settings.sync.provider = p.id;
                save();
              },
            }),
          ),
        ),
      ),
    );
  }

  $('#export').addEventListener('click', () => download(`betterits-${new Date().toISOString().slice(0, 10)}.json`, BI.sync.exportData(settings, manifest.version)));
  $('#import').addEventListener('click', () => $('#import-file').click());
  $('#import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const res = BI.sync.importData(settings, await file.text());
    if (res.error) {
      $('#sync-status').textContent = res.error;
      return;
    }
    settings = res.settings;
    $('#sync-status').textContent = 'Gelukt.';
    save('Geïmporteerd');
    renderAll();
  });

  // Troubleshooting
  $('#paused').addEventListener('change', (e) => {
    settings.paused = e.target.checked;
    save(e.target.checked ? 'betterits gepauzeerd' : 'betterits staat weer aan');
    renderPaused();
  });
  $('#safe-mode').addEventListener('change', (e) => {
    settings.safeMode = e.target.checked;
    save(e.target.checked ? 'Veilige modus aan' : 'Veilige modus uit');
    renderPaused();
  });

  const timeAgo = (t) => {
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 60) return 'net';
    if (s < 3600) return `${Math.round(s / 60)} min geleden`;
    if (s < 86400) return `${Math.round(s / 3600)} uur geleden`;
    return `${Math.round(s / 86400)} dagen geleden`;
  };

  const PAGES = [
    [/CourseCards/i, 'Vakken'],
    [/Calendar/i, 'Agenda'],
    [/Dashboard/i, 'Updates'],
    [/\/plans\//i, 'Planner'],
    [/Course\/Course/i, 'Vakpagina'],
    [/ContentArea|LearningToolElement|assignment\./i, 'Opdracht'],
    [/main\.aspx/i, 'Agenda en menu'],
  ];
  function pageName(key) {
    const hit = PAGES.find(([re]) => re.test(key));
    return hit ? hit[1] : key.slice(key.indexOf('/'));
  }

  async function renderTrouble() {
    $('#paused').checked = settings.paused;
    $('#safe-mode').checked = settings.safeMode;
    const got = await chrome.storage.local.get(['bi:probes', 'bi:logs']);
    const probes = Object.entries(got['bi:probes'] || {}).sort(([, a], [, b]) => b.at - a.at);
    $('#probes-empty').hidden = probes.length > 0;
    $('#probes').hidden = probes.length === 0;
    $('#probes').replaceChildren(
      ...probes.map(([page, p]) => {
        const byFeature = new Map();
        for (const [key, ok] of Object.entries(p.results)) {
          const id = key.split(':')[0];
          byFeature.set(id, (byFeature.get(id) ?? true) && ok);
        }
        return h(
          'div',
          { class: 'probe-page' },
          h('div', { class: 'probe-page__head' }, h('b', {}, pageName(page)), h('span', { class: 'hint' }, timeAgo(p.at))),
          h(
            'div',
            { class: 'probe-list' },
            [...byFeature].map(([id, ok]) => h('span', { class: 'tag ' + (ok ? 'tag--ok' : 'tag--bad') }, `${ok ? '✓' : '✗'} ${BI.featureById(id)?.name || id}`)),
          ),
        );
      }),
    );
    const logs = (got['bi:logs'] || []).slice(-80).reverse();
    $('#logs').replaceChildren(
      ...(logs.length
        ? logs.map((l) => h('div', { class: 'log log--' + l.level }, `${new Date(l.t).toLocaleTimeString('nl-NL')} ${l.level.toUpperCase()} [${l.scope}] ${l.host}${l.page} ${l.msg}`))
        : [h('div', { class: 'hint' }, 'Geen logs. Mooi zo.')]),
    );
  }

  async function report() {
    const got = await chrome.storage.local.get(['bi:probes', 'bi:logs', 'bi:codes']);
    const valueTypes = new Set(['boolean', 'number', 'select', 'color']);
    return {
      betterits: manifest.version,
      generatedAt: new Date().toISOString(),
      browser: navigator.userAgent,
      language: navigator.language,
      paused: settings.paused,
      safeMode: settings.safeMode,
      theme: settings.theme.id,
      customCss: settings.theme.customCss.length > 0,
      features: Object.fromEntries(
        BI.FEATURES.map((f) => {
          const cfg = settings.features[f.id];
          const vals = Object.fromEntries(Object.entries(f.settings || {}).filter(([, s]) => valueTypes.has(s.type)).map(([k]) => [k, cfg[k]]));
          return [f.id, { enabled: cfg.enabled, ...vals }];
        }),
      ),
      subjects: Object.values(got['bi:codes'] || {}).map((c) => ({ subject: c.subject, resolved: !!c.name })),
      nameOverrides: Object.keys(settings.names.overrides).length,
      probes: got['bi:probes'] || {},
      logs: (got['bi:logs'] || []).slice(-200),
    };
  }

  $('#copy-report').addEventListener('click', async () => {
    await navigator.clipboard.writeText(JSON.stringify(await report(), null, 2));
    $('#report-status').textContent = 'Gekopieerd.';
  });
  $('#download-report').addEventListener('click', async () => download(`betterits-rapport-${Date.now()}.json`, await report()));
  $('#clear-logs').addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'bi:clearLogs' });
    toast('Logs gewist');
    renderTrouble();
  });

  function download(name, data) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = h('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderAll() {
    themePage();
    fontPage();
    renderPaused();
    renderFeatures();
    renderLook();
    renderSync();
    const tab = location.hash.slice(1);
    if (tab === 'names') renderNames();
    if (tab === 'trouble') renderTrouble();
  }

  $('#version').textContent = `Versie ${manifest.version}`;
  $('#about-version').textContent = `Versie ${manifest.version}`;

  BI.settings.load().then((s) => {
    settings = s;
    renderAll();
    selectTab(location.hash.slice(1) || 'features');
    BI.settings.onChange((next) => {
      if (JSON.stringify(next) === JSON.stringify(settings)) return;
      settings = next;
      renderAll();
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes['bi:logs'] || changes['bi:probes']) if (location.hash === '#trouble') renderTrouble();
      if (changes['bi:codes'] && location.hash === '#names' && !document.activeElement?.matches('#seen input')) renderNames();
    });
  });
})();
