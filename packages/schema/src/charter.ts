/**
 * The Scriptorium charter (BUILD_PLAN §10): the reader-facing promise for every piece of
 * machine-written prose on the site. The pipeline builds its writer prompts from this text and
 * the site can render it as a public "How this is written" page, so the rules a reader sees and
 * the rules a model is given can never drift apart.
 */

export const CHARTER_VERSION = "charter-1.1";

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
    "Palimpsest is a gateway and destination for all of human history — never an encyclopedia clone: spanning philosophy, economics, finance, science, religion, spirituality, mysticism, Gnosticism, paganism, chemistry, biology, archaeology, paleoentomology, cultural anthropology, art, and everyday life across every region, showing what binds humanity together while facing the mystery, wonder, horrors, evil, and banality of the past plainly.",
  audience:
    "Any curious reader — from an inquisitive teenager to a well-read adult — who deserves rich, lucid, intellectually serious narrative history without academic jargon or condescension.",
  voice: [
    {
      id: "V1",
      rule: "Write rich, lucid, rhythmic narrative English — the register of great public historians. Avoid hollow AI clichés and throat-clearing, never flatten natural English syntax.",
      why: "Great history prose pulls a reader forward by clarity, texture, and thought, never by formulaic filler or robotic choppiness.",
    },
    {
      id: "V2",
      rule: "Open on something concrete from the sources: a person, an object, a place, a number, a moment. Never open on a thesis or a stage direction.",
      why: "A concrete opening tells the reader at once what this is about and why it is worth reading.",
    },
    {
      id: "V3",
      rule: "Explain genuinely unfamiliar technical, institutional, or foreign terms in plain words the first time they appear, in stride; never define ordinary everyday English words.",
      why: "Explaining unfamiliar period terms keeps readers moving; defining common words sounds patronizing.",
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
      rule: "Where sources, chronicles, or linguistic traditions offer competing perspectives, rival interpretations, or genuine doubt, present them plainly as they stand, name who holds each view, give ranges, and keep every side traceable to its linked source.",
      why: "Flattening disagreement or uncertainty into fake consensus hides how historical knowledge actually works.",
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
