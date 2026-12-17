// itslearning hard-codes its colors (not a single CSS variable), so themes
// work by reading each element's computed colors and mapping them onto the
// theme palette: white surfaces, grey backgrounds, dark text, light borders,
// pastel course colors. Overrides are inline !important styles we can undo.
(() => {
  const BI = (globalThis.BI ||= {});
  const SKIP = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'HEAD', 'TITLE', 'NOSCRIPT', 'BR', 'IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'PICTURE', 'SOURCE', 'OBJECT', 'EMBED']);
  const SIDES = ['top', 'right', 'bottom', 'left'];

  let palette = null;
  let mode = 'light';
  let records = [];
  let marked = new WeakSet();
  let stopWatch = null;
  let currentKey = '';
  let scannedSheets = -1;

  const hexToRgb = (h) => {
    const x = h.replace('#', '');
    const f = x.length === 3 ? x.split('').map((c) => c + c).join('') : x;
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  };

  function parse(str) {
    const m = /^rgba?\(([^)]+)\)$/.exec(str);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (p.length < 3 || p.some((n) => Number.isNaN(n))) return null;
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }

  function hsl([r, g, b]) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    if (!d) return { h: 0, s: 0, l };
    const s = d / (1 - Math.abs(2 * l - 1));
    let h;
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s, l };
  }

  const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] * (1 - t) + b[i] * t));
  const css = (rgb, a = 1) => (a >= 1 ? `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})` : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${+a.toFixed(3)})`);
  const dark = () => mode === 'dark';

  function mapBg(c) {
    if (!c || c[3] < 0.04) return null;
    const { s, l } = hsl(c);
    const a = c[3];
    if (s < 0.15 || l > 0.96) {
      if (a < 0.9 && l < 0.25) return dark() ? css(palette.text, Math.min(1, a * 1.3)) : null;
      if (l >= 0.985) return css(palette.surface, a);
      if (l >= 0.93) return css(palette.bg, a);
      if (l >= 0.84) return css(palette.surface2, a);
      if (l >= 0.6) return css(palette.surface3, a);
      return null;
    }
    if (dark()) return css(mix(c, palette.surface, l > 0.75 ? 0.8 : 0.5), a);
    return css(mix(c, palette.surface, 0.2), a);
  }

  function mapText(c) {
    if (!c || c[3] < 0.04) return null;
    const { h, s, l } = hsl(c);
    if (s < 0.2) {
      if (l < 0.3) return css(palette.text, c[3]);
      if (l < 0.55) return css(palette.text2, c[3]);
      if (l < 0.8) return css(palette.text3, c[3]);
      return null;
    }
    if (h >= 185 && h <= 255 && s > 0.3) return css(palette.link, c[3]);
    if (dark() && l < 0.6) return css(mix(c, [255, 255, 255], 0.45), c[3]);
    return null;
  }

  function mapBorder(c) {
    if (!c || c[3] < 0.04) return null;
    const { s, l } = hsl(c);
    if (s < 0.15) return l > 0.55 ? css(palette.border, c[3]) : null;
    return dark() ? css(mix(c, palette.surface, 0.5), c[3]) : null;
  }

  function mapIcon(c) {
    if (!c) return null;
    const { s, l } = hsl(c);
    return s < 0.15 && l < 0.5 ? css(palette.text2, c[3]) : null;
  }

  function skip(el) {
    return SKIP.has(el.tagName) || el.closest('[data-bi-skip]');
  }

  // Read everything first, write after, so inherited colors are read from
  // the original page and layout is only invalidated once.
  function process(elements) {
    const plans = [];
    for (const el of elements) {
      if (marked.has(el) || skip(el)) continue;
      marked.add(el);
      const cs = getComputedStyle(el);
      const plan = { el, set: [] };
      if (el instanceof SVGElement) {
        const f = mapIcon(parse(cs.fill));
        if (f) plan.set.push(['fill', f]);
        const st = mapIcon(parse(cs.stroke));
        if (st) plan.set.push(['stroke', st]);
      } else {
        const bg = mapBg(parse(cs.backgroundColor));
        if (bg) plan.set.push(['background-color', bg]);
        const tx = mapText(parse(cs.color));
        if (tx) plan.set.push(['color', tx]);
        for (const side of SIDES) {
          if (parseFloat(cs[`border-${side}-width`]) > 0) {
            const b = mapBorder(parse(cs[`border-${side}-color`]));
            if (b) plan.set.push([`border-${side}-color`, b]);
          }
        }
      }
      if (plan.set.length) plans.push(plan);
    }
    for (const { el, set } of plans) {
      const before = set.map(([p]) => [p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)]);
      for (const [p, v] of set) el.style.setProperty(p, v, 'important');
      records.push({ ref: new WeakRef(el), before });
    }
  }

  function restoreAll() {
    for (const r of records) {
      const el = r.ref.deref();
      if (!el) continue;
      for (const [p, v, prio] of r.before) {
        if (v) el.style.setProperty(p, v, prio);
        else el.style.removeProperty(p);
      }
    }
    records = [];
    marked = new WeakSet();
  }

  function fullScan() {
    if (!palette || !document.body) return;
    const t0 = performance.now();
    restoreAll();
    scannedSheets = document.styleSheets.length;
    process([document.documentElement, document.body, ...document.body.querySelectorAll('*')]);
    const ms = Math.round(performance.now() - t0);
    if (ms > 250) BI.log('warn', 'theme', `full scan took ${ms} ms for ${records.length} elements`);
  }

  function onAdded(nodes) {
    if (!palette) return;
    const list = [];
    for (const n of nodes) {
      if (!n.isConnected) continue;
      list.push(n, ...n.querySelectorAll('*'));
    }
    if (list.length) process(list);
  }

  function setVars(theme, accent) {
    const root = document.documentElement;
    if (!theme.colors) {
      for (const k of BI.themes.COLOR_KEYS) root.style.removeProperty('--bi-' + k);
      return;
    }
    for (const k of BI.themes.COLOR_KEYS) root.style.setProperty('--bi-' + k, theme.colors[k]);
    if (accent) root.style.setProperty('--bi-accent', accent);
  }

  BI.applyTheme = (s) => {
    const theme = BI.themes.resolveTheme(s);
    const off = s.paused || !theme.colors;
    const key = off ? 'off' : JSON.stringify([theme.id, theme.colors, s.theme.accent]);

    BI.style('theme-css', !s.paused && theme.css ? theme.css : null);
    BI.style('custom-css', !s.paused && s.theme.customCss ? s.theme.customCss : null);

    if (key === currentKey) return;
    currentKey = key;

    if (off) {
      palette = null;
      stopWatch?.();
      stopWatch = null;
      restoreAll();
      setVars(theme, '');
      document.documentElement.classList.remove('bi-themed', 'bi-dark', 'bi-light');
      return;
    }

    palette = Object.fromEntries(Object.entries(theme.colors).map(([k, v]) => [k, hexToRgb(v)]));
    if (s.theme.accent) palette.accent = hexToRgb(s.theme.accent);
    mode = theme.mode;
    setVars(theme, s.theme.accent);
    const root = document.documentElement;
    root.classList.add('bi-themed');
    root.classList.toggle('bi-dark', mode === 'dark');
    root.classList.toggle('bi-light', mode !== 'dark');
    stopWatch ||= BI.watch(onAdded);
    BI.ready(fullScan);
    // Late stylesheets change the colors we read; rescan only if some arrived.
    if (document.readyState !== 'complete')
      window.addEventListener('load', () => palette && document.styleSheets.length !== scannedSheets && fullScan(), { once: true });
  };
})();
