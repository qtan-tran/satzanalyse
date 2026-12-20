/* corpus.js - sample corpus for the corpus gallery (Part 3).
 *
 * window.SA_CORPUS.items: worked examples with a hand-verified analysis.
 * The gallery (corpus.html) analyses each item with the engine and merges
 * the machine autofill with this curated data via SA.corpusFill(item,
 * model): the curated fn, chunks, tr, note, the per-token form and gl
 * overrides and the optional verb-table override (vtab, where the machine
 * misreads a form) replace the machine suggestions; the literal rendering
 * stays machine-derived (deterministic). Curated fn values are the
 * plain keys of SA.FN (no "?"); occurrence keys follow the exporter
 * convention (token, token#2, ...).
 *
 * Sources: John's Gospel (Greek New Testament text, public domain),
 * Xenophon-style prose composed for beginners (the sentence patterns
 * follow the greek-api golden corpus forms, ancient Greek, public domain).
 * Content CC BY-SA 4.0, see LICENSE. */

window.SA_CORPUS = { items: [

  {
    id: 'john-1-1',
    source: "John's Gospel",
    focus: 'article + subject · predicate nominative · prepositional phrases',
    title: 'John 1:1',
    subtitle: 'Greek New Testament (public domain)',
    greek: 'Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν, καὶ θεὸς ἦν ὁ λόγος.',
    tr: 'In the beginning was the Word, and the Word was with God, and the Word was God.',
    patterns: [
      { ex: 'λόγος, θεὸς',
        rule: 'The ending -ος marks Nom. Sg. m. (2nd declension).',
        tip: 'An article (ὁ) plus a -ος noun forms the subject block; without the article before εἰμί the -ος noun is the predicate (PN).' },
      { ex: 'τὸν θεόν',
        rule: 'The ending -ον marks Acc. Sg. m./n. (2nd declension).',
        tip: 'πρός takes the accusative: "with, toward". The article τόν matches the noun ending.' },
      { ex: 'ἀρχῇ',
        rule: 'The ending -ῃ (written -ῃ/-ᾳ) marks Dat. Sg. f. (1st declension).',
        tip: 'ἐν always takes the dative: "in the beginning" locates in time.' }
    ],
    sentences: [
      {
        fn: { 'Ἐν': 'Adv', 'ἀρχῇ': 'Dat', 'ἦν': 'Prad', 'ὁ': 'Subj', 'λόγος': 'Subj',
              'καὶ': 'Konj', 'ὁ#2': 'Subj', 'λόγος#2': 'Subj', 'ἦν#2': 'Prad',
              'πρὸς': 'Adv', 'τὸν': 'Akk', 'θεόν': 'Akk', 'καὶ#2': 'Konj',
              'θεὸς': 'PN', 'ἦν#3': 'Prad', 'ὁ#3': 'Subj', 'λόγος#3': 'Subj' },
        gl: { 'πρὸς': 'with, toward' },
        form: { 'ἀρχῇ': 'Dat. Sg. f. (1st decl., iota subscript)',
                'λόγος': 'Nom. Sg. m. (2nd decl.)',
                'λόγος#2': 'Nom. Sg. m. (2nd decl.)',
                'λόγος#3': 'Nom. Sg. m. (2nd decl.)',
                'θεόν': 'Acc. Sg. m. (2nd decl.)',
                'θεὸς': 'Nom. Sg. m. (2nd decl.)' },
        chunks: [
          ['Ἐν ἀρχῇ', 'in the beginning',
           'ἐν + dative = location; ἀρχή: Dat. Sg. f.'],
          ['ἦν ὁ λόγος', 'was the word',
           'the predicate stands first; the subject ὁ λόγος carries the article'],
          ['καὶ ὁ λόγος ἦν', 'and the word was',
           'καί joins the three clauses'],
          ['πρὸς τὸν θεόν', 'with God',
           'πρός + accusative; θεόν: Acc. Sg. m.'],
          ['καὶ θεὸς ἦν ὁ λόγος', 'and the word was God',
           'θεὸς without the article before ἦν = predicate nominative (PN), not a second subject']
        ],
        tr: 'In the beginning was the Word, and the Word was with God, and the Word was God.',
        note: 'All three clauses front the verb (Sperrstellung). θεὸς stands without the article before ἦν, so it is the predicate nominative: the subject ὁ λόγος keeps its article.'
      }
    ]
  },

  {
    id: 'john-1-3',
    source: "John's Gospel",
    focus: 'neuter plural subject · γίγνομαι · elision and negation',
    title: 'John 1:3',
    subtitle: 'Greek New Testament (public domain)',
    greek: 'πάντα δι’ αὐτοῦ ἐγένετο, καὶ χωρὶς αὐτοῦ ἐγένετο οὐδὲ ἕν.',
    tr: 'All things came into being through him, and without him not one thing came into being.',
    patterns: [
      { ex: 'ἐγένετο',
        rule: 'The ending -το marks 3 Sg. aorist mid./pass. (also impf. mid.).',
        tip: 'With γίγνομαι the middle has active meaning: "came into being".' },
      { ex: 'ἕν',
        rule: 'εἷς / μία / ἕν: the numeral "one", here Nom./Acc. Sg. n.',
        tip: 'A neuter form in -ν can be subject or object: the verb decides.' },
      { ex: 'αὐτοῦ',
        rule: 'The ending -ου marks Gen. Sg. (2nd declension and pronouns).',
        tip: 'Genitive after διά or χωρίς translates with the preposition: "through him", "without him".' }
    ],
    sentences: [
      {
        fn: { 'πάντα': 'Subj', 'δι’': 'Adv', 'αὐτοῦ': 'Attr', 'ἐγένετο': 'Prad',
              'καὶ': 'Konj', 'χωρὶς': 'Adv', 'αὐτοῦ#2': 'Attr', 'ἐγένετο#2': 'Prad',
              'οὐδὲ': 'Neg', 'ἕν': 'Subj' },
        gl: { 'πάντα': 'all things', 'δι’': 'through', 'ἐγένετο': 'came into being',
              'ἐγένετο#2': 'came into being', 'οὐδὲ': 'and not even', 'ἕν': 'one thing' },
        form: { 'πάντα': 'Nom./Acc. Pl. n. → subject here',
                'ἐγένετο': '3 Sg. aorist mid. (γίγνομαι)',
                'ἐγένετο#2': '3 Sg. aorist mid. (γίγνομαι)',
                'ἕν': 'Nom./Acc. Sg. n. → subject here' },
        vtab: [
          ['ἐγένετο', 'γίγνομαι', '3.', 'singular', 'aorist', 'indicative', 'middle', 'he/she/it (in the ending)'],
          ['ἐγένετο', 'γίγνομαι', '3.', 'singular', 'aorist', 'indicative', 'middle', 'he/she/it (in the ending)']
        ],
        chunks: [
          ['πάντα', 'all things',
           'πᾶς: Nom./Acc. Pl. n., the subject of ἐγένετο'],
          ['δι’ αὐτοῦ', 'through him',
           'διά + genitive; before a vowel διά elides to δι’; αὐτοῦ: Gen. Sg.'],
          ['ἐγένετο', 'came into being',
           'γίγνομαι, 3 Sg. aorist mid.: "become, come to be"'],
          ['καὶ χωρὶς αὐτοῦ', 'and without him',
           'χωρίς + genitive = "without"'],
          ['ἐγένετο οὐδὲ ἕν', 'came into being not even one thing',
           'οὐδέ negates; ἕν: subject of ἐγένετο, a neuter subject takes a singular verb']
        ],
        tr: 'All things came into being through him, and without him not one thing came into being.',
        note: 'A neuter plural subject (πάντα, ἕν) takes a singular verb (ἐγένετο). διά elides to δι’ before the vowel of αὐτοῦ. οὐδὲ negates the whole clause here: "not even one thing". The ending -το alone is ambiguous (aorist or imperfect middle): ἐγένετο is the second aorist of γίγνομαι, "came into being".'
      }
    ]
  },

  {
    id: 'john-1-4-5',
    source: "John's Gospel",
    focus: 'εἰμί with two nominatives · present vs imperfect · compound verb',
    title: 'John 1:4-5',
    subtitle: 'Greek New Testament (public domain)',
    greek: 'ἐν αὐτῷ ζωὴ ἦν, καὶ ἡ ζωὴ ἦν τὸ φῶς τῶν ἀνθρώπων· καὶ τὸ φῶς ἐν τῇ σκοτίᾳ φαίνει, καὶ ἡ σκοτία αὐτὸ οὐ κατέλαβεν.',
    tr: 'In him was life, and the life was the light of men. And the light shines in the darkness, and the darkness did not overcome it.',
    patterns: [
      { ex: 'ἐν τῇ σκοτίᾳ',
        rule: 'ἐν + Dat. Sg.: the dative marks location.',
        tip: 'Article τῇ plus a -ίᾳ ending: 1st declension dative, always after ἐν.' },
      { ex: 'φαίνει vs ἦν',
        rule: 'φαίνει: 3 Sg. pres. act. (-ει); ἦν: 3 Sg. impf. of εἰμί.',
        tip: 'The imperfect states an ongoing past condition ("was"); the present states what holds now ("shines").' },
      { ex: 'κατέλαβεν',
        rule: 'The ending -εν marks 3 Sg. aor./impf. act. (movable ν).',
        tip: 'Preverb κατά + λαμβάνω: the compound shifts to "take hold of, overcome".' }
    ],
    sentences: [
      {
        fn: { 'ἐν': 'Adv', 'αὐτῷ': 'Dat', 'ζωὴ': 'Subj', 'ἦν': 'Prad', 'καὶ': 'Konj',
              'ἡ': 'Subj', 'ζωὴ#2': 'Subj', 'ἦν#2': 'Prad', 'τὸ': 'PN', 'φῶς': 'PN',
              'τῶν': 'Attr', 'ἀνθρώπων': 'Attr' },
        gl: { 'αὐτῷ': 'him', 'ζωὴ': 'life', 'ζωὴ#2': 'life', 'φῶς': 'light' },
        form: { 'ζωὴ': 'Nom. Sg. f. (subject)', 'ζωὴ#2': 'Nom. Sg. f. (subject)',
                'φῶς': 'Nom. Sg. n. (predicate)', 'ἀνθρώπων': 'Gen. Pl. (2nd decl.)' },
        chunks: [
          ['ἐν αὐτῷ', 'in him',
           'ἐν + dative; αὐτῷ: Dat. Sg. m./n. of αὐτός'],
          ['ζωὴ ἦν', 'life was',
           'ζωή: Nom. Sg. f., the subject stands before the verb'],
          ['καὶ ἡ ζωὴ', 'and the life',
           'the article ἡ marks the subject of the next clause'],
          ['ἦν τὸ φῶς', 'was the light',
           'τὸ φῶς: Nom. Sg. n. with the article = predicate nominative (PN)'],
          ['τῶν ἀνθρώπων', 'of men',
           'Gen. Pl.: attribute (Attr) of φῶς']
        ],
        tr: 'In him was life, and the life was the light of men.',
        note: 'εἰμί links two nominatives: ἡ ζωή (subject, with article) and τὸ φῶς (predicate). The genitive τῶν ἀνθρώπων is an attribute: "the light of men".'
      },
      {
        fn: { 'καὶ': 'Konj', 'τὸ': 'Subj', 'φῶς': 'Subj', 'ἐν': 'Adv', 'τῇ': 'Dat',
              'σκοτίᾳ': 'Dat', 'φαίνει': 'Prad', 'καὶ#2': 'Konj', 'ἡ': 'Subj',
              'σκοτία': 'Subj', 'αὐτὸ': 'Akk', 'οὐ': 'Neg', 'κατέλαβεν': 'Prad' },
        gl: { 'φαίνει': 'shines', 'αὐτὸ': 'it', 'κατέλαβεν': 'overcame' },
        form: { 'σκοτία': 'Nom. Sg. f. (subject)',
                'σκοτίᾳ': 'Dat. Sg. f. (1st decl., iota subscript)',
                'φαίνει': '3 Sg. pres. act.',
                'αὐτὸ': 'Acc. Sg. n. (object)',
                'κατέλαβεν': '3 Sg. aorist act. (καταλαμβάνω)' },
        vtab: [
          ['φαίνει', 'φαίνω', '3.', 'singular', 'present', 'indicative', 'active', 'he/she/it (in the ending)'],
          ['κατέλαβεν', 'λαμβάνω', '3.', 'singular', 'aorist', 'indicative', 'active', 'he/she/it (in the ending)']
        ],
        chunks: [
          ['καὶ τὸ φῶς', 'and the light',
           'subject of φαίνει'],
          ['ἐν τῇ σκοτίᾳ', 'in the darkness',
           'ἐν + dative; σκοτίᾳ: Dat. Sg. f.'],
          ['φαίνει', 'shines',
           'φαίνω, 3 Sg. pres. act.'],
          ['καὶ ἡ σκοτία', 'and the darkness',
           'subject of κατέλαβεν'],
          ['αὐτὸ οὐ κατέλαβεν', 'did not overcome it',
           'αὐτό: Acc. Sg. n. object; οὐ negates; κατέλαβεν: 3 Sg. aor. act. of λαμβάνω with preverb κατά']
        ],
        tr: 'And the light shines in the darkness, and the darkness did not overcome it.',
        note: 'Same pattern as v. 4: τὸ φῶς with the article is the subject. κατέλαβεν is a compound (κατά + λαμβάνω): "take hold of, overcome". The augment in κατέ-λαβ-εν marks the aorist (a completed action), not the imperfect.'
      }
    ]
  },

  {
    id: 'xen-1',
    source: 'Xenophon-style prose',
    focus: 'predicate nominative · genitive attribute',
    title: 'Socrates, a friend of men',
    subtitle: 'Composed for beginners (public domain)',
    greek: 'ὁ Σωκράτης ἦν φίλος τῶν ἀνθρώπων.',
    tr: 'Socrates was a friend of men.',
    patterns: [
      { ex: 'Σωκράτης',
        rule: 'The ending -ης marks Nom. Sg. m. of 1st declension names.',
        tip: 'Masculine -ης nouns: Nom. -ης, Gen. -ου (τοῦ Σωκράτους).' },
      { ex: 'φίλος',
        rule: 'The ending -ος marks Nom. Sg. m. (2nd declension).',
        tip: 'Without the article before εἰμί a nominative is the predicate, not a second subject.' },
      { ex: 'τῶν ἀνθρώπων',
        rule: 'The ending -ων marks Gen. Pl. (1st/2nd declension).',
        tip: 'A genitive is an attribute: translate it with "of".' }
    ],
    sentences: [
      {
        fn: { 'ὁ': 'Subj', 'Σωκράτης': 'Subj', 'ἦν': 'Prad', 'φίλος': 'PN',
              'τῶν': 'Attr', 'ἀνθρώπων': 'Attr' },
        gl: { 'φίλος': 'friend' },
        form: { 'Σωκράτης': 'Nom. Sg. m. (1st decl.)',
                'φίλος': 'Nom. Sg. m. (2nd decl.)',
                'ἀνθρώπων': 'Gen. Pl. (2nd decl.)' },
        chunks: [
          ['ὁ Σωκράτης', 'Socrates',
           'Nom. Sg. m.; the article ὁ marks the subject'],
          ['ἦν', 'was',
           'εἰμί, 3 Sg. impf.; the subject is in the ending ("he/she/it")'],
          ['φίλος', 'a friend',
           'Nom. Sg. m. without the article = predicate nominative (PN)'],
          ['τῶν ἀνθρώπων', 'of men',
           'Gen. Pl., attribute of φίλος: "of human beings"']
        ],
        tr: 'Socrates was a friend of men.',
        note: 'εἰμί links two nominatives: ὁ Σωκράτης (subject, with article) and φίλος (predicate, without one). The genitive τῶν ἀνθρώπων attaches to φίλος: "a friend of men".'
      }
    ]
  },

  {
    id: 'xen-2',
    source: 'Xenophon-style prose',
    focus: 'deponent middle verb · complementary infinitive · substantivized adjective',
    title: 'Socrates wanted to do what is right',
    subtitle: 'Composed for beginners (public domain)',
    greek: 'ὁ Σωκράτης ἐβούλετο ποιεῖν τὸ δίκαιον.',
    tr: 'Socrates wanted to do what is right.',
    patterns: [
      { ex: 'ἐβούλετο',
        rule: 'The ending -το marks 3 Sg. impf./aor. mid./pass.',
        tip: 'With deponents (βούλομαι, δύναμαι) the middle form translates actively.' },
      { ex: 'ποιεῖν',
        rule: 'The ending -ειν marks the present active infinitive.',
        tip: 'βούλομαι + infinitive: "want to ..." completes the verb.' },
      { ex: 'τὸ δίκαιον',
        rule: 'Neuter article τό + adjective (Nom./Acc. Sg. n. -ον) forms a substantive.',
        tip: 'Translate τό + adjective as "the ... thing": "the right (thing)".' }
    ],
    sentences: [
      {
        fn: { 'ὁ': 'Subj', 'Σωκράτης': 'Subj', 'ἐβούλετο': 'Prad', 'ποιεῖν': 'Inf',
              'τὸ': 'Akk', 'δίκαιον': 'Akk' },
        gl: { 'ἐβούλετο': 'wanted', 'ποιεῖν': 'to do', 'δίκαιον': 'just, right' },
        form: { 'Σωκράτης': 'Nom. Sg. m. (1st decl.)',
                'δίκαιον': 'Nom./Acc. Sg. n. → substantive here',
                'ἐβούλετο': '3 Sg. impf. mid. (deponent: active sense)',
                'ποιεῖν': 'pres. act. inf.' },
        vtab: [
          ['ἐβούλετο', 'βούλομαι', '3.', 'singular', 'imperfect', 'indicative', 'middle', 'he/she/it (in the ending)']
        ],
        chunks: [
          ['ὁ Σωκράτης', 'Socrates',
           'subject with the article (compare Sample 1)'],
          ['ἐβούλετο', 'wanted',
           'βούλομαι, 3 Sg. impf. middle: a deponent with active meaning'],
          ['ποιεῖν', 'to do',
           'present active infinitive, completes βούλομαι'],
          ['τὸ δίκαιον', 'what is right',
           'adjective as a substantive with the article: Acc. Sg. n., object of ποιεῖν']
        ],
        tr: 'Socrates wanted to do what is right.',
        note: 'βούλομαι is a deponent: only middle/passive forms (-το) with active meaning. Its infinitive ποιεῖν completes the verb, and τό + adjective (τὸ δίκαιον) turns the adjective into a noun: "the right thing".'
      }
    ]
  },

  {
    id: 'xen-3',
    source: 'Xenophon-style prose',
    focus: 'accusative + infinitive (AcI) · imperfect',
    title: 'Socrates on hearing the truth',
    subtitle: 'Composed for beginners (public domain)',
    greek: 'Σωκράτης ἔλεγεν τοὺς ἀνθρώπους ἀλήθειαν ἀκούειν.',
    tr: 'Socrates used to say that men hear the truth.',
    patterns: [
      { ex: 'ἔλεγεν',
        rule: 'The ending -εν (with augment ἐ-) marks 3 Sg. impf. act.',
        tip: 'Unstressed augment ἐ- in front: ἔ-λεγ-ε(ν) "was saying, used to say".' },
      { ex: 'τοὺς ἀνθρώπους',
        rule: 'The ending -ους marks Acc. Pl. m. (2nd declension).',
        tip: 'After verbs of saying an accusative + infinitive follows: both form the AcI block (AcIS).' },
      { ex: 'ἀλήθειαν',
        rule: 'The ending -αν marks Acc. Sg. f. (1st declension).',
        tip: 'Inside the AcI block the object also stands in the accusative: one case covers both roles.' }
    ],
    sentences: [
      {
        fn: { 'Σωκράτης': 'Subj', 'ἔλεγεν': 'Prad', 'τοὺς': 'AcIS', 'ἀνθρώπους': 'AcIS',
              'ἀλήθειαν': 'Akk', 'ἀκούειν': 'Inf' },
        gl: { 'ἔλεγεν': 'used to say' },
        form: { 'Σωκράτης': 'Nom. Sg. m. (1st decl.)',
                'ἀνθρώπους': 'Acc. Pl. m. (subject of the infinitive)',
                'ἔλεγεν': '3 Sg. impf. act.',
                'ἀλήθειαν': 'Acc. Sg. f. (1st decl.)',
                'ἀκούειν': 'pres. act. inf.' },
        vtab: [
          ['ἔλεγεν', 'λέγω', '3.', 'singular', 'imperfect', 'indicative', 'active', 'he/she/it (in the ending)']
        ],
        chunks: [
          ['Σωκράτης', 'Socrates',
           'subject of ἔλεγεν (a proper name without article)'],
          ['ἔλεγεν', 'used to say',
           'λέγω, 3 Sg. impf. act.: repeated saying in the past'],
          ['τοὺς ἀνθρώπους', 'that men',
           'Acc. Pl. m.: the accusative subject of the infinitive (AcI)'],
          ['ἀλήθειαν ἀκούειν', 'hear the truth',
           'ἀλήθεια: Acc. Sg. f., object of the infinitive; ἀκούειν: present active infinitive']
        ],
        tr: 'Socrates used to say that men hear the truth.',
        note: 'Greek reports speech with accusative + infinitive (AcI): ἔλεγεν + τοὺς ἀνθρώπους (accusative subject) + ἀκούειν (infinitive) = "said that men hear ...". The accusative covers both the subject and the object of the infinitive block.'
      }
    ]
  }
] };
