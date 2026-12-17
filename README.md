# betterits

A browser extension that makes itslearning less painful: themes, readable subject names, compact course cards, an agenda that remembers your week, and fewer iframe headaches. Works on every school's `*.itslearning.com`.

## Installing (unpacked)

1. Download the latest `betterits-vX.Y.Z.zip` from [Releases](https://github.com/MatthiasLubbertsen/betterits/releases) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the unzipped folder.
3. Open itslearning. The settings open on install, from the toolbar icon, and from the ★ button next to the notification bell.

Managed school laptops often block developer mode. If so, it only works on your own machine until it's on the Chrome Web Store.

## What it does

| Category | Feature | How |
| --- | --- | --- |
| Speed | Block Immersive Reader | declarativeNetRequest rule (`rules/immersive.json`), toggled from the background |
| | Preconnect | `<link rel=preconnect>` to platform/cdn |
| | Address bar sync | `main.aspx?TextURL=…` and `ContentArea.aspx` follow their iframe, so refresh and links work |
| | No scroll-in-scroll | cross-origin tool frames post their height to the parent |
| Courses | Readable names | `ta3.oo2.2627` → "Onderzoek en ontwerpen", via attributes + `::before` (React-safe) |
| | Compact cards / list | CSS only |
| | Load all courses | auto-clicks "Meer weergeven", without the scroll jump |
| Navigation | Sticky header, flatten single-item menus, hide menu items, settings button | |
| Agenda | Week in URL, ← → T keys, tooltips | `src/page/agenda-bridge.js` talks to itslearning's own jQuery FullCalendar (MAIN world) |
| Notifications | Hide "lid van de groep" noise | |
| Planner | Open on the first non-empty tab | |

## Layout

```
manifest.json
rules/immersive.json          static block rule, disabled until the feature turns it on
src/background.js             DNR toggling, log/probe/code storage, opens settings
src/shared/                   loaded by content scripts, background and settings page
  registry.js                 feature catalogue + settings schema (single source of truth)
  settings.js                 defaults, coercion, load/save
  subjects.js                 subject codes, generated from Melon (internal/subjects)
  themes.js                   built-in themes + theme file parser
  sync.js                     export/import + provider interface (Melon later)
src/content/
  core.js                     feature lifecycle, shared MutationObserver, logs, probes
  theme-engine.js             recolors the page from a theme palette
  content.css                 every rule gated behind an html.bi-* class
  features/*.js               one BI.define() per feature
src/page/agenda-bridge.js     MAIN-world script for the agenda frame
src/options/                  Slick-style settings page
```

No build step and no dependencies. Edit, then hit reload on `chrome://extensions`.

## Releasing

Bump `version` in `manifest.json` and merge to `main`. The Release workflow checks the syntax, zips the extension and publishes `vX.Y.Z` as a GitHub release (with generated notes). Pushes that don't change the version don't create a release.

## Adding a feature

1. Add an entry to `BI.FEATURES` in `src/shared/registry.js` (id, category, name, description, default, settings). The settings page renders it automatically.
2. Add the code in `src/content/features/`:

```js
BI.define('myFeature', {
  match: (ctx) => ctx.isTop && /CourseCards/.test(location.pathname),
  probes: [{ name: 'thing', selector: '.thing' }],   // shows up in diagnostics
  deps: (s) => s.names.overrides,                     // optional: restart when this changes
  start(ctx, cfg) {
    BI.htmlClass('bi-my-feature', true);
    const off = BI.each('.thing', (el) => { /* runs for every .thing, now and later */ });
    return { stop() { off(); BI.htmlClass('bi-my-feature', false); } };
  },
});
```

3. New file? Add it to `content_scripts[0].js` in the manifest.

Features start, stop and restart live when settings change, so `stop()` has to undo everything. Errors are caught per feature and end up in the logs.

Setting types (same as Slick's): `boolean`, `number` (`min`/`max`), `text` (`maxLength`), `select` (`options`), `color`, `names`. Optional: `description`, `when: { setting, is }` to show a setting only while another has a value, and `reload: true` for settings that need a page refresh.

## Themes

itslearning has no CSS variables, so the theme engine reads each element's computed colors and maps them onto the palette: white surfaces, grey backgrounds, dark text, light borders, and pastel course colors get tinted. It runs once at `DOMContentLoaded`, again at `load` only if new stylesheets arrived, and on every added node. All overrides are inline `!important` styles that get undone when you switch themes.

Theme files (import them on the Uiterlijk tab, or download the template there):

```json
{
  "name": "Mijn thema",
  "description": "optioneel",
  "mode": "dark",
  "colors": {
    "bg": "#181825", "surface": "#1e1e2e", "surface2": "#313244", "surface3": "#45475a", "border": "#45475a",
    "text": "#cdd6f4", "text2": "#bac2de", "text3": "#a6adc8", "accent": "#cba6f7", "link": "#89b4fa"
  },
  "css": ["/* optional extra CSS */"]
}
```

## Fonts

Bundled in `fonts/` (Latin subset, all OFL from Fontsource): Lexend, Inter, Outfit, Nunito, Atkinson Hyperlegible and OpenDyslexic, plus "Systeem" for your OS font. They're listed in `src/shared/fonts.js` and loaded through `web_accessible_resources`. Icon fonts (`.ili`, FontAwesome) are excluded from the override.

Custom CSS can use `--bi-font` and `--bi-bg`, `--bi-surface`, `--bi-text`, `--bi-accent` and the rest of the color keys.

## Other schools and diagnostics

Every feature declares **probes**: the selectors it expects. The extension checks them after each page load and shows the results on the Problemen oplossen tab ("Werkt het op jouw school?"). If something is red at another school, the **diagnostic report** (copy or download) holds:

- settings
- probe results per page
- which subject codes were seen and whether they resolved
- the last 200 log lines

It contains no names, grades, messages or URLs with query strings: the logger strips queries and emails before anything is stored.

## Melon sync (planned)

`src/shared/sync.js` defines providers as `{ id, name, available, pull(settings) → partial, push(settings) }`. `pull` returns only what the provider owns, and that gets merged over the local settings. Subject overrides use Melon's shape (`{ code: { nl, en } }`, same as `subjects.Name`), so they can go straight into Melon's global names.

A possible contract for Melon:

- `POST /api/betterits/link` with a koppelcode → token (no school passwords, same flow as Zermelo)
- `GET /api/betterits/subjects` → `{ code: { nl, en } }`
- `PUT /api/betterits/settings` → stores the export blob (`format: "betterits-export"`)

Until then: Synchronisatie → Exporteren / Importeren.

## Privacy

Everything stays in `chrome.storage.local`. The extension makes no network requests of its own.

## License

Apache-2.0, see `LICENSE`. Bundled fonts keep their own license (SIL OFL 1.1).

## Credits

Subject list from Melon. Settings UX inspired by Slick (3kh0/slick), written from scratch (Slick is GPLv3). Gear icon from Lucide (ISC). Fonts under the SIL Open Font License 1.1.
