# FORMAT-SPEC – satzanalyse

> Specification of the data model, both export formats, and the packaged data files. The exporters are the reference implementation; this document is the contract. Version 1.0 (Part 1 draft).

## §1 Data model (engine `analyze()` output)

```
model = {
  ok: true,
  chars: <number of characters after NFC normalisation>,
  title: '', subtitle: '',            // optional document header (unused by the tool UI)
  sentences: [{ n: <1-based index>, greek: <normalised sentence text>, tokens: [<string>] }],
  vocab: [<token, unique, in order of first appearance>]
}
```

Error returns: `{ok:false, code:'empty'}` · `{ok:false, code:'limit', chars, limit}` · `{ok:false, code:'nogreek'}`. Sentence split: cut after `. · ; !` and newlines, only when followed by whitespace or end of text. Token: a run of Greek characters plus elision apostrophes (’ U+2019, ʼ U+02BC, ASCII '), containing at least one Greek character. Pasted text is normalised to Unicode NFC inside `analyze()` before anything else.

## §2 HTML export (exporter-html.js)

Self-contained, no `<script>`, print CSS: one sentence per page, no block split across pages. Structure:

```
hint (no-print, print advice) → h1 title → .sub subtitle → .focus focus line
box "Original text"        .orig: "(n) <span class=gk>sentence</span>" per line
box "Legend"               chips (14 functions, standard colours) + reading rules + abbreviations
h2 "PART 1 – Sentence-by-sentence analysis"
  .satz per sentence:
    .head  "Sentence n – <span class=gk>greek</span>"
    .body   .diagram (word blocks) → table.chunks → table.vtab → ol.steps → note → .ueb
box "Full translation"
h2 "PART 2 – Vocabulary and patterns"
  table.vocab → 3× .pat (pattern boxes) → endings table
footer credit
```

Word block `.wb` (three layers): `.fn` function label (blank `…` unless assigned; grey `#777` when unassigned, function colour when assigned) → `.word` the token → optional `.gl` short gloss (first sense, cut at ~24 chars) → `.form` morphology cell: exact/certain analysis, or guess + `" ?"`, or `(form?)` when nothing found, or `invariable`.

Sense-group table `table.chunks`: caption "Translation by sense groups (how the meanings connect)"; columns: Greek phrase | English | Notes. Default split: chunks of 4 tokens (mechanical; the learner regroups by meaning).

Verb table `table.vtab`: 8 columns – Form | Lemma | Person | Number | Tense | Mood | Voice | Subject.

Vocabulary table `table.vocab`: 6 columns – Form in text | Lemma (+" (ending stripped)" for derived hits) | POS | Suggested form | Gloss | ★. Note line under the table explains ★, "(ending stripped)" and "?".

Pattern box `.pat`: Example / Rule / Recognition tip; empty (exercise) without fill, pre-filled from corpus data with fill.

Endings table: rows `ending | identifies | examples in text`, max 12 pre-filled, all suggestions.

## §3 LaTeX export (exporter-tex.js)

Preamble 1:1 from the Satzanalyse canvas format (`\w \en \grp \chip`, environments `satz vtab steps ueb pat` – macros unchanged) + English `\renewcommand` label block. Documented deviation: the header row inside the `\vtab` macro definition is English (Form/Lemma/Pers./Num./Tense/Mood/Voice/Subject). Compile with XeLaTeX (fontspec, FreeSerif/DejaVu).

Structure mirrors §2 (`\begin{satz}` frames, `\w` blocks as comments for the learner, sense-group tabular, `\vtab` empty hint, `\steps`, `\ueb`, vocab `longtable`, 3 `pat` boxes, endings tabular). Dictionary and morphology hints are emitted as `%` comments per sentence, never inside the visible macros.

`&` counts per table row: vtab 7 · vocab longtable 4 · endings 2 · sense groups 2.

## §4 The seven steps

`SA.STEPS` holds the seven method prompts verbatim (find finite verbs / subjects / word blocks / government / AcI / negation / translation). Both exporters render them as-is; the .tex keeps the enumerate order.

## §5 Core dictionary (served by the greek-api core)

Load: `SA.init()` (called once at page load, assets/engine.js) dynamically imports the greek-api client bundle (`Engine`, `normalizeForm`, `api.version()`) from https://greek-api.quoctanvn.workers.dev/bundle/ and fetches `greek-core-dict.tsv` (6,210 entries, CORS + 1-day cache, static assets, 0 Worker quota). The dictionary is no longer packaged in this repository; sources and licenses: `docs/COPYRIGHT.md` §4 and the greek-api repository. Schema, one entry per line, tab-separated, no header:

```
lemma \t stem(s) \t pos \t gloss
```

- lemma: dictionary form, Unicode NFC, canonical accents (grave → acute); homonyms merged (glosses joined with "; ").
- stem(s): base stem(s) for morphological stripping, variants joined with `|` (e.g. `πόλε|πόλη|πόλ`); form-lemmas keep stem = lemma; proper names use the lemma itself.
- pos: Perseus-style class code (see §7).
- gloss: concise English, 1–3 senses.

Lookup: `dictLookup(token)` → greek-api `engine.lookup(normalizeForm(token))` (NFC + lowercase + grave-to-acute, so capital letters match). The four tiers (accent-exact with editorial keys → accents folded, breathings kept → breathings folded → base letters), stem stripping with augment/preverb/reduplication/ψ-ξ rebuilds, coverage scoring with the rank-gap tie-break and the known limits are implemented and documented in the greek-api repository (`docs/API.md`, `docs/ACCURACY.md`, `docs/DECISIONS.md` D12-D14); this tool pins nothing and inherits core fixes with the next bundle deploy. The adapter maps the result to the unchanged Part 1 entry shape:

```
{ lemma, stems, pos, gloss, derived, tier }
```

`derived` = the lemma was reconstructed by stripping an ending (tier "ending", rendered "(ending stripped)"); ambiguous or unknown forms answer null (never a guess).

## §6 Morphology (served by the greek-api core)

`morphLookup(token, entry)` → greek-api `engine.morph(normalizedToken, entry)`. The closed-class exact table and the eight ending tables (noun12, noun3, verb incl. the contracted -όω 3 Sg., sig, theta, verbMid, part, perf) live in the core; the entry's POS class gates the table choice (particles/conjunctions/prepositions/adverbs → "invariable"; without an entry the noun tables are tried first, then the verb tables). The adapter maps the core's MorphHint to the unchanged Part 1 shape:

```
{ cat, a (analysis note), e (matched ending), conf, f (features) }
```

- exact closed-class forms and invariables → **conf 2** (stated plainly); ending guesses → **conf 1**, rendered with "?" in both exporters.
- `e` is the matched ending; the core stores folded endings (final ς → σ), the adapter restores the final ς so the endings table shows real orthography (-ους, -οις). Rebuild bug fix: the old engine shipped the ending with a leading dash and the exporters prepended another one, rendering "--ουσ"; both exporters now show a single dash.
- Final iota subscript (ῃ/ᾳ/ῳ): Dat. Sg. (noun) or 2 Sg. present middle/passive (verb), chosen by POS class; these hints carry no ending (`e` empty), so they never appear in the endings table.
## §7 POS codes

| Code | Meaning |
| --- | --- |
| N-1m, N-1f | 1st declension noun, masc./fem. |
| N-2m, N-2f, N-2n | 2nd declension noun |
| N-3m, N-3f, N-3n | 3rd declension noun |
| N-P | proper name |
| N-ART | article |
| ADJ-12 | 1st/2nd declension adjective |
| ADJ-3 | 3rd declension adjective |
| V-1, V-2, V-3 | thematic / contract / -μι verb |
| V-I | irregular verb (εἰμί, εἶπον, οἶδα, φημί, …) |
| PRON-PERS/REFL/DEMO/REL/INTERR/INDEF/POSS/RECIP | pronoun classes |
| ADV, CONJ, PREP, PART, INTERJ, NUM | indeclinables and numerals |

The vocabulary table shows the code as-is (compact, standard); the Guide page explains the abbreviations.

The vocabulary table shows the code as-is (compact, standard); the Guide page explains the abbreviations.

## §8 Fill API + auto-analysis (Part 4) + sample corpus (Part 3 data)

`SA_HTML.build(model, fill)` and `SA_TEX.build(model, fill)` – optional second parameter; without it the frame is blank (§2). Shape:

```
fill = {
  hint: <focus line under the subtitle>,
  tr:   <full natural translation shown in the "Full translation" box>,
  sentences: [ sf per sentence, in order ],
  patterns: [ {ex, rule, tip} × 3 ]
}
sf = {
  fn:  { <tokenKey>: <FN key, optionally with a trailing "?"> },
  form:{ <tokenKey>: <exact analysis, no "?"> },
  gl:  { <tokenKey>: <gloss> },
  chunks: [ [greek, english, notes], … ],
  vtab:   [ [8 cells], … ] | [],      // [] = sentence has no finite verb
  note: <string>, woertlich: <literal translation>, tr: <natural translation>
}
```

A fn key with a trailing `"?"` renders the label with `" ?"` (machine suggestion, Part 4); the `\w` diagram in the .tex receives the plain key and carries the `"?"` in the morphology cell.

**Auto-analysis (Part 4)**: the tool passes `SA.autofill(model)` to both exporters. Per sentence it derives: `fn` from two-pass heuristics (finite verb → `Prad?`, infinitive → `Inf?`, participle → `Attr?`, cases → `Akk?`/`Dat?`/`Attr?`/`Vok?`, articles copy the following declinable's suggestion, nominative in a copula sentence → articular `Subj?` vs anarthrous `PN?`, PREP → `Adv?`, negation glosses → `Neg?`, CONJ → `Konj?`, ADV/PART/INTERJ → `Adv?`/`Part?`); `chunks` with gloss-based English (first dictionary sense; articles → "the"; εἰμί mapped to its tense/person; genitives → "of ...") and per-chunk grammar notes (preposition + governed case, finite-verb analysis with the subject in the ending); `vtab` rows for every finite verb (person, number, tense, mood, voice, subject pronoun in the ending); `woertlich`/`tr` gloss renderings; a `note` that lists forms not in the dictionary; top-level `patterns` from the endings recognised in the text. `SA.autofill()` answers `null` when the engine is not ready (offline → blank frame, §9). Everything is labelled: suggestions carry `"?"`, renderings are gloss-based, unknown forms are listed.

**tokenKey**: the token itself for its first occurrence in the sentence, `token#n` for the n-th occurrence (n ≥ 2); grave/acute in the key must match the analysed text. The vocabulary table merges the author `form`/`gl` per token (first occurrence) as the tf fallback.

`data/corpus.js` sets `window.SA_CORPUS = { items: [...] }`; item = `{ id, source, focus, title, subtitle, greek, tr, patterns, sentences }` and per sentence (aligned with the engine's sentence split) `{ fn, chunks, tr, note, form?, gl?, vtab? }`: `fn` is the complete, hand-verified function map (plain keys, no `?`; occurrence keys per tokenKey), `chunks` are the curated sense groups `[greek phrase, English, notes]` covering the sentence tokens in order, `form`/`gl` override misleading machine morphology hints or glosses in context, and the optional `vtab` (same 8-cell rows as §8) replaces the machine verb table where the morphology reader misreads a form (e.g. aorist vs. imperfect, deponent voice) or leaves a cell empty. `SA.corpusFill(item, model)` (engine, Part 3) merges: the curated `fn`, `chunks`, `tr`, `note`, `form`, `gl` and `vtab` replace the machine suggestions, the literal rendering stays machine-derived, the curated `patterns` replace the ending patterns, and the hint marks the frame as a hand-verified worked example. `corpus.html` renders the gallery grouped by `source` (lazy per-item iframe `srcdoc`, HTML download per item); the Tool page loads its sample button text from the same data.

## §9 Scope note (graceful degradation)

Until `SA.init()` resolves, and whenever the greek-api bundle cannot load (offline, blocked), `SA.dictLookup` and `SA.morphLookup` return null, `SA.autofill()` answers null and the exported frames stay blank: graceful behaviour, not a regression. The exporters consume the unchanged Part 1 entry shape `{lemma, stems, pos, gloss, derived}` and morph shape `{cat, a, e, conf}`, so the rebuild landed without touching them.
