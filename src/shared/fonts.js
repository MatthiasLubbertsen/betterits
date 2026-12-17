// Bundled fonts (all OFL, from Fontsource) in /fonts. `files` are relative
// to the extension root.
(() => {
  const BI = (globalThis.BI ||= {});

  const FONTS = [
    { id: 'default', name: 'Standaard', description: 'Lato, zoals altijd', stack: null },
    { id: 'system', name: 'Systeem', description: 'Het lettertype van je computer', stack: 'system-ui, "Segoe UI", Roboto, sans-serif' },
    { id: 'lexend', name: 'Lexend', description: 'Rustig en makkelijk leesbaar', files: [['fonts/lexend.woff2', '100 900']] },
    { id: 'inter', name: 'Inter', description: 'Strak en neutraal', files: [['fonts/inter.woff2', '100 900']] },
    { id: 'outfit', name: 'Outfit', description: 'Rond en modern', files: [['fonts/outfit.woff2', '100 900']] },
    { id: 'nunito', name: 'Nunito', description: 'Zacht en vriendelijk', files: [['fonts/nunito.woff2', '200 1000']] },
    { id: 'atkinson', name: 'Atkinson Hyperlegible', description: 'Extra duidelijke letters', files: [['fonts/atkinson-400.woff2', '400'], ['fonts/atkinson-700.woff2', '700']] },
    { id: 'opendyslexic', name: 'OpenDyslexic', description: 'Gemaakt voor dyslexie', files: [['fonts/opendyslexic-400.woff2', '400'], ['fonts/opendyslexic-700.woff2', '700']] },
  ];

  const family = (f) => (f.files ? `"betterits-${f.id}", system-ui, sans-serif` : f.stack);

  // url(file) turns a bundled path into a loadable URL for the caller's context.
  function fontFaceCss(f, url) {
    if (!f.files) return '';
    return f.files
      .map(([file, weight]) => `@font-face{font-family:"betterits-${f.id}";src:url("${url(file)}") format("woff2");font-weight:${weight};font-style:normal;font-display:swap;}`)
      .join('\n');
  }

  const resolveFont = (settings) => FONTS.find((f) => f.id === settings?.theme?.font) || FONTS[0];

  BI.fonts = { FONTS, family, fontFaceCss, resolveFont };
})();
