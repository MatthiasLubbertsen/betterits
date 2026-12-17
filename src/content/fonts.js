(() => {
  const BI = globalThis.BI;
  // Icon fonts and code keep their own font.
  // .ili is itslearning's own icon font, .fa is FontAwesome.
  const TARGET =
    'html.bi-font body, html.bi-font body *:not(svg, svg *, i, code, pre, kbd, .ili, [class*="ili-"], .fa, [class*="fa-"], [class*="icon" i], [class*="glyph" i])';
  let current = '';

  BI.applyFont = (s) => {
    const f = s.paused ? BI.fonts.FONTS[0] : BI.fonts.resolveFont(s);
    if (f.id === current) return;
    current = f.id;
    if (f.id === 'default') {
      BI.style('font', null);
      BI.htmlClass('bi-font', false);
      return;
    }
    const faces = BI.fonts.fontFaceCss(f, (file) => chrome.runtime.getURL(file));
    BI.style('font', `${faces}\n:root{--bi-font:${BI.fonts.family(f)};}\n${TARGET}{font-family:var(--bi-font)!important;}`);
    BI.htmlClass('bi-font', true);
  };
})();
