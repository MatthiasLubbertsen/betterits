(() => {
  const BI = globalThis.BI;
  const NOISE = /lid van de groep|member of the group|medlem av gruppen|medlem af gruppen/i;

  BI.define('notifFilter', {
    match: (ctx) => ctx.isTop,
    start() {
      BI.htmlClass('bi-notif-filter', true);
      const off = BI.each('.itsl-personal-notification__item__title', (a) => {
        if (NOISE.test(a.textContent)) a.closest('li')?.classList.add('bi-notif-noise');
      });
      return {
        stop() {
          off();
          BI.htmlClass('bi-notif-filter', false);
        },
      };
    },
  });

  // Planner tabs read like "Huidig (0)", "Verleden (1)". If the open one is
  // empty, jump to the first non-empty one, keeping "past" as a last resort.
  BI.define('plannerTab', {
    match: () => /\/plans\//i.test(location.pathname),
    start() {
      const COUNT = /\((\d+)\)\s*$/;
      const PAST = /verleden|past|tidligere|tidigare/i;
      let done = false;
      const t0 = Date.now();

      const tabsNow = () => {
        const all = [...document.querySelectorAll('[role="tab"], nav a, nav button, ul a, ul button')].filter(
          (e) => e.childElementCount <= 3 && COUNT.test(e.textContent.trim()) && e.textContent.trim().length < 40,
        );
        if (all.length < 2) return null;
        const parent = all[0].parentElement?.parentElement;
        return all.filter((e) => e.parentElement?.parentElement === parent);
      };
      const isSelected = (e) =>
        e.getAttribute('aria-selected') === 'true' ||
        e.getAttribute('aria-current') === 'page' ||
        /selected|active|current/i.test(e.className) ||
        /selected|active|current/i.test(e.parentElement?.className || '');

      const tryJump = () => {
        if (done || Date.now() - t0 > 8000) return true;
        const tabs = tabsNow();
        if (!tabs) return false;
        done = true;
        const current = tabs.find(isSelected) || tabs[0];
        if (Number(COUNT.exec(current.textContent.trim())[1]) > 0) return true;
        const count = (e) => Number(COUNT.exec(e.textContent.trim())[1]);
        const target = tabs.find((e) => count(e) > 0 && !PAST.test(e.textContent)) || tabs.find((e) => count(e) > 0);
        if (target) target.click();
        return true;
      };

      let off = () => {};
      BI.ready(() => {
        if (!tryJump()) off = BI.watch(() => tryJump() && off());
      });
      return { stop: () => off() };
    },
  });
})();
