// MAIN-world script for the agenda frame. Talks to itslearning's own jQuery
// FullCalendar. Settings arrive as data-bi-agenda="week,keys" on <html>.
(() => {
  if (window.__betteritsAgenda) return;
  window.__betteritsAgenda = true;

  const flags = () => (document.documentElement.dataset.biAgenda || '').split(',');
  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  function findCalendar() {
    const $ = window.jQuery;
    const el = document.querySelector('.fc');
    if (!$ || !el || !$.fn.fullCalendar) return null;
    const cal = $(el);
    try {
      cal.fullCalendar('getView');
      return cal;
    } catch {
      return null;
    }
  }

  function init(cal) {
    if (flags().includes('week')) {
      const m = /(?:^#|&)d=(\d{4})-(\d{2})-(\d{2})/.exec(location.hash);
      const v = /(?:^#|&)v=(\w+)/.exec(location.hash);
      try {
        if (v && cal.fullCalendar('getView').name !== v[1]) cal.fullCalendar('changeView', v[1]);
        if (m) cal.fullCalendar('gotoDate', new Date(+m[1], +m[2] - 1, +m[3]));
      } catch (e) {
        console.debug('[betterits] agenda restore failed', e);
      }
    }

    let last = '';
    setInterval(() => {
      if (!flags().includes('week')) return;
      let key;
      try {
        key = `d=${fmt(cal.fullCalendar('getDate'))}&v=${cal.fullCalendar('getView').name}`;
      } catch {
        return;
      }
      if (key === last) return;
      const first = !last;
      last = key;
      if (first && !location.hash) return;
      history.replaceState(history.state, '', '#' + key);
      window.postMessage({ source: 'betterits-page', type: 'url' }, location.origin);
    }, 400);

    const act = (key) => {
      if (!flags().includes('keys')) return false;
      if (key === 'ArrowLeft') cal.fullCalendar('prev');
      else if (key === 'ArrowRight') cal.fullCalendar('next');
      else if (key === 't' || key === 'T') cal.fullCalendar('today');
      else return false;
      return true;
    };
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;
      if (act(e.key)) e.preventDefault();
    });
    window.addEventListener('message', (e) => {
      if (e.origin !== location.origin || e.data?.source !== 'betterits' || e.data.type !== 'key') return;
      act(e.data.key);
    });
  }

  let tries = 0;
  const timer = setInterval(() => {
    const cal = findCalendar();
    if (cal) {
      clearInterval(timer);
      init(cal);
    } else if (++tries > 75) clearInterval(timer);
  }, 200);
})();
