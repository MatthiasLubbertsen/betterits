// Built-in themes. itslearning has no CSS variables, so a theme is a small
// palette that the recolor engine maps every surface, text and border onto.
// Imported theme files use the same shape (see README).
(() => {
  const BI = (globalThis.BI ||= {});

  const THEMES = [
    {
      id: 'default',
      name: 'Standaard',
      description: 'Gewoon itslearning, zonder kleurtjes',
      mode: 'light',
      colors: null,
    },
    {
      id: 'amoled',
      name: 'AMOLED',
      description: 'Echt zwart, voor de donkere kant',
      mode: 'dark',
      colors: {
        bg: '#000000', surface: '#000000', surface2: '#0e0e0e', surface3: '#1c1c1c', border: '#2a2a2a',
        text: '#e8e8e8', text2: '#b0b0b0', text3: '#8a8a8a', accent: '#8ab4f8', link: '#8ab4f8',
      },
    },
    {
      id: 'catppuccin-mocha',
      name: 'Catppuccin Mocha',
      description: 'Zachte pastels, de donkerste',
      mode: 'dark',
      colors: {
        bg: '#181825', surface: '#1e1e2e', surface2: '#313244', surface3: '#45475a', border: '#45475a',
        text: '#cdd6f4', text2: '#bac2de', text3: '#a6adc8', accent: '#cba6f7', link: '#89b4fa',
      },
    },
    {
      id: 'catppuccin-macchiato',
      name: 'Catppuccin Macchiato',
      description: 'Zachte pastels, iets lichter',
      mode: 'dark',
      colors: {
        bg: '#1e2030', surface: '#24273a', surface2: '#363a4f', surface3: '#494d64', border: '#494d64',
        text: '#cad3f5', text2: '#b8c0e0', text3: '#a5adcb', accent: '#c6a0f6', link: '#8aadf4',
      },
    },
    {
      id: 'catppuccin-frappe',
      name: 'Catppuccin Frappé',
      description: 'Zachte pastels, gedempt',
      mode: 'dark',
      colors: {
        bg: '#292c3c', surface: '#303446', surface2: '#414559', surface3: '#51576d', border: '#51576d',
        text: '#c6d0f5', text2: '#b5bfe2', text3: '#a5adce', accent: '#ca9ee6', link: '#8caaee',
      },
    },
    {
      id: 'catppuccin-latte',
      name: 'Catppuccin Latte',
      description: 'Zachte pastels, licht',
      mode: 'light',
      colors: {
        bg: '#e6e9ef', surface: '#eff1f5', surface2: '#dce0e8', surface3: '#ccd0da', border: '#bcc0cc',
        text: '#4c4f69', text2: '#5c5f77', text3: '#6c6f85', accent: '#8839ef', link: '#1e66f5',
      },
    },
    {
      id: 'nord',
      name: 'Nord',
      description: 'Koele, arctische tinten',
      mode: 'dark',
      colors: {
        bg: '#2e3440', surface: '#3b4252', surface2: '#434c5e', surface3: '#4c566a', border: '#4c566a',
        text: '#eceff4', text2: '#d8dee9', text3: '#aeb6c5', accent: '#88c0d0', link: '#81a1c1',
      },
    },
    {
      id: 'gruvbox-dark',
      name: 'Gruvbox Dark',
      description: 'Warme retrokleuren',
      mode: 'dark',
      colors: {
        bg: '#1d2021', surface: '#282828', surface2: '#3c3836', surface3: '#504945', border: '#504945',
        text: '#ebdbb2', text2: '#d5c4a1', text3: '#a89984', accent: '#fe8019', link: '#83a598',
      },
    },
    {
      id: 'tokyo-night',
      name: 'Tokyo Night',
      description: 'Neon in de nacht',
      mode: 'dark',
      colors: {
        bg: '#16161e', surface: '#1a1b26', surface2: '#24283b', surface3: '#2f3549', border: '#2f3549',
        text: '#c0caf5', text2: '#a9b1d6', text3: '#787c99', accent: '#bb9af7', link: '#7aa2f7',
      },
    },
    {
      id: 'dracula',
      name: 'Dracula',
      description: 'Donker met paarse randjes',
      mode: 'dark',
      colors: {
        bg: '#21222c', surface: '#282a36', surface2: '#343746', surface3: '#44475a', border: '#44475a',
        text: '#f8f8f2', text2: '#d6d6d0', text3: '#a7abbe', accent: '#bd93f9', link: '#8be9fd',
      },
    },
    {
      id: 'material',
      name: 'Material',
      description: 'Gebaseerd op Google’s Material Design',
      mode: 'dark',
      colors: {
        bg: '#121212', surface: '#1e1e1e', surface2: '#2c2c2c', surface3: '#383838', border: '#333333',
        text: '#e0e0e0', text2: '#b3b3b3', text3: '#8c8c8c', accent: '#bb86fc', link: '#82b1ff',
      },
    },
    {
      id: 'hot-dog-stand',
      name: 'Hot Dog Stand',
      description: 'Recht uit Windows 3.1. Waarom zou je.',
      mode: 'light',
      colors: {
        bg: '#ff0000', surface: '#ffff00', surface2: '#ffff00', surface3: '#ff0000', border: '#000000',
        text: '#000000', text2: '#000000', text3: '#000000', accent: '#000000', link: '#000000',
      },
    },
  ];

  const COLOR_KEYS = ['bg', 'surface', 'surface2', 'surface3', 'border', 'text', 'text2', 'text3', 'accent', 'link'];
  const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

  // Validates an imported theme file. Returns { theme } or { error }.
  function parseThemeFile(json) {
    let t;
    try {
      t = typeof json === 'string' ? JSON.parse(json) : json;
    } catch {
      return { error: 'Dit is geen geldige JSON.' };
    }
    if (!t || typeof t !== 'object') return { error: 'Leeg themabestand.' };
    if (typeof t.name !== 'string' || !t.name.trim()) return { error: 'Het thema heeft geen naam.' };
    if (!t.colors || typeof t.colors !== 'object') return { error: 'Het thema mist “colors”.' };
    const colors = {};
    for (const k of COLOR_KEYS) {
      const v = t.colors[k];
      if (typeof v !== 'string' || !HEX.test(v)) return { error: `Kleur “${k}” ontbreekt of is geen hexkleur.` };
      colors[k] = v;
    }
    const css = Array.isArray(t.css) ? t.css.filter((s) => typeof s === 'string').join('\n') : typeof t.css === 'string' ? t.css : '';
    const id = 'imported-' + t.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    return {
      theme: {
        id,
        name: t.name.trim().slice(0, 60),
        description: typeof t.description === 'string' ? t.description.slice(0, 120) : 'Geïmporteerd thema',
        mode: t.mode === 'light' ? 'light' : 'dark',
        colors,
        css: css.slice(0, 50000),
        imported: true,
      },
    };
  }

  const TEMPLATE = {
    name: 'Mijn thema',
    description: 'Beschrijving van je thema',
    mode: 'dark',
    colors: Object.fromEntries(COLOR_KEYS.map((k) => [k, THEMES[2].colors[k]])),
    css: ['/* optioneel: extra CSS */'],
  };

  function allThemes(settings) {
    return [...THEMES, ...((settings && settings.theme && settings.theme.imported) || [])];
  }

  function resolveTheme(settings) {
    const id = settings?.theme?.id || 'default';
    return allThemes(settings).find((t) => t.id === id) || THEMES[0];
  }

  BI.themes = { THEMES, COLOR_KEYS, parseThemeFile, TEMPLATE, allThemes, resolveTheme };
})();
