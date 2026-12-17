(() => {
  const BI = globalThis.BI;

  BI.define('stickyHeader', {
    match: (ctx) => ctx.isTop,
    probes: [{ name: 'header', selector: 'header #l-header' }],
    start() {
      BI.htmlClass('bi-sticky-header', true);
      return { stop: () => BI.htmlClass('bi-sticky-header', false) };
    },
  });

  // "Links" and "Apps" are dropdowns holding a single link each. We add a
  // plain nav item for that link and hide the dropdown.
  BI.define('flattenMenus', {
    match: (ctx) => ctx.isTop,
    probes: [{ name: 'nav list', selector: 'ul.prom-navigation__items' }],
    start() {
      const added = [];
      const hidden = [];
      const off = BI.each('li.prom-navigation__listitem.has-submenu', (li) => {
        const top = li.querySelector(':scope > a.prom-navigation__item');
        const subs = [...li.querySelectorAll('a')].filter((a) => a !== top && a.getAttribute('href') && !a.getAttribute('href').startsWith('#'));
        if (subs.length !== 1) return;
        const sub = subs[0];
        const item = document.createElement('li');
        item.className = 'prom-navigation__listitem bi-flat';
        const a = document.createElement('a');
        a.className = 'prom-navigation__item';
        a.href = sub.href;
        if (sub.target) a.target = sub.target;
        if (sub.rel) a.rel = sub.rel;
        a.textContent = sub.textContent.trim();
        item.append(a);
        li.after(item);
        li.classList.add('bi-flattened');
        added.push(item);
        hidden.push(li);
      });
      BI.htmlClass('bi-flatten-menus', true);
      return {
        stop() {
          off();
          added.forEach((x) => x.remove());
          hidden.forEach((x) => x.classList.remove('bi-flattened'));
          BI.htmlClass('bi-flatten-menus', false);
        },
      };
    },
  });

  const HIDE_KEYS = ['grades', 'plans', 'eportfolio', 'groups'];
  BI.define('hideMenuItems', {
    match: (ctx) => ctx.isTop,
    start(ctx, cfg) {
      for (const k of HIDE_KEYS) BI.htmlClass('bi-hide-' + k, cfg[k]);
      return { stop: () => HIDE_KEYS.forEach((k) => BI.htmlClass('bi-hide-' + k, false)) };
    },
  });

  BI.define('settingsButton', {
    match: (ctx) => ctx.isTop,
    probes: [{ name: 'notification bell', selector: '#Notification' }],
    start() {
      let btn = null;
      const off = BI.each('#Notification', (bell) => {
        if (btn?.isConnected) return;
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'personal__items bi-settings-btn';
        btn.title = 'betterits-instellingen';
        btn.setAttribute('aria-label', 'betterits-instellingen');
        btn.dataset.biSkip = '';
        btn.innerHTML =
          '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.1 4.6 5 .6-3.7 3.4 1 5-4.4-2.5-4.4 2.5 1-5L4.9 7.7l5-.6z"/></svg>';
        btn.addEventListener('click', () => chrome.runtime.sendMessage({ type: 'bi:openOptions' }).catch(() => {}));
        bell.before(btn);
      });
      return {
        stop() {
          off();
          btn?.remove();
        },
      };
    },
  });
})();
