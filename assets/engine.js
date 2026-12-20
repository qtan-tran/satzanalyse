/* satzanalyse – engine.js (rebuild on the greek-api core)
 * Ancient Greek text engine: sentence splitting (Satz) + word-block
 * tokenisation, plus a thin adapter to the greek-api client bundle.
 * Philosophy (owner decision 2026-12-11): SUPPORT THE READER AS FAR AS
 * MECHANICALLY POSSIBLE – the tool pre-fills every cell derivable from
 * the dictionary + morphology (function heuristics, gloss-based
 * translations, verb tables); machine guesses carry a "?" and what
 * cannot be resolved stays blank, listed in the notes. The frame always
 * states which cells are suggestions.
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
  var BK = null;         /* greek-api bk (bare-letter fold) */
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
      BK = mods[1].bk;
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

  /* Bare-letter fold of the greek-api core (fold.js bk: accents,
   * breathings, subscript iota and final sigma dropped). Exporters
   * align a token tail with the ending hint through it: the hint is
   * stored accent-free, while the token can carry the accent on the
   * ending syllable (θε-όν vs ending ον). Falls back to the raw
   * string when the engine is not loaded. */
  function fold(s) {
    return BK ? BK(String(s)) : String(s);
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

  /* ---- automatic fill (Part 4, owner decision 2026-12-11) ---------------
   * The tool supports the reader as far as mechanically possible: every
   * cell derivable from the dictionary + morphology is pre-filled.
   * Machine guesses carry a "?" (function heuristics, ending guesses,
   * gloss-based translations); what cannot be resolved stays blank and
   * is listed in the notes. The frame always says which cells are
   * suggestions, so nothing is passed off as certain. */

  var FINITE_MOODS = ['indicative', 'subjunctive', 'optative', 'imperative'];
  var CASE_SHORT = {
    nominative: 'Nom.', genitive: 'Gen.', dative: 'Dat.',
    accusative: 'Acc.', vocative: 'Voc.'
  };

  function glossClean(gloss) {
    return String(gloss).split(';')[0].split(' / ')[0].split(',')[0]
      .replace(/\s*\([^)]*\)/g, '').trim();
  }

  function capFirst(s) {
    s = String(s);
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  function isFiniteVerb(m) {
    return !!(m && m.cat === 'verb' && m.f && m.f.mood &&
      FINITE_MOODS.indexOf(m.f.mood) >= 0);
  }

  /* English word for the gloss-based translation cells: articles become
   * "the", the copula is mapped to its tense/person, genitives read
   * "of ...", everything else takes the first dictionary sense. */
  function renderWord(t, d, m) {
    if (!d) return '[' + t + ']';
    if (d.pos === 'N-ART') return 'the';
    if (d.lemma === 'εἰμί') return beWord(m);
    var g = glossClean(d.gloss);
    if (m && m.f && m.f.case === 'genitive') return 'of ' + g;
    return g;
  }

  function beWord(m) {
    var T = {
      present: { '1': 'am', '2': 'are', '3': 'is', p: 'are' },
      imperfect: { '1': 'was', '2': 'were', '3': 'was', p: 'were' },
      future: { '1': 'will be', '2': 'will be', '3': 'will be', p: 'will be' }
    };
    if (!m || !m.f || !m.f.tense || !T[m.f.tense]) return 'was';
    var k = m.f.number === 'plural' ? 'p' : (m.f.person || '3');
    return T[m.f.tense][k] || 'was';
  }

  function subjectWord(m) {
    if (!m || !m.f || !m.f.person) return '';
    var p = m.f.person, n = m.f.number;
    var s = { '1': n === 'plural' ? 'we' : 'I',
      '2': n === 'plural' ? 'you (pl.)' : 'you',
      '3': n === 'plural' ? 'they' : 'he/she/it' }[p];
    return s ? s + ' (in the ending)' : '';
  }

  /* Function-cell suggestion for one token (always a guess, hence the
   * trailing "?"). Heuristics: finite verb = predicate, infinitive =
   * Inf, participle = Attr, articles copy the block noun, cases drive
   * Akk/Dat/Attr/Vok, with copula sentences an articular nominative is
   * read as the subject and an anarthrous one as the predicate
   * nominative. Returns null when nothing can be suggested. */
  function fnSuggest(i, dict, morph, hasEimi) {
    var d = dict[i], m = morph[i];
    if (!d || d.pos === 'N-ART') return null;
    if (m && m.cat === 'verb') {
      if (m.f && m.f.mood === 'infinitive') return 'Inf?';
      if (m.f && m.f.mood === 'participle') return 'Attr?';
      return 'Prad?';
    }
    if (m && m.f && m.f.case) {
      var c = m.f.case;
      if (c === 'genitive') return 'Attr?';
      if (c === 'dative') return 'Dat?';
      if (c === 'accusative') return 'Akk?';
      if (c === 'vocative') return 'Vok?';
      if (c === 'nominative') {
        if (hasEimi) {
          return (i > 0 && dict[i - 1] && dict[i - 1].pos === 'N-ART') ?
            'Subj?' : 'PN?';
        }
        return 'Subj?';
      }
    }
    if (d.pos === 'PREP') return 'Adv?';
    if (/^not\b/.test(glossClean(d.gloss))) return 'Neg?';
    if (d.pos === 'CONJ') return 'Konj?';
    if (d.pos === 'ADV') return 'Adv?';
    if (d.pos === 'PART' || d.pos === 'INTERJ') return 'Part?';
    if (d.pos === 'NUM') return 'Attr?';
    return null;
  }

  /* Sentence-level fill (FORMAT-SPEC §8 shape). */
  function autofillSentence(s) {
    var toks = s.tokens, i, j;
    var dict = [], morph = [];
    for (i = 0; i < toks.length; i++) {
      dict.push(dictLookup(toks[i]));
      morph.push(morphLookup(toks[i], dict[i]));
    }
    var hasEimi = false;
    for (i = 0; i < toks.length; i++) {
      if (dict[i] && dict[i].lemma === 'εἰμί' && isFiniteVerb(morph[i])) hasEimi = true;
    }

    /* function suggestions, two passes (articles follow their noun) */
    var sug = [];
    for (i = 0; i < toks.length; i++) sug.push(fnSuggest(i, dict, morph, hasEimi));
    for (i = 0; i < toks.length; i++) {
      if (dict[i] && dict[i].pos === 'N-ART' && !sug[i]) {
        for (j = i + 1; j < toks.length; j++) {
          if (dict[j] && dict[j].pos === 'N-ART') continue;
          if (morph[j] && morph[j].f && morph[j].f.case) { sug[i] = sug[j] || 'Attr?'; break; }
          if (morph[j] && morph[j].cat === 'verb') break;
        }
        if (!sug[i]) sug[i] = 'Attr?';
      }
    }
    var fnMap = {}, counts = Object.create(null);
    for (i = 0; i < toks.length; i++) {
      counts[toks[i]] = (counts[toks[i]] || 0) + 1;
      var key = counts[toks[i]] === 1 ? toks[i] : toks[i] + '#' + counts[toks[i]];
      if (sug[i]) fnMap[key] = sug[i];
    }

    /* finite-verb table */
    var vt = [];
    for (i = 0; i < toks.length; i++) {
      if (isFiniteVerb(morph[i]) && dict[i]) {
        var f = morph[i].f;
        vt.push([toks[i], dict[i].lemma,
          f.person ? f.person + '.' : '', f.number || '', f.tense || '',
          f.mood, f.voice || '', subjectWord(morph[i])]);
      }
    }

    /* sense-group rows: gloss-based English + morphology notes */
    var chunks = [];
    for (i = 0; i < toks.length; i += 4) {
      var grp = toks.slice(i, i + 4);
      var en = [];
      for (j = 0; j < grp.length; j++) en.push(renderWord(grp[j], dict[i + j], morph[i + j]));
      var notes = [];
      for (j = 0; j < grp.length && notes.length < 6; j++) {
        var t = grp[j], d = dict[i + j], m = morph[i + j];
        if (!d || d.pos === 'N-ART') continue;
        if (d.pos === 'PREP') {
          var nj = -1;
          for (var q = i + j + 1; q < toks.length; q++) {
            if (dict[q] && dict[q].pos === 'N-ART') continue;
            if (morph[q] && morph[q].f && morph[q].f.case) { nj = q; break; }
            if (morph[q] && morph[q].cat === 'verb') break;
          }
          if (nj >= 0) {
            notes.push(t + ' + ' + CASE_SHORT[morph[nj].f.case] + ' (' + toks[nj] + ')');
          }
        } else if (isFiniteVerb(m)) {
          notes.push(t + ' = ' + m.a + (m.conf < 2 ? ' ?' : '') +
            ', subject ' + subjectWord(m));
        } else if (m && m.f && m.f.case) {
          notes.push(t + ' = ' + m.a + (m.conf < 2 ? ' ?' : ''));
        }
      }
      chunks.push([grp.join(' '), capFirst(en.join(' ')), notes.join('; ')]);
    }

    /* translations (gloss-based renderings, mechanical by design) */
    var words = [];
    for (i = 0; i < toks.length; i++) words.push(renderWord(toks[i], dict[i], morph[i]));
    var woertlich = words.join(' ');

    /* honest note: what the machine could not resolve */
    var miss = [];
    for (i = 0; i < toks.length; i++) {
      if (!dict[i] && miss.indexOf(toks[i]) < 0) miss.push(toks[i]);
    }
    var note = 'Machine-filled: verify every "?" and the gloss-based translations.';
    if (miss.length) note += ' Not in the core dictionary: ' + miss.join(', ') + '.';

    return {
      fn: fnMap, chunks: chunks, vtab: vt, note: note,
      woertlich: woertlich, tr: capFirst(woertlich) + '.'
    };
  }

  /* Pattern boxes from the endings seen in the text (top 3). */
  function autofillPatterns(model) {
    var seen = Object.create(null), keys = [];
    model.vocab.forEach(function (t) {
      var d = dictLookup(t);
      var m = morphLookup(t, d);
      if (!m || !m.e) return;
      var k = m.e + '|' + m.a;
      if (!seen[k]) { seen[k] = { e: m.e, a: m.a, ex: [] }; keys.push(k); }
      var ex = seen[k].ex;
      if (ex.indexOf(t) < 0 && ex.length < 3) ex.push(t);
    });
    return keys.slice(0, 3).map(function (k) {
      var r = seen[k];
      return {
        ex: r.ex.join(', '),
        rule: 'The ending -' + r.e + ' identifies ' + r.a + ' (machine reading, verify).',
        tip: 'Compare the word blocks in Part 1: article and noun in the same case form one block.'
      };
    });
  }

  /* autofill(model): the fill object for SA_HTML.build(model, fill) and
   * SA_TEX.build(model, fill) (FORMAT-SPEC §8). Returns null when the
   * engine is not ready (offline: the frame degrades to blanks). */
  function autofill(model) {
    if (!ENGINE || !model || !model.ok || !model.sentences || !model.sentences.length) {
      return null;
    }
    var sentences = model.sentences.map(function (s) { return autofillSentence(s); });
    var tr = sentences.map(function (sf) { return sf.tr; }).join(' ');
    return {
      hint: 'Auto-analysis: cells with "?" and the gloss-based translations are machine suggestions – verify them.',
      tr: tr,
      patterns: autofillPatterns(model),
      sentences: sentences
    };
  }

  /* Corpus fill (Part 3): merge the machine autofill with the curated,
   * hand-verified analysis of a corpus item (data/corpus.js). The curated
   * sentence fields (fn, chunks, tr, note and the optional per-token form
   * and gl overrides) replace the machine suggestions, so a worked
   * example shows verified labels without "?" and gloss renderings that
   * fit the context. The verb table also has a curated override where the
   * machine misreads a form (aorist vs. imperfect, deponent voice); the
   * literal rendering stays machine-derived (deterministic). The curated
   * pattern boxes replace the machine ending patterns. */
  function corpusFill(item, model) {
    var af = autofill(model);
    if (!af) return null;
    var sentences = af.sentences.map(function (sf, i) {
      var cs = item.sentences && item.sentences[i];
      if (!cs) return sf;
      var out = {
        fn: cs.fn || sf.fn,
        form: cs.form || sf.form,
        gl: cs.gl || sf.gl,
        chunks: cs.chunks || sf.chunks,
        vtab: cs.vtab || sf.vtab,
        note: cs.note !== undefined ? cs.note : sf.note,
        woertlich: sf.woertlich,
        tr: cs.tr !== undefined ? cs.tr : sf.tr
      };
      return out;
    });
    return {
      hint: 'Worked example: this frame was verified by hand – compare it with your own analysis.',
      tr: item.tr || af.tr,
      patterns: item.patterns || af.patterns,
      sentences: sentences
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
    dictLookup: dictLookup, morphLookup: morphLookup, stats: stats,
    fold: fold,
    autofill: autofill,
    corpusFill: corpusFill
  };
})();
