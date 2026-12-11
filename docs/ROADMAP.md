# ROADMAP – satzanalyse

> Work is organised in three parts. The owner reviews every draft before a push; every push is verified against the raw/blob API with its commit SHA. Status: ✅ done · 🔄 in progress · ⏸ deferred.

| # | Part | Scope | Status |
| --- | --- | --- | --- |
| 1 | Frame + shell + docs | Tool page, guide, corpus placeholder, style, engine base (sentence split, tokenisation, NFC input), both exporters with the fill API and `#n` keys, full docs set, licenses | ✅ done |
| 2 | Dictionary + engine + morphology | `assets/dict.js` (6,207-word core dictionary with explicit stems + POS classes; three-tier accent lookup + stem-stripping incl. augment after preverbs), `assets/morph.js` (closed-class forms + per-class ending tables: 3rd declension nouns, contract and -μι verbs, participles, perfect), engine wiring, tool integration | ✅ done |
| R | Rebuild on the greek-api core | Replace the internal dictionary + morphology engine with a thin adapter over the live [greek-api](https://github.com/qtan-tran/greek-api) client bundle (ES modules + TSV, CORS, ETag revalidation, 0 Worker quota); drop `assets/dict.js` + `assets/morph.js`; async `SA.init()` at page load with a status line and honest offline degradation; fix the double-dash ending rendering (`--ουσ` → `-ους`); docs + README + COPYRIGHT re-pointed to greek-api | ✅ done |
| 4 | Auto-analysis fill | `SA.autofill(model)` (owner decision 2026-12-11: no deliberate blanks, support the reader as far as mechanically possible): heuristic function suggestions with "?", gloss-based sense-group translations + grammar notes, finite-verb table, literal/natural translations, pattern boxes; both exporters consume the fill API; docs sweep to the new philosophy | ✅ done |
| 3 | Sample corpus + polish | `data/corpus.js` + corpus gallery: fully analysed sentences from John's Gospel and Xenophon (easy prose) as worked examples; final QA sweep, cross-links with the toolkit and the VN edition | ⏸ |

## Operating conventions

- Draft → review (demo + source canvases) → owner approval → push → verify via raw.githubusercontent with commit SHA (stale → blob API) → flip this roadmap → update the project knowledge.
- History: keep at most 6 entries, drop the oldest.
- QA sweep before pushing any file: no em dash (en dash – only), no CJK/Cyrillic/U+FFFD inside content, Greek apostrophe = ’ (U+2019), balanced HTML tags, balanced `{}` and `\begin`/`\end` in sample .tex, `&` counts per FORMAT-SPEC §3.
- Regression tests live in the project knowledge (work-tests/), not in the repository root; every part ships with a passing test script.

## History

- 2026-12-11: Part 4 done (auto-analysis fill, pushed and verified). The owner reversed the worksheet philosophy: no deliberate blanks – the tool supports the reader as far as mechanically possible, and chose gloss-based sense-group translations, heuristic function cells with "?" and both translation lines filled. `SA.autofill(model)` derives the §8 fill object from the dictionary + morphology (function heuristics, gloss renderings, finite-verb table, patterns); both exporters now consume fill (the .tex previously ignored it) and underline recognised endings inside the words through `SA.fold` (the greek-api bare-letter fold, added because a token can carry the accent on the ending syllable, θε-όν vs ending ον); docs (README, guide, ARCHITECTURE, FORMAT-SPEC, ROADMAP, in-page copy) swept to the new philosophy; 32/32 regression tests green against the live bundle + TSV.
- 2026-12-11: First live e2e done + cache-policy follow-up: the owner verified John 1:1 on the live page (engine status greek-api 0.1.0 · 6,210 entries, glosses, form hints, endings table). The endings table had come up empty before one hard refresh because the browser held the pre-D21 greek-api bundle from the old one-day cache; greek-api dropped that cache override (D22, ETag revalidation on every load) and the adapter comment + docs here were corrected to match.
- 2026-12-11: Rebuild done: the internal engine became a thin adapter over the greek-api client bundle (`SA.init()` imports Engine + normalizeForm + api.version and fetches the TSV; `dictLookup`/`morphLookup` keep the exact exporter shapes). `assets/dict.js` + `assets/morph.js` removed (~419 KB); the endings-table double-dash bug fixed; 24/24 regression tests green against the real bundle + TSV (work-tests/test-rebuild.test.mjs).
- 2026-11-13: Parts 1+2 pushed (commit 7039d1e, 18 files, md5-verified) and flipped to done; Part 3 next.
- 2026-11-13: Part 2 drafted on top of Part 1: the 6,207-lemma dictionary + morphology tables landed in `assets/`, the engine gained the tiered dictionary lookup (accent keys, stem index, augment/preverb/contract/ψ-ξ rebuilds, movable nu, capital folding) and the morphology runner; demo canvases rebuilt for review.
- 2026-11-13: project started; owner fixed the 3-part route, the ambitious morphology scope (3rd declension, contract/-μι verbs, participles, perfect from day one) and the corpus sources (John + Xenophon). Part 1 draft prepared for review.