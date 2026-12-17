// Feature catalogue. Shared by the content scripts (which attach the code)
// and the settings page (which renders the rows). Setting types follow Slick:
// boolean, number, text, select, color, names. `when` hides a setting unless
// another setting of the same feature has a value; `reload` marks settings
// that only apply after a page refresh.
(() => {
  const BI = (globalThis.BI ||= {});

  BI.CATEGORIES = {
    speed: { label: 'Snelheid', icon: 'bolt' },
    courses: { label: 'Vakken', icon: 'grid' },
    navigation: { label: 'Navigatie', icon: 'compass' },
    agenda: { label: 'Agenda', icon: 'calendar' },
    notifications: { label: 'Meldingen', icon: 'bell' },
    tasks: { label: 'Taken & planner', icon: 'check' },
  };

  BI.FEATURES = [
    {
      id: 'immersiveBlock',
      category: 'speed',
      name: 'Voorlezen uitzetten',
      description: 'Vakken laden sneller. Alleen de Luisteren-knop verdwijnt.',
      default: true,
      settings: {},
    },
    {
      id: 'preconnect',
      category: 'speed',
      name: 'Opdrachten sneller openen',
      description: 'Maakt op de achtergrond alvast verbinding.',
      default: true,
      settings: {},
    },
    {
      id: 'urlSync',
      category: 'speed',
      name: 'Vernieuwen houdt je plek',
      description: 'Na vernieuwen of terug ben je nog waar je was.',
      default: true,
      settings: {},
    },
    {
      id: 'fitEmbeds',
      category: 'speed',
      name: 'Eén scrollbalk',
      description: 'Geen scrollvak meer in een scrollvak bij opdrachten.',
      default: true,
      settings: {},
    },
    {
      id: 'courseNames',
      category: 'courses',
      name: 'Echte vaknamen',
      description: '“ta3.oo2.2627” wordt “Onderzoek en ontwerpen”.',
      default: true,
      settings: {
        style: {
          type: 'select',
          label: 'Weergave',
          default: 'both',
          options: [
            { value: 'both', label: 'Naam en code' },
            { value: 'name', label: 'Alleen naam' },
          ],
        },
        lang: {
          type: 'select',
          label: 'Taal',
          default: 'nl',
          options: [
            { value: 'nl', label: 'Nederlands' },
            { value: 'en', label: 'English' },
          ],
        },
      },
    },
    {
      id: 'compactCards',
      category: 'courses',
      name: 'Compacte vakken',
      description: 'Meer vakken op je scherm.',
      default: true,
      settings: {
        layout: {
          type: 'select',
          label: 'Indeling',
          default: 'compact',
          options: [
            { value: 'compact', label: 'Kaarten' },
            { value: 'list', label: 'Lijst' },
          ],
        },
        hideUpdated: { type: 'boolean', label: 'Datum verbergen', default: false },
      },
    },
    {
      id: 'loadAllCourses',
      category: 'courses',
      name: 'Alle vakken laden',
      description: 'Nooit meer op “Meer weergeven” klikken.',
      default: true,
      settings: {},
    },
    {
      id: 'stickyHeader',
      category: 'navigation',
      name: 'Menu blijft staan',
      description: 'Ook als je naar beneden scrolt.',
      default: true,
      settings: {},
    },
    {
      id: 'flattenMenus',
      category: 'navigation',
      name: 'Simpeler menu',
      description: '“Links” en “Apps” worden gewone knoppen.',
      default: true,
      settings: {},
    },
    {
      id: 'hideMenuItems',
      category: 'navigation',
      name: 'Menu opruimen',
      description: 'Verberg wat je school niet gebruikt.',
      default: true,
      settings: {
        grades: {
          type: 'boolean',
          label: 'Beoordelingsoverzicht',
          description: 'Staan je cijfers in Magister? Dan kan dit weg.',
          default: false,
        },
        plans: { type: 'boolean', label: 'Individuele plannen', default: false },
        eportfolio: { type: 'boolean', label: 'ePortfolio', default: false },
        groups: { type: 'boolean', label: 'Groepen', default: false },
      },
    },
    {
      id: 'settingsButton',
      category: 'navigation',
      name: 'betterits-knop',
      description: 'Naast je meldingen, opent deze instellingen.',
      default: true,
      settings: {},
    },
    {
      id: 'agendaPlus',
      category: 'agenda',
      name: 'Betere agenda',
      description: 'Onthoudt je week en werkt met ← en →.',
      default: true,
      settings: {
        rememberWeek: { type: 'boolean', label: 'Week onthouden', default: true },
        arrowKeys: {
          type: 'boolean',
          label: 'Pijltjestoetsen',
          description: 'T springt naar vandaag.',
          default: true,
        },
        tooltips: { type: 'boolean', label: 'Hele tekst bij aanwijzen', default: true },
      },
    },
    {
      id: 'notifFilter',
      category: 'notifications',
      name: 'Rustigere meldingen',
      description: 'Zonder “U bent nu lid van de groep”.',
      default: true,
      settings: {},
    },
    {
      id: 'plannerTab',
      category: 'tasks',
      name: 'Slimmere planner',
      description: 'Opent op de tab waar iets in staat.',
      default: true,
      settings: {},
    },
  ];

  BI.featureById = (id) => BI.FEATURES.find((f) => f.id === id);
})();
