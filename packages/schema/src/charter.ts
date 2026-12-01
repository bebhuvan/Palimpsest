/**
 * The Scriptorium charter (BUILD_PLAN §10): the reader-facing promise for every piece of
 * machine-written prose on the site. The pipeline builds its writer prompts from this text and
 * the site can render it as a public "How this is written" page, so the rules a reader sees and
 * the rules a model is given can never drift apart.
 */

export const CHARTER_VERSION = "charter-1.0";

interface CharterPrinciple {
  readonly id: string;
  readonly rule: string;
  readonly why: string;
}

interface DepthTier {
  readonly label: string;
  readonly words: readonly [number, number];
  readonly use: string;
}

export const CHARTER = {
  purpose:
    "Palimpsest is a gateway to all of human history for a general reader: every region, ordinary people as well as rulers, and the dark parts as plainly as the bright ones.",
  audience:
    "A curious fifteen-year-old or a busy adult, reading on a phone, with no special training.",
  voice: [
    {
      id: "V1",
      rule: "Write fluent, calm, read-aloud English. Prefer the plain word to the learned one.",
      why: "Most readers arrive from a search and leave at the first stiff sentence.",
    },
    {
      id: "V2",
      rule: "Open on something concrete from the sources: a person, an object, a place, a number, a moment. Never open on a thesis or a stage direction.",
      why: "A concrete opening tells the reader at once what this is about and why it is worth reading.",
    },
    {
      id: "V3",
      rule: "Explain a hard term in plain words the first time it appears, in the same sentence: a short clause, not a footnote.",
      why: "An unexplained term is where a general reader stops reading.",
    },
    {
      id: "V4",
      rule: "Add context where a reader would get lost: who these people were, where the place sits, what an office, unit or custom meant.",
      why: "History is hard mostly because of what the writer assumes the reader already knows.",
    },
    {
      id: "V5",
      rule: "Show how things worked (routines, materials, money, power) as far as the sources describe them.",
      why: "Mechanism is what turns a list of facts into understanding.",
    },
    {
      id: "V6",
      rule: "One idea per paragraph. Vary sentence length. Each paragraph moves the story forward and none repeats another.",
      why: "Rhythm and order are what make prose feel elegant; adjectives do not.",
    },
    {
      id: "V7",
      rule: "Name people, including ordinary people, and let people of the time speak in short quotations with who said it and when.",
      why: "Readers trust and remember voices more than summaries.",
    },
    {
      id: "V8",
      rule: "State hard history plainly and in proportion: violence, enslavement, famine, coercion. No euphemism, no relish, no lecture, no ranking of cruelty.",
      why: "Softening the past is a form of revisionism; dwelling on it is another.",
    },
    {
      id: "V9",
      rule: "Where sources disagree or numbers are uncertain, say so, say who holds each view, and give ranges.",
      why: "Showing the uncertainty is more honest, and more interesting, than hiding it.",
    },
    {
      id: "V10",
      rule: "Where the record is silent, say less, or say that it is silent. Never fill a gap from memory.",
      why: "A confident invented detail does more harm than an honest gap.",
    },
  ] satisfies readonly CharterPrinciple[],
  depthTiers: {
    card: { label: "Card", words: [35, 60], use: "Map popovers and lists." },
    summary: { label: "Summary", words: [150, 250], use: "Every record that has a page." },
    briefing: {
      label: "Briefing",
      words: [1200, 2500],
      use: "Only records whose evidence is rich enough to carry it.",
    },
  } satisfies Record<string, DepthTier>,
  invariants: [
    {
      id: "I1",
      rule: "Every sentence rests on the sources gathered for it; its numbers, years and names appear in those sources.",
      why: "So any sentence can be traced and checked.",
    },
    {
      id: "I2",
      rule: "Two places are called connected only when a source says they were in contact. Otherwise they are shown as happening at the same time.",
      why: "Things that happen in the same century are not linked by default.",
    },
    {
      id: "I3",
      rule: "Contested facts are shown as contested, with who holds each view. Death tolls and populations are ranges with who estimated them.",
      why: "A single tidy number often hides a live argument.",
    },
    {
      id: "I4",
      rule: "Hard history found in the sources appears in the prose.",
      why: "Leaving it out is how comfortable myths survive.",
    },
    {
      id: "I5",
      rule: "Old texts are quoted as voices of their time, with who wrote them and why, never used as plain fact.",
      why: "A chronicle tells you what its author wanted remembered.",
    },
    {
      id: "I6",
      rule: "Every machine-written passage is labelled as such and carries its model, prompt version and the sources it used.",
      why: "Readers deserve to know how a page was made.",
    },
  ] satisfies readonly CharterPrinciple[],
  sensitiveTopics: [
    "violence and massacre",
    "enslavement and forced labour",
    "famine and disease",
    "religion",
    "caste",
    "colonial rule",
    "living disputes over land, identity or memory",
  ],
} as const;
