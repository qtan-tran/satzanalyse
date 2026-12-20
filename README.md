# satzanalyse

> Ancient Greek sentence analysis with an English interface – paste Greek text and receive a visual analysis worksheet in two formats: **static HTML** and **LaTeX (.tex)**, following the three-layer Satzanalyse method (morphology – syntax – semantics) and its seven steps.

This repository is developed and maintained by **Quoc-Tan Tran**, **Postdoctoral Researcher** at the **Institute for Studies of Science, Bielefeld University**.

## Getting started

- **Online** (once GitHub Pages is enabled): https://qtan-tran.github.io/satzanalyse/
- **Offline**: download the repository, open `index.html` in a browser – no installation. The analysis engine (dictionary + morphology) loads once from the **greek-api client bundle** at page load, so dictionary lookups need a connection; without one the tool still builds the frame, just without glosses and form hints.

## Workflow

1. Paste Greek text (max **1,500 characters** ≈ 15–20 sentences per run) into the text box. Your input is normalised to Unicode NFC, so decomposed or inconsistently encoded text still matches cleanly.
2. The tool splits sentences, tokenises word blocks, looks words up in the **core dictionary of ~6,200 classical Greek words** served by the [greek-api](https://github.com/qtan-tran/greek-api) core (built from the Perseus Vocabulary Tool, the DCC Greek core list and Middle Liddell; when a direct lookup misses, the core strips a case/personal ending and the ἐ- augment and guesses back to the dictionary, labelled "(ending stripped)"), suggests **morphology from per-class ending tables** (closed-class forms are certain; ending guesses carry a "?"), and generates the **analysis frame**: per sentence a three-layer word-block diagram, a "translation by sense groups" table, a verb table, the seven analysis steps, and a translation box; then PART 2 with vocabulary (in order of appearance, unique; pre-filled where found), pattern boxes and an automatic endings table.
3. Download the two files: `satzanalyse.html` (open and fill in with any editor, print to PDF via the browser) and `satzanalyse.tex` (compile via Overleaf/XeLaTeX – see the **Guide** page).
4. **Auto-analysis** (Part 4): every cell that can be derived from the dictionary + morphology is pre-filled – suggested sentence functions for the word blocks (heuristic guesses, marked "?"), the sense-group translations and notes (gloss-based machine renderings), the finite-verb table (person, number, tense, mood, voice, subject in the ending) and the literal/natural translation lines. Cells marked "?" are machine suggestions – verify them; "…" means the tool could not suggest anything (unknown or ambiguous form) – look it up yourself. Want a fully completed frame with human-checked analysis? Ask for an analysis directly in the chat.

## Position in the ecosystem

| Repository | Role |
| --- | --- |
| [graecum-vn](https://github.com/qtan-tran/graecum-vn) | Vietnamese Ancient Greek course portal, 48 lessons + 10 review lessons |
| [ancient-greek-toolkit](https://github.com/qtan-tran/ancient-greek-toolkit) | Lookup tool hub: lexica, texts, typing, practice, reference |
| [satzanalyse-vn](https://github.com/qtan-tran/satzanalyse-vn) | The Vietnamese edition of this sentence-analysis platform |
| [greek-api](https://github.com/qtan-tran/greek-api) | The shared morphology core behind this tool: public API + client bundle |
| **satzanalyse** (this repository) | The English edition: global audience, running on the greek-api core |

## Repository structure

```
index.html            Main tool
guide.html            Usage guide + how to export a PDF
corpus.html           Sample corpus (Part 3): fully analysed worked examples (John 1:1, 1:3, 1:4-5 + Xenophon-style prose)
assets/               style.css + engine.js (adapter over the greek-api client bundle)
                      + exporter-html.js + exporter-tex.js
data/                 corpus.js (Part 3) – sample sentences, hand-verified analysis (SA_CORPUS)
docs/                 ARCHITECTURE · ROADMAP · COPYRIGHT · FORMAT-SPEC · STYLE-AND-CONVENTIONS
```

The dictionary and the morphology engine live in [greek-api](https://github.com/qtan-tran/greek-api) and load client-side from its bundle (https://greek-api.quoctanvn.workers.dev/bundle/): 0 server calls, 0 quota, and every core fix arrives with the next bundle deploy.

## Roadmap

See `docs/ROADMAP.md`: Part 1 frame + shell + docs ✅ → Part 2 core dictionary + engine lookups + morphology ✅ → Rebuild on the greek-api client bundle ✅ → Part 4 auto-analysis fill ✅ → Part 3 sample corpus (John + Xenophon-style prose) + polish.

## License

- **Code**: MIT (see `LICENSE`).
- **Content** (docs, analysis frames, corpus): CC BY-SA 4.0 – https://creativecommons.org/licenses/by-sa/4.0/
- **Dictionary data** (served by [greek-api](https://github.com/qtan-tran/greek-api), not packaged here) builds on the Perseus Vocabulary Tool (CC BY-SA), the DCC Greek Core Vocabulary (CC BY-SA) and Middle Liddell (public domain); attribution is kept in `docs/COPYRIGHT.md` and in the greek-api repository.

When citing or reusing, credit: "satzanalyse – Quoc-Tan Tran, https://github.com/qtan-tran/satzanalyse, CC BY-SA 4.0 (content) + MIT (code)".
