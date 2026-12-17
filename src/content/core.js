// Runs in every itslearning frame. Loads settings, starts the features that
// match this page, restarts them live when settings change, and reports
// probes (which expected elements exist) so other schools can send a useful
// diagnostics report.
(() => {
  const BI = (globalThis.BI ||= {});
  if (BI.coreLoaded) return;
  BI.coreLoaded = true;

  const impl = new Map();
  const running = new Map();
  const isTop = window.top === window;

  BI.define = (id, def) => impl.set(id, def);

  const pageKey = () =>
    location.pathname.replace(/\/\d+(?=\/|$)/g, '/:id').replace(/[^\w/.:-]/g, '').slice(0, 80) || '/';

  const sanitize = (s) =>
    String(s)
      .replace(/([a-z][a-z0-9+.-]*:\/\/[^\s?#'"]+)[?#][^\s'"]*/gi, '$1?…')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<email>')
      .slice(0, 300);

  function send(msg) {
    try {
      chrome.runtime.sendMessage(msg).catch(() => {});
    } catch {
      // Extension reloaded while the page stayed open: nothing to report to.
    }
  }

  BI.log = (level, scope, msg) => {
    const entry = { t: Date.now(), level, scope, msg: sanitize(msg), page: pageKey(), host: location.host, frame: isTop ? 'top' : 'frame' };
    (level === 'error' ? console.warn : console.debug)('[betterits]', scope, entry.msg);
    send({ type: 'bi:log', entry });
  };

  // DOM helpers shared by features.
  BI.ready = (fn) => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  };

  BI.htmlClass = (name, on) => document.documentElement.classList.toggle(name, !!on);

  BI.style = (id, css) => {
    let el = document.getElementById('bi-style-' + id);
    if (css == null) return el?.remove();
    if (!el) {
      el = document.createElement('style');
      el.id = 'bi-style-' + id;
      (document.head || document.documentElement).append(el);
    }
    if (el.textContent !== css) el.textContent = css;
  };

  // One shared MutationObserver; callbacks get the added elements, batched per frame.
  const watchers = new Set();
  let pending = [];
  let scheduled = false;
  let observer = null;
  function flush() {
    scheduled = false;
    const nodes = pending;
    pending = [];
    for (const w of watchers) {
      try {
        w(nodes);
      } catch (e) {
        BI.log('error', 'observer', e.message);
      }
    }
  }
  BI.watch = (fn) => {
    watchers.add(fn);
    if (!observer) {
      observer = new MutationObserver((records) => {
        for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) pending.push(n);
        if (pending.length && !scheduled) {
          scheduled = true;
          requestAnimationFrame(flush);
        }
      });
      BI.ready(() => observer.observe(document.body || document.documentElement, { childList: true, subtree: true }));
    }
    return () => watchers.delete(fn);
  };

  // Calls fn for every element matching selector, now and when added later.
  BI.each = (selector, fn) => {
    const seen = new WeakSet();
    const run = (root) => {
      const list = root.matches?.(selector) ? [root, ...root.querySelectorAll(selector)] : root.querySelectorAll(selector);
      for (const el of list) {
        if (seen.has(el)) continue;
        seen.add(el);
        fn(el);
      }
    };
    BI.ready(() => run(document));
    return BI.watch((nodes) => nodes.forEach(run));
  };

  BI.ctx = { isTop, pageKey, settings: null, path: location.pathname };

  function cfgFor(id, s) {
    return s.features[id];
  }

  const keyFor = (id, s) => JSON.stringify([cfgFor(id, s), impl.get(id).deps?.(s)]);

  function shouldRun(id, s) {
    if (s.paused || s.safeMode) return false;
    const def = impl.get(id);
    if (!def || !cfgFor(id, s)?.enabled) return false;
    try {
      return def.match ? !!def.match(BI.ctx) : true;
    } catch {
      return false;
    }
  }

  function start(id, s) {
    const def = impl.get(id);
    try {
      const handle = def.start(BI.ctx, cfgFor(id, s)) || {};
      running.set(id, { handle, cfg: keyFor(id, s) });
    } catch (e) {
      BI.log('error', id, 'start: ' + e.message);
    }
  }

  function stop(id) {
    const r = running.get(id);
    running.delete(id);
    try {
      r?.handle?.stop?.();
    } catch (e) {
      BI.log('error', id, 'stop: ' + e.message);
    }
  }

  function apply(s) {
    BI.ctx.settings = s;
    for (const id of impl.keys()) {
      const want = shouldRun(id, s);
      const r = running.get(id);
      if (!want && r) stop(id);
      else if (want && !r) start(id, s);
      else if (want && r && r.cfg !== keyFor(id, s)) {
        stop(id);
        start(id, s);
      }
    }
    BI.applyTheme?.(s);
    BI.applyFont?.(s);
  }

  function runProbes() {
    const s = BI.ctx.settings;
    if (!s || s.paused) return;
    const results = {};
    for (const [id, def] of impl) {
      if (!def.probes || !running.has(id)) continue;
      for (const p of def.probes) {
        if (p.page && !p.page.test(location.pathname)) continue;
        results[id + ':' + p.name] = !!document.querySelector(p.selector);
      }
    }
    if (Object.keys(results).length) send({ type: 'bi:probe', host: location.host, page: pageKey(), results });
  }

  BI.settings.load().then((s) => {
    apply(s);
    BI.settings.onChange(apply);
    window.addEventListener('load', () => setTimeout(runProbes, 2500), { once: true });
  });
})();
