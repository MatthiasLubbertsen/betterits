(() => {
  const BI = globalThis.BI;
  const SKIP_PARENTS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION', 'TITLE', 'NOSCRIPT']);
  const QUICK = /\.\d{4}\s*$/;

  // Course codes become names through attributes + CSS (::before), never by
  // replacing text, so React and jQuery can keep updating the original nodes.
  BI.define('courseNames', {
    deps: (s) => s.names.overrides,
    probes: [{ name: 'course card title', selector: '.coursecard__title', page: /CourseCards/i }],
    start(ctx, cfg) {
      const overrides = ctx.settings.names.overrides;
      const seen = new Map();
      let reportTimer = 0;

      const report = () => {
        clearTimeout(reportTimer);
        reportTimer = setTimeout(() => {
          const codes = [...seen.values()];
          if (codes.length) chrome.runtime.sendMessage({ type: 'bi:codes', codes }).catch(() => {});
        }, 1500);
      };

      function mark(el, text) {
        const c = BI.subjects.courseName(text, overrides, cfg.lang);
        if (!c) return;
        if (!seen.has(c.subject)) {
          seen.set(c.subject, { raw: c.raw, subject: c.subject, base: c.base, name: c.name, source: c.source || null });
          report();
        }
        if (!c.name) return;
        if (el.dataset.biName !== c.name) {
          if (!el.classList.contains('bi-cn')) {
            const fs = getComputedStyle(el).fontSize;
            if (parseFloat(fs) > 0) el.style.setProperty('--bi-fs', fs);
          }
          el.dataset.biName = c.name;
          el.dataset.biCode = c.raw;
          el.classList.add('bi-cn');
          if (!el.title) el.title = c.raw;
        }
      }

      function scan(root) {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
          acceptNode: (n) => (QUICK.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
        });
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          const el = n.parentElement;
          if (!el || SKIP_PARENTS.has(el.tagName) || el.childElementCount || el.closest('[data-bi-skip]')) continue;
          mark(el, el.textContent);
        }
      }

      BI.htmlClass('bi-course-names', true);
      BI.htmlClass('bi-cn-both', cfg.style === 'both');
      BI.ready(() => scan(document.body));
      const off = BI.watch((nodes) => nodes.forEach((n) => n.isConnected && scan(n)));
      return {
        stop() {
          off();
          clearTimeout(reportTimer);
          BI.htmlClass('bi-course-names', false);
          BI.htmlClass('bi-cn-both', false);
        },
      };
    },
  });

  BI.define('compactCards', {
    match: () => /CourseCards/i.test(location.pathname),
    probes: [
      { name: 'card list', selector: 'ul.coursecards-list' },
      { name: 'card', selector: '.coursecard' },
    ],
    start(ctx, cfg) {
      BI.htmlClass('bi-cards-compact', true);
      BI.htmlClass('bi-cards-list', cfg.layout === 'list');
      BI.htmlClass('bi-cards-nodate', cfg.hideUpdated);
      return {
        stop() {
          BI.htmlClass('bi-cards-compact', false);
          BI.htmlClass('bi-cards-list', false);
          BI.htmlClass('bi-cards-nodate', false);
        },
      };
    },
  });

  // Clicking "Meer weergeven" makes itslearning focus the new cards, which
  // scrolls the page; we undo that since nobody asked for the click.
  BI.define('loadAllCourses', {
    match: () => /CourseCards/i.test(location.pathname),
    probes: [{ name: 'course group', selector: '.coursecards-group' }],
    start() {
      let clicks = 0;
      const timers = [];
      const off = BI.each('.coursecards-group button.prom-button__secondary', (btn) => {
        if (clicks >= 30) return;
        timers.push(
          setTimeout(() => {
            if (!btn.isConnected || !btn.offsetParent || btn.disabled) return;
            clicks++;
            const x = scrollX;
            const y = scrollY;
            const onFocus = (e) => {
              if (e.target.closest?.('.coursecards-group')) e.target.blur();
              scrollTo(x, y);
            };
            document.addEventListener('focusin', onFocus, true);
            timers.push(setTimeout(() => document.removeEventListener('focusin', onFocus, true), 1500));
            btn.click();
          }, 150),
        );
      });
      return {
        stop() {
          off();
          timers.forEach(clearTimeout);
        },
      };
    },
  });
})();
