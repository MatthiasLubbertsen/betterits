(() => {
  const BI = globalThis.BI;
  const FRAME_ID = 'ctl00_ContentAreaIframe';
  const ITS_ORIGIN = /^https:\/\/[a-z0-9-]+\.itslearning\.com$/;

  // The script itself is blocked by a declarativeNetRequest rule (background);
  // this only hides the button that would do nothing now.
  BI.define('immersiveBlock', {
    start() {
      BI.htmlClass('bi-immersive-block', true);
      const off = BI.each('button, a[role="button"]', (el) => {
        if (/^(Luisteren|Listen|Lytt|Lyssna|Lyt)$/i.test(el.textContent.trim())) el.classList.add('bi-ir-button');
      });
      return {
        stop() {
          off();
          BI.htmlClass('bi-immersive-block', false);
        },
      };
    },
  });

  BI.define('preconnect', {
    match: (ctx) => ctx.isTop,
    start() {
      const links = ['https://platform.itslearning.com', 'https://cdn.itslearning.com'].map((href) => {
        const l = document.createElement('link');
        l.rel = 'preconnect';
        l.href = href;
        l.crossOrigin = '';
        (document.head || document.documentElement).append(l);
        return l;
      });
      return { stop: () => links.forEach((l) => l.remove()) };
    },
  });

  // main.aspx and ContentArea.aspx are shells around one iframe; the address
  // bar never follows it. We write the frame's address back into TextURL.
  BI.define('urlSync', {
    match: (ctx) =>
      ctx.isTop && /\/(main|ContentArea\/ContentArea)\.aspx$/i.test(location.pathname) && new URL(location.href).searchParams.has('TextURL'),
    probes: [{ name: 'content frame', selector: '#' + FRAME_ID }],
    start() {
      const frame = () => document.getElementById(FRAME_ID);

      function update(href) {
        let fu;
        try {
          fu = new URL(href);
        } catch {
          return;
        }
        if (fu.origin !== location.origin || fu.href === 'about:blank') return;
        const u = new URL(location.href);
        const orig = u.searchParams.get('TextURL') || '';
        const rel = fu.pathname + fu.search + fu.hash;
        const next = /^https?:/i.test(orig) ? fu.href : orig.startsWith('/') ? rel : rel.slice(1);
        if (next === orig) return;
        u.searchParams.set('TextURL', next);
        history.replaceState(history.state, '', u);
      }

      const onLoad = (e) => {
        try {
          update(e.target.contentWindow.location.href);
        } catch {
          // Cross-origin frame: nothing to sync.
        }
      };
      const onMessage = (e) => {
        const f = frame();
        if (!f || e.source !== f.contentWindow || e.origin !== location.origin) return;
        if (e.data?.source === 'betterits' && e.data.type === 'url') update(e.data.href);
      };

      const off = BI.each('#' + FRAME_ID, (f) => f.addEventListener('load', onLoad));
      window.addEventListener('message', onMessage);
      return {
        stop() {
          off();
          frame()?.removeEventListener('load', onLoad);
          window.removeEventListener('message', onMessage);
        },
      };
    },
  });

  // A cross-origin tool frame tells its parent how tall it is; the parent
  // sizes the iframe so only one scrollbar is left.
  BI.define('fitEmbeds', {
    start(ctx) {
      const cleanups = [];
      const parentOrigin = location.ancestorOrigins?.[0];

      if (!ctx.isTop && parentOrigin && parentOrigin !== location.origin && ITS_ORIGIN.test(parentOrigin)) {
        let last = 0;
        // <html> reports at least the frame's own height, so measure <body>,
        // which follows the content and lets the frame shrink again.
        const measure = () => {
          const b = document.body;
          if (!b) return 0;
          const cs = getComputedStyle(b);
          const h = b.getBoundingClientRect().height + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
          return Math.ceil(h >= innerHeight - 1 ? Math.max(h, b.scrollHeight) : h) + 8;
        };
        const post = () => {
          const h = measure();
          if (Math.abs(h - last) < 4) return;
          last = h;
          window.parent.postMessage({ source: 'betterits', type: 'height', h }, parentOrigin);
        };
        const ro = new ResizeObserver(post);
        BI.ready(() => {
          ro.observe(document.documentElement);
          if (document.body) ro.observe(document.body);
          post();
        });
        cleanups.push(() => ro.disconnect());
      }

      const growth = new WeakMap();
      const onMessage = (e) => {
        if (!ITS_ORIGIN.test(e.origin) || e.data?.source !== 'betterits' || e.data.type !== 'height') return;
        const f = [...document.querySelectorAll('iframe')].find((x) => x.contentWindow === e.source);
        if (!f) return;
        const h = Math.min(Number(e.data.h) || 0, 30000);
        if (h < 50) return;
        const g = growth.get(f) || { n: 0, since: Date.now(), dead: false };
        if (Date.now() - g.since > 3000) Object.assign(g, { n: 0, since: Date.now() });
        if (h > f.offsetHeight && ++g.n > 15) {
          if (!g.dead) BI.log('warn', 'fitEmbeds', 'frame keeps growing, stopped resizing it');
          g.dead = true;
        }
        growth.set(f, g);
        if (g.dead) return;
        f.style.setProperty('height', h + 'px', 'important');
        f.style.setProperty('max-height', 'none', 'important');
      };
      window.addEventListener('message', onMessage);
      cleanups.push(() => window.removeEventListener('message', onMessage));
      return { stop: () => cleanups.forEach((c) => c()) };
    },
  });
})();
