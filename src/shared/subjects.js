// Standard subject codes, generated from Melon's internal/subjects/subjects.go
// so both apps resolve the same names. Overrides use the same shape
// ({ code: { nl, en } }), which is what a future Melon sync exchanges.
(() => {
  const BI = (globalThis.BI ||= {});

  const DEFAULTS = {
    "ak": { nl: "Aardrijkskunde", en: "Geography" },
    "ag": { nl: "Aardrijkskunde", en: "Geography" },
    "anw": { nl: "Algemene natuurwetenschappen", en: "General science" },
    "ar": { nl: "Arabisch", en: "Arabic" },
    "beco": { nl: "Bedrijfseconomie", en: "Business economics" },
    "be": { nl: "Bedrijfseconomie", en: "Business economics" },
    "bg": { nl: "Begeleiding", en: "Guidance" },
    "bi": { nl: "Biologie", en: "Biology" },
    "bo": { nl: "Bewegingsonderwijs", en: "Physical education" },
    "bio": { nl: "Biologie", en: "Biology" },
    "bv": { nl: "Beeldende vorming", en: "Visual arts" },
    "bte": { nl: "Beeldende vorming", en: "Visual arts" },
    "bsm": { nl: "Bewegen, sport en maatschappij", en: "Sport and society" },
    "ch": { nl: "Chinees", en: "Chinese" },
    "ckv": { nl: "CKV", en: "CKV" },
    "coach": { nl: "Coach", en: "Coach" },
    "dr": { nl: "Drama", en: "Drama" },
    "da": { nl: "Dans", en: "Dance" },
    "du": { nl: "Duits", en: "German" },
    "dutl": { nl: "Duits", en: "German" },
    "ec": { nl: "Economie", en: "Economics" },
    "econ": { nl: "Economie", en: "Economics" },
    "en": { nl: "Engels", en: "English" },
    "entl": { nl: "Engels", en: "English" },
    "fa": { nl: "Frans", en: "French" },
    "fatl": { nl: "Frans", en: "French" },
    "fi": { nl: "Filosofie", en: "Philosophy" },
    "fr": { nl: "Fries", en: "Frisian" },
    "gd": { nl: "Godsdienst", en: "Religious education" },
    "gds": { nl: "Godsdienst", en: "Religious education" },
    "gl": { nl: "Godsdienst en levensbeschouwing", en: "Religion and ethics" },
    "gr": { nl: "Grieks", en: "Greek" },
    "gtc": { nl: "Griekse taal en cultuur", en: "Greek language and culture" },
    "gs": { nl: "Geschiedenis", en: "History" },
    "ges": { nl: "Geschiedenis", en: "History" },
    "ha": { nl: "Handvaardigheid", en: "Crafts" },
    "hv": { nl: "Handvaardigheid", en: "Crafts" },
    "in": { nl: "Informatica", en: "Computer science" },
    "inf": { nl: "Informatica", en: "Computer science" },
    "it": { nl: "Italiaans", en: "Italian" },
    "kcv": { nl: "Klassieke culturele vorming", en: "Classical cultural education" },
    "ku": { nl: "Kunst", en: "Art" },
    "kua": { nl: "Kunst algemeen", en: "Art history" },
    "kubv": { nl: "Kunst beeldende vorming", en: "Visual arts" },
    "kumu": { nl: "Kunst muziek", en: "Music" },
    "kwt": { nl: "Keuzewerktijd", en: "Flex hour" },
    "la": { nl: "Latijn", en: "Latin" },
    "ltc": { nl: "Latijnse taal en cultuur", en: "Latin language and culture" },
    "lb": { nl: "Levensbeschouwing", en: "Ethics" },
    "lv": { nl: "Levensbeschouwing", en: "Ethics" },
    "lo": { nl: "Lichamelijke opvoeding", en: "Physical education" },
    "lob": { nl: "Loopbaanoriëntatie", en: "Career orientation" },
    "m&m": { nl: "Mens en maatschappij", en: "Humanities" },
    "mm": { nl: "Mens en maatschappij", en: "Humanities" },
    "m&n": { nl: "Mens en natuur", en: "Science" },
    "mn": { nl: "Mens en natuur", en: "Science" },
    "ma": { nl: "Maatschappijleer", en: "Social studies" },
    "maat": { nl: "Maatschappijleer", en: "Social studies" },
    "mask": { nl: "Maatschappijkunde", en: "Social sciences" },
    "maw": { nl: "Maatschappijwetenschappen", en: "Social sciences" },
    "men": { nl: "Mentoruur", en: "Mentor hour" },
    "ment": { nl: "Mentoruur", en: "Mentor hour" },
    "mt": { nl: "Mentoruur", en: "Mentor hour" },
    "mu": { nl: "Muziek", en: "Music" },
    "na": { nl: "Natuurkunde", en: "Physics" },
    "nat": { nl: "Natuurkunde", en: "Physics" },
    "nask": { nl: "Natuur- en scheikunde", en: "Physics and chemistry" },
    "ns": { nl: "Natuur- en scheikunde", en: "Physics and chemistry" },
    "ns1": { nl: "Natuur- en scheikunde 1", en: "Physics and chemistry 1" },
    "ns2": { nl: "Natuur- en scheikunde 2", en: "Physics and chemistry 2" },
    "ne": { nl: "Nederlands", en: "Dutch" },
    "netl": { nl: "Nederlands", en: "Dutch" },
    "nlt": { nl: "Natuur, leven en technologie", en: "Nature, life and technology" },
    "o&o": { nl: "Onderzoek en ontwerpen", en: "Research and design" },
    "oo": { nl: "Onderzoek en ontwerpen", en: "Research and design" },
    "pws": { nl: "Profielwerkstuk", en: "Final research project" },
    "re": { nl: "Rekenen", en: "Arithmetic" },
    "rek": { nl: "Rekenen", en: "Arithmetic" },
    "ru": { nl: "Russisch", en: "Russian" },
    "sk": { nl: "Scheikunde", en: "Chemistry" },
    "schk": { nl: "Scheikunde", en: "Chemistry" },
    "sp": { nl: "Spaans", en: "Spanish" },
    "sptl": { nl: "Spaans", en: "Spanish" },
    "stu": { nl: "Studie-uur", en: "Study hour" },
    "st": { nl: "Studie-uur", en: "Study hour" },
    "te": { nl: "Tekenen", en: "Drawing" },
    "tk": { nl: "Tekenen", en: "Drawing" },
    "tn": { nl: "Techniek", en: "Technology" },
    "tech": { nl: "Techniek", en: "Technology" },
    "tu": { nl: "Turks", en: "Turkish" },
    "vz": { nl: "Verzorging", en: "Health and care" },
    "wi": { nl: "Wiskunde", en: "Mathematics" },
    "wis": { nl: "Wiskunde", en: "Mathematics" },
    "wa": { nl: "Wiskunde A", en: "Mathematics A" },
    "wisa": { nl: "Wiskunde A", en: "Mathematics A" },
    "wb": { nl: "Wiskunde B", en: "Mathematics B" },
    "wisb": { nl: "Wiskunde B", en: "Mathematics B" },
    "wc": { nl: "Wiskunde C", en: "Mathematics C" },
    "wisc": { nl: "Wiskunde C", en: "Mathematics C" },
    "wd": { nl: "Wiskunde D", en: "Mathematics D" },
    "wisd": { nl: "Wiskunde D", en: "Mathematics D" },
  };

  const TEST_PREFIX = 'tts';
  const lowerFirst = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);

  // Mirrors subjects.Lookup in Melon: exact code, then without a trailing
  // level digit, overrides beating built-ins, and "tts…" meaning a test.
  function lookup(code, overrides = {}) {
    const key = String(code || '').trim().toLowerCase();
    if (!key) return null;
    for (const k of [key, key.replace(/[0-9]+$/, '')]) {
      const o = overrides[k];
      const d = DEFAULTS[k];
      if (o && (o.nl || o.en)) return { nl: o.nl || d?.nl || o.en, en: o.en || d?.en || o.nl, source: 'override', key: k };
      if (d) return { ...d, source: 'default', key: k };
    }
    if (key.startsWith(TEST_PREFIX) && key.length > TEST_PREFIX.length) {
      const n = lookup(key.slice(TEST_PREFIX.length), overrides);
      if (n) return { nl: 'Toets ' + lowerFirst(n.nl), en: n.en ? n.en + ' test' : '', source: n.source, key: n.key };
    }
    return null;
  }

  // itslearning course titles look like "ta3.oo2.2627", "a3.ne2/ta3.ne2.2627"
  // or "TA3B.mt.2627": class, subject (+ level), school year.
  const COURSE_RE = /^(?:[a-z0-9]+\.[a-z0-9&]+\/)*([a-z0-9]+)\.([a-z&]+[a-z0-9&]*?)(\d*)\.(\d{4})$/i;

  function parseCourse(text) {
    const raw = String(text || '').trim();
    if (raw.length > 60) return null;
    const m = COURSE_RE.exec(raw);
    if (!m) return null;
    return { raw, group: m[1], subject: (m[2] + m[3]).toLowerCase(), base: m[2].toLowerCase(), year: m[4] };
  }

  function courseName(text, overrides, lang = 'nl') {
    const c = parseCourse(text);
    if (!c) return null;
    const n = lookup(c.subject, overrides);
    if (!n) return { ...c, name: null };
    return { ...c, name: (lang === 'en' ? n.en : n.nl) || n.nl, source: n.source, key: n.key };
  }

  BI.subjects = { DEFAULTS, lookup, parseCourse, courseName };
})();
