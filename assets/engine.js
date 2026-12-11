/* satzanalyse – engine.js (rebuild on the greek-api core)
 * Ancient Greek text engine: sentence splitting (Satz) + word-block
 * tokenisation, plus a thin adapter to the greek-api client bundle.
 * Philosophy: NEVER FABRICATE ANALYSIS – the tool only produces a
 * predetermined frame; anything it cannot determine is left blank
 * for the learner to fill in.
 * Dictionary + morphology: since the rebuild, both come from the
 * greek-api core (https://github.com/qtan-tran/greek-api), loaded
 * client-side as an ES module bundle; satzanalyse no longer ships its
 * own dictionary. A lookup hit pre-fills the gloss; a miss or an
 * ambiguous form stays blank – no guessing.
 * Code: MIT License. ES5 syntax (ES modules are imported dynamically,
 * so the file itself stays a plain script), no build step. */

var SA = (function () {
  'use strict';

  /* The greek-api deployment that serves the engine bundle. The bundle
   * is static (unmetered on the free tier) and CORS-enabled; responses
   * revalidate via ETag on every load, so a new core deploy is picked
   * up immediately. The page works as a pure client (0 Worker quota). */
  var BUNDLE_BASE = 'https://greek-api.quoctanvn.workers.dev/';

  /* Input threshold per paste run (fixed by the owner, shown in UI + docs). */
  var LIMIT = 1500;

  /* 14 sentence functions: keys match the LaTeX macros (\labKEY), labels in
   * English. Standard colours shared by the tool UI, the exported HTML and
   * the .tex canvas format. */
  var FN = [
    { k: 'Prad', en: 'predicate' },
    { k: 'Subj', en: 'subject' },
    { k: 'Akk', en: 'direct object (acc.)' },
    { k: 'Dat', en: 'indirect object (dat.)' },
    { k: 'Attr', en: 'attribute' },
    { k: 'PN', en: 'predicate nominative' },
    { k: 'Adv', en: 'adverbial' },
    { k: 'Inf', en: 'infinitive' },
    { k: 'Neg', en: 'negation' },
    { k: 'Part', en: 'particle' },
    { k: 'AcIS', en: 'AcI subject' },
    { k: 'Konj', en: 'conjunction' },
    { k: 'App', en: 'apposition' },
    { k: 'Vok', en: 'vocative' }
  ];
  var COLORS = {
    Prad: '#1F5FBF', Subj: '#C0392B', Akk: '#1E8449', Dat: '#16877A',
    Attr: '#8E44AD', PN: '#D9730D', Adv: '#8A6D1D', Inf: '#B03A6F',
    Neg: '#000000', Part: '#7F8C8D', AcIS: '#E0457B', Konj: '#5D6D7E',
    App: '#2E4A9E', Vok: '#4A235A'
  };

  /* The seven analysis steps – pre-filled as method prompts (FORMAT-SPEC §4). */
  var STEPS = [
    'Find every finite verb form. If there is no predicate, check for an ellipsis (usually ἐστί(ν)/εἰσί(ν)).',
    'Determine the subject of each verb. If the subject is not written out, it is inside the verb ending (e.g. -ω = 1st person singular); do not draw a separate subject box.',
    'Group words into blocks (Wortblock) via article + ending. A genitive between article and noun (Sperrstellung, hyphenated attribute position) makes three blocks in a row: article | genitive attribute | noun.',
    'Note the government (case government) of each verb and the case required by each preposition.',
    'Look for infinitives and check for an AcI (accusativus cum infinitivo). With several accusatives in an AcI, separate subject and object by meaning, position, article and context.',
    'Negation (οὐ/οὐκ/οὐχ, μή): what exactly does it negate?',
    'Translate: literal version (wörtlich), then natural version (natürlich).'
  ];

  var GREEK_CHAR = /[\u0370-\u03FF\u1F00-\u1FFF]/;
  /* A token is a run of Greek characters plus elision apostrophes
   * (’ U+2019, ʼ U+02BC, ASCII '), and must contain at least one Greek char. */
  var RAW_RE = /[\u0370-\u03FF\u1F00-\u1FFF\u2019\u02BC']+/g;

  /* Sentence split: cut after . · ; ! and newlines, but only when the next
   * character is whitespace or the end of the text.
   * (; is the Greek question mark, · the Greek semicolon.) */
  function splitSentences(text) {
    var out = [], buf = '', i, n = text.length, ch, nxt;
    for (i = 0; i < n; i++) {
      ch = text.charAt(i);
      buf += ch;
      if (ch === '.' || ch === '·' || ch === ';' || ch === '!' || ch === '\n') {
        nxt = i + 1 < n ? text.charAt(i + 1) : '';
        if (nxt === '' || /\s/.test(nxt)) { out.push(buf); buf = ''; }
      }
    }
    if (buf.trim()) out.push(buf);
    return out;
  }

  /* Tokenise one sentence into candidate word blocks. */
  function tokenize(sentence) {
    var toks = [], words = sentence.split(/\s+/), w, m, j;
    for (w = 0; w < words.length; w++) {
      RAW_RE.lastIndex = 0;
      m = words[w].match(RAW_RE);
      if (!m) continue;
      for (j = 0; j < m.length; j++) {
        if (m[j] && GREEK_CHAR.test(m[j])) toks.push(m[j]);
      }
    }
    return toks;
  }

  /* ---- greek-api core adapter ---------------------------------------------
   * init() loads the client bundle once (dynamic import, so this file
   * stays a plain ES5 script), fetches the dictionary TSV and builds
   * the in-memory index (~75 ms). Until init() resolves, dictLookup
   * and morphLookup answer null and the frame is generated blank –
   * the tool degrades gracefully, it never blocks.
   * Mapping to the shapes the exporters consume (unchanged since
   * Part 1, FORMAT-SPEC §5-6):
   *   dictLookup -> { lemma, stems, pos, gloss, derived } (+ tier)
   *   morphLookup -> { cat, a, e, conf } (a = analysis note, e = the
   *   matched ending restored to real orthography, conf 2 = certain,
   *   conf 1 = ending guess rendered with "?"). */
  var ENGINE = null;      /* greek-api Engine instance */
  var NF = null;         /* greek-api normalizeForm */
  var INFO = null;       /* { engine, data, indexFormat } via api.version() */
  var initPromise = null;
  var CACHE_DICT = {}, CACHE_MORPH = {};

  function init(opts) {
    if (initPromise) return initPromise;
    opts = opts || {};
    var base = String(opts.base !== undefined ? opts.base : BUNDLE_BASE);
    if (base.charAt(base.length - 1) !== '/') base += '/';
    initPromise = Promise.all([
      /* the loader modules of the page and the test suite both work:
       * browsers import the https bundle, the Node e2e test imports
       * the same files from the local build via a file:// base. */
      import(base + 'bundle/engine/engine.js'),
      import(base + 'bundle/engine/fold.js'),
      import(base + 'bundle/api.js'),
      opts.tsv !== undefined ? Promise.resolve(opts.tsv) :
        fetch(base + 'bundle/greek-core-dict.tsv').then(function (r) { return r.text(); })
    ]).then(function (mods) {
      ENGINE = new mods[0].Engine(mods[3]);
      NF = mods[1].normalizeForm;
      INFO = mods[2].version();
      return {
        engine: INFO.engine, data: INFO.data, indexFormat: INFO.indexFormat,
        entries: ENGINE.stats().entries
      };
    });
    return initPromise;
  }

  function ready() { return !!ENGINE; }

  /* Dictionary lookup for a token; returns an entry
   * { lemma, stems, pos, gloss, derived } or null (not found / ambiguous).
   * derived = the lemma was reconstructed by stripping an ending (tier
   * "ending"); exact/lemma-key tiers answer false. Ambiguous forms
   * answer null – never a guess (honesty principle, same as /v1). */
  function dictLookup(token) {
    if (!ENGINE) return null;
    var t = String(token);
    if (CACHE_DICT[t] !== undefined) return CACHE_DICT[t];
    var res = ENGINE.lookup(NF(t));
    var e = null;
    if (res) {
      e = {
        lemma: res.entry.lemma, stems: res.entry.stems, pos: res.entry.pos,
        gloss: res.entry.gloss, derived: res.tier === 'ending',
        tier: res.tier, rank: res.entry.rank
      };
    }
    CACHE_DICT[t] = e;
    return e;
  }

  /* Morphology hint for a token; entry = the dictLookup result
   * (optional, its POS class picks the ending tables). Returns
   * { cat, a, e, conf } or null. conf 2 = certain (exact table or
   * invariable), conf 1 = ending guess rendered with "?" by the
   * exporters. e = the matched ending with the final sigma restored
   * to ς (the greek-api tables store folded endings); empty for
   * exact/invariable/iota-subscript hints, which have no ending to
   * strip – the endings table skips them, as before. */
  function morphLookup(token, entry) {
    if (!ENGINE) return null;
    var t = String(token);
    if (CACHE_MORPH[t] !== undefined) return CACHE_MORPH[t];
    var h = ENGINE.morph(NF(t), entry || null);
    var m = null;
    if (h) {
      m = {
        cat: h.cat, a: h.note, conf: h.conf, f: h.f,
        e: h.end ? h.end.replace(/σ$/, 'ς') : ''
      };
    }
    CACHE_MORPH[t] = m;
    return m;
  }

  /* Engine status for the tool page: entry count + versions of the
   * greek-api core in use (transparency for the learner). */
  function stats() {
    if (!ENGINE) return { entries: 0, ready: false };
    var s = ENGINE.stats();
    return {
      entries: s.entries, forms: s.forms, stems: s.stems, ready: true,
      engine: INFO.engine, data: INFO.data, indexFormat: INFO.indexFormat
    };
  }

  /* Analyse the input; returns the model for both exporters, or a friendly
   * error code. The pasted text is normalised to Unicode NFC first, so text
   * typed or pasted in decomposed form (NFD) still matches dictionary keys
   * and renders consistently. */
  function analyze(raw, opts) {
    opts = opts || {};
    var text = String(raw || '').replace(/\r\n?/g, '\n').normalize('NFC');
    var trimmed = text.trim();
    var chars = Array.from(trimmed).length;
    if (chars === 0) return { ok: false, code: 'empty' };
    if (chars > LIMIT) return { ok: false, code: 'limit', chars: chars, limit: LIMIT };

    var sentences = [];
    splitSentences(trimmed).forEach(function (s) {
      var t = tokenize(s);
      if (t.length > 0) sentences.push({ greek: s.replace(/\s+/g, ' ').trim(), tokens: t });
    });
    if (sentences.length === 0) return { ok: false, code: 'nogreek' };

    var seen = Object.create(null), vocab = [];
    sentences.forEach(function (s, i) {
      s.n = i + 1;
      s.tokens.forEach(function (t) {
        var key = t.toLowerCase();
        if (!seen[key]) { seen[key] = 1; vocab.push(t); }
      });
    });

    return {
      ok: true, chars: chars,
      title: String(opts.title || '').trim(),
      subtitle: String(opts.subtitle || '').trim(),
      sentences: sentences,
      vocab: vocab
    };
  }

  return {
    LIMIT: LIMIT, FN: FN, COLORS: COLORS, STEPS: STEPS,
    BUNDLE_BASE: BUNDLE_BASE,
    init: init, ready: ready,
    analyze: analyze, splitSentences: splitSentences, tokenize: tokenize,
    dictLookup: dictLookup, morphLookup: morphLookup, stats: stats
  };
})();
