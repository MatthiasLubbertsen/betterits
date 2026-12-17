(() => {
  const BI = globalThis.BI;
  const SCHEDULE = /\/Calendar\/Schedule\.aspx$/i;

  // The FullCalendar instance lives in the page's own JS, so the real work is
  // in src/page/agenda-bridge.js (MAIN world). This side passes the settings
  // to it, forwards keys from the shell page and relays URL changes upward.
  BI.define('agendaPlus', {
    match: (ctx) =>
      SCHEDULE.test(location.pathname) ||
      (ctx.isTop && /\/main\.aspx$/i.test(location.pathname) && /Calendar/i.test(new URL(location.href).searchParams.get('TextURL') || '')),
    probes: [{ name: 'calendar', selector: '.fc', page: SCHEDULE }],
    start(ctx, cfg) {
      const cleanups = [];

      if (SCHEDULE.test(location.pathname)) {
        const flags = [cfg.rememberWeek && 'week', cfg.arrowKeys && 'keys'].filter(Boolean).join(',');
        document.documentElement.dataset.biAgenda = flags;
        cleanups.push(() => delete document.documentElement.dataset.biAgenda);

        const onPage = (e) => {
          if (e.source !== window || e.data?.source !== 'betterits-page' || e.data.type !== 'url') return;
          if (!ctx.isTop) window.parent.postMessage({ source: 'betterits', type: 'url', href: location.href }, location.origin);
        };
        window.addEventListener('message', onPage);
        cleanups.push(() => window.removeEventListener('message', onPage));

        if (cfg.tooltips) {
          cleanups.push(
            BI.each('.fc-event', (ev) => {
              if (!ev.title) ev.title = ev.innerText.replace(/\s+/g, ' ').trim().slice(0, 300);
            }),
          );
        }
      } else if (cfg.arrowKeys) {
        const onKey = (e) => {
          if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
          if (!['ArrowLeft', 'ArrowRight', 't', 'T'].includes(e.key)) return;
          const f = document.getElementById('ctl00_ContentAreaIframe');
          if (!f?.contentWindow) return;
          f.contentWindow.postMessage({ source: 'betterits', type: 'key', key: e.key }, location.origin);
          e.preventDefault();
        };
        document.addEventListener('keydown', onKey);
        cleanups.push(() => document.removeEventListener('keydown', onKey));
      }
      return { stop: () => cleanups.forEach((c) => c()) };
    },
  });
})();
