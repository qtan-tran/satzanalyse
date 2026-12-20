# ARCHITECTURE – satzanalyse

> Ancient Greek sentence analysis with an English interface, fully client-side, no server, no build.

## 1. Position in the four-repository organisation

| Repository | Role | URL |
| --- | --- | --- |
| `graecum-vn` | Vietnamese course portal, 48 lessons + vocab/Anki | https://github.com/qtan-tran/graecum-vn |
| `ancient-greek-toolkit` | Lookup tool hub (lexica, texts, typing, practice) | https://github.com/qtan-tran/ancient-greek-toolkit |
| `satzanalyse-vn` | Sentence analysis platform, Vietnamese edition | https://github.com/qtan-tran/satzanalyse-vn |
| `greek-api` | Shared morphology core: public API + client bundle | https://github.com/qtan-tran/greek-api |
| **`satzanalyse`** (this repository) | Sentence analysis platform, **English edition** | https://github.com/qtan-tran/satzanalyse |

The repositories deploy independently and cross-link. This edition is the evolution of `satzanalyse-vn`: same method (three-layer word blocks, seven steps, Satzanalyse canvas formats), same philosophy, English interface. Since the rebuild, **the dictionary and the morphology engine are no longer part of this repository**: they live in the `greek-api` core (the project that was ported out of this tool's Part 2 engine) and load client-side from its bundle:

1. **greek-api core dictionary** (6,210 entries, `lemma \t stem(s) \t pos \t gloss`, built from the Perseus Vocabulary Tool, DCC Greek core list and Middle Liddell) with explicit stems and Perseus-style POS classes - the data-driven design that fixed the Vietnamese edition's tier-3 stem guessing.
2. **Class-aware morphology**: the POS code (N-1m, N-3f, V-1, V-2, V-3, ADJ-12, ADJ-3, ...) selects the ending table, which covers 3rd-declension nouns, contract verbs, -μι verbs, participles and the perfect.

This makes satzanalyse the first consumer of the greek-api client bundle (`docs/ROADMAP.md` P3): a pure UI that pins nothing, pays no server quota and inherits every core fix the day the bundle redeploys.

## 2. Data flow (100% client-side)

```
User pastes Greek text (≤ 1,500 characters, normalised to NFC)
        │
        ▼
greek-api client bundle (once at page load via SA.init(), CORS, ETag revalidation)
        │      https://greek-api.quoctanvn.workers.dev/bundle/
        │      ES modules: Engine + normalizeForm + api.version()
        │      fetch: greek-core-dict.tsv → in-memory index (~75 ms)
        ▼
assets/engine.js (thin adapter)  split sentences (. · ; ! + line breaks) →
        │                        tokenise word blocks (Greek chars + ’ ʼ ')
        │      dictLookup(token): engine.lookup(normalizeForm(token))
        │                        exact → key0 → key1 → ending-stripped tier;
        │                        ambiguous/miss → null (no guessing)
        │      morphLookup(token, entry): engine.morph() → closed-class /
        │                        invariable (conf 2) or per-class ending
        │                        guess (conf 1 – "?")
        ▼
intermediate model  { title, subtitle, sentences[{n, greek, tokens}],
        │            vocab[unique, in order of appearance] }
        ▼
SA.autofill(model)  per sentence: function suggestions (heuristic "?"),
        │           sense-group renderings + grammar notes, finite-verb
        │           table, translations; null when the engine is offline
        ├──► assets/exporter-html.js → satzanalyse.html (self-contained, print CSS)
        └──► assets/exporter-tex.js  → satzanalyse.tex (XeLaTeX/Overleaf)
        ▼
The learner verifies the "?" suggestions and completes what stayed blank
        ▼
PDF export: print the HTML from the browser, or compile the .tex (guide.html)
```

If the bundle cannot load (offline, blocked), `SA.init()` rejects, the status line says so and the rest of the pipeline still runs: the frame is generated, only glosses and form hints stay blank. The tool never blocks on the network.

The philosophy changed with the owner's decision of 2026-12-11 (Part 4): the tool **supports the reader as far as mechanically possible** – every cell derivable from the dictionary + morphology is pre-filled by `SA.autofill(model)`, which both exporters consume through the fill API `{hint, tr, sentences[], patterns[]}` (FORMAT-SPEC §8): suggested sentence functions per word block (two-pass heuristics: finite verb = predicate, cases drive Akk/Dat/Attr/Vok, articles copy their block noun, articular nominative = subject vs anarthrous = predicate nominative in copula sentences), gloss-based English renderings for the sense-group rows (first dictionary sense, articles = "the", the copula mapped to its tense/person, genitives = "of ..."), per-chunk grammar notes (preposition government, verb analysis with the subject in the ending), the finite-verb table, literal/natural translations and pattern boxes from the endings table. Every machine guess carries a "?" and unknown forms are listed in the notes – the frame always states which cells are suggestions; what cannot be derived mechanically stays blank. The sample corpus (Part 3) stays the separate branch: `corpus.html` loads `data/corpus.js` (hand analyses, reviewed) and calls the same fill API – a fully filled, human-checked worked example.

There is deliberately **no interactive worksheet**: the corresponding feature was built and then withdrawn in the Vietnamese edition on the owner's decision. The working standard for complete frames is the fill API above, driven by a manual analysis.

## 3. Mandatory technical principles

1. **No build**: self-contained static HTML + plain JS, no framework, no package manager, no build step. Opening `index.html` directly (file://) just works.
2. **No local data files**: since the rebuild, the repository ships no dictionary or morphology data. `SA.init()` loads the greek-api client bundle once (dynamic ES module import + one `fetch()` of the TSV; both CORS-enabled static assets, so file:// works too). This is the only network use; it touches no server code path (0 Worker quota) and degrades gracefully when offline.
3. **Server only if truly needed and loopback only** (e.g. `python3 -m http.server`); the product never depends on a server.
4. **Zero local dependencies**: no CDN scripts, no npm, no downloaded fonts (system fonts; exports use FreeSerif/DejaVu on the LaTeX side). The greek-api bundle is the single, versioned external resource.
5. **Stable URLs**: published paths are never renamed or moved; new content gets new files.
6. **No single-person dependency**: every design decision carries its rationale in `docs/ARCHITECTURE.md` and `docs/FORMAT-SPEC.md`; editorial conventions in `docs/STYLE-AND-CONVENTIONS.md`; operations in `docs/ROADMAP.md`.
7. **1,500-character input threshold** (~15–20 sentences) per run: enforced in `engine.js` (`SA.LIMIT`), shown by the UI counter, with a friendly error suggesting to split the text. Reason: keep the exported frame at the scale of one study session.
8. **Unicode NFC at the boundary**: the engine normalises pasted text to NFC inside `analyze()`, and the core normalises every lookup (`normalizeForm`: NFC + lowercase + grave-to-acute). Lookup keys accent-fold in tiers inside the greek-api Engine, and the index is built once per page load, per the owner's staff requirement: index once, then every lookup is instant.

## 4. Two parallel export formats

One model generates two formats with a 1:1 structure (full details: `docs/FORMAT-SPEC.md`):

| Component | HTML (exporter-html.js) | LaTeX (exporter-tex.js) |
| --- | --- | --- |
| Sentence frame | `.satz` (head + body) | `satz` environment `{Sentence n – {\grt …}}` |
| 3-layer word block | `.wb` (fn/word/form) | `\w{KEY}{block}{form}` |
| AcI / subordinate group | `.grp` | `\grp` |
| Sense-group table | `table.chunks` (3 columns) | `tabular >{\grt}l l l` (2 `&` per row) |
| Verb table | `.vtab` 8 columns | `\vtab{…}` (7 `&` per row) |
| Seven steps | `ol.steps` | `\steps{…}` |
| Translation | `.ueb` | `\ueb{wörtlich}{natürlich}` |
| Vocabulary | `.vocab` 6 columns (★ separate) | `longtable` 5 columns (4 `&`) |
| Patterns | `.pat` | `pat` environment |
| Endings table | `table` 3 columns | `tabular` 3 columns (2 `&`) |

The `.tex` preamble is taken 1:1 from the Satzanalyse canvas format (the `\w \en \grp \chip` macros and the `satz vtab steps ueb pat` environments are unchanged), plus an **English `\renewcommand` label block** after the preamble. One documented deviation from the Vietnamese edition: the header row inside the `\vtab` macro definition is set in English (Form / Lemma / Pers. / Num. / Tense / Mood / Voice / Subject), since it is part of this repository's own preamble, not of the shared canvas macros.

## 5. Data plan

- **Engine + dictionary (the rebuild, on the greek-api core)**: `SA.init()` imports the ES module bundle (`Engine`, `normalizeForm`, `api.version()`) from `https://greek-api.quoctanvn.workers.dev/bundle/`, fetches `greek-core-dict.tsv` (6,210 entries, `lemma \t stem(s) \t pos \t gloss`, stems joined with `|`, Perseus-style POS classes) and builds the in-memory index once (~75 ms). `dictLookup(token)` calls `engine.lookup(normalizeForm(token))`: the core's four tiers (exact / key0 / key1 / ending-stripped reconstruction, details in the greek-api docs) answer `{lemma, stems, pos, gloss, derived, tier}` – `derived` marks a tier-"ending" reconstruction, rendered "(ending stripped)" – and ambiguous or unknown forms answer null (no guessing). `morphLookup(token, entry)` calls `engine.morph()`: closed-class exact forms and invariables are certain (conf 2), per-class ending guesses carry conf 1 and the matched ending in `e` (the core stores folded endings; the adapter restores the final ς, so the endings table shows real orthography like -ους). The adapter maps both to the exact shapes the exporters have consumed since Part 1 (FORMAT-SPEC §5-6). The old Part 2 files `assets/dict.js` + `assets/morph.js` are gone from the repository (~419 KB less); dictionary sources and licenses live in `docs/COPYRIGHT.md` and in the greek-api repository.
- **Fixed in the rebuild**: the old engine returned the morphological ending with a leading dash and the exporters prepended another one, so the endings table rendered "--ουσ". The adapter returns the bare ending and the table now shows "-ους" (regression-locked in work-tests).
- **Part 3 – corpus** (`data/corpus.js`, `window.SA_CORPUS`): fully analysed sample sentences from the Greek New Testament (John 1:1, 1:3, 1:4-5) and Xenophon-style prose composed for beginners (public domain), hand-verified analysis as curated fill data. Item + sentence shape, the merge rule and the `#n` key convention (repeated tokens) in `docs/FORMAT-SPEC.md` §8. `SA.corpusFill(item, model)` (engine) merges the machine autofill with the curated sentence data (a curated verb-table override replaces machine rows where the morphology reader misreads a form, e.g. aorist vs. imperfect); the HTML exporter takes the second parameter `SA_HTML.build(model, fill)`; corpus.html is the gallery grouped by source (lazy per-item iframe srcdoc rendering, HTML download), and the Tool page loads its sample button from the same data. Fill for `.tex` is not planned for corpus items.

## 6. License constraints

Public domain + original material only, with the dictionary as the documented exception (CC BY-SA and PD sources, attributed); details in `docs/COPYRIGHT.md`. The corpus never copies adapted text from any copyrighted textbook.
