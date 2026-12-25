/**
 * Corrections to written text that is stored outside the repository (the vault, the staged short
 * histories). The stored text stays as it was written; the build puts these right on the way out.
 */
type Edit = readonly [find: string, replace: string];

/** No early source names what killed Cuitláhuac; smallpox is the usual inference (see az-cuitlahuac). */
const CUITLAHUAC: Readonly<Record<string, readonly Edit[]>> = {
  "dossier/tenochtitlan-1519": [
    [
      "smallpox killed Emperor Cuitláhuac in 1520, and",
      "Emperor Cuitláhuac died in 1520, probably of smallpox, and",
    ],
    [
      "Smallpox then ended Cuitláhuac’s rule after eighty days, leaving",
      "Cuitláhuac then died after about eighty days in office, probably of smallpox, leaving",
    ],
    ["Smallpox shattered leadership during the struggle", "Smallpox struck during the struggle"],
    [
      "Smallpox devastated residents and removed Cuitláhuac, while",
      "Smallpox devastated residents and probably killed Cuitláhuac, while",
    ],
    [
      "devastated the population and killed Cuitláhuac",
      "devastated the population and probably killed Cuitláhuac",
    ],
    [
      "The epidemic killed Cuitláhuac after eighty days as ruler and weakened",
      "It probably killed Cuitláhuac, after about eighty days as ruler, and weakened",
    ],
    [
      "killed large numbers and ended Cuitláhuac’s short rule",
      "killed large numbers, probably Cuitláhuac among them",
    ],
  ],
  "story/chinampas-the-floating-farms-of-tenochtitlan": [
    [
      "Smallpox killed Emperor Cuitláhuac in 1520, and",
      "Emperor Cuitláhuac died in 1520, probably of smallpox, and",
    ],
    ["Smallpox kills Emperor Cuitláhuac", "Emperor Cuitláhuac dies, probably of smallpox"],
  ],
  "entity/cuauhtemoc": [
    [
      "but died of smallpox shortly afterwards",
      "but died shortly afterwards, probably of smallpox",
    ],
  ],
};

const CORRECTIONS: Readonly<Record<string, readonly Edit[]>> = {
  ...CUITLAHUAC,
  // The rebellion began in December 755; 751 is the battle of Talas, told elsewhere in the story.
  "dossier/tibetan-empire-samye-780": [
    [
      "An Lushan rebellion, which began in 751 and lasted",
      "An Lushan rebellion, which began in 755 and lasted",
    ],
  ],
  // The source gives the sum to him and his associates together.
  "entity/charles-maurice-de-talleyrand-perigord": [
    [
      "amassed about 10 million francs during",
      "with associates amassed about 10 million francs during",
    ],
  ],
  "entity/zhu-xi": [["played a pivotal role in shaping", "did much to shape"]],
};

function correctValue(value: unknown, edits: readonly Edit[]): unknown {
  if (typeof value === "string")
    return edits.reduce((text, [find, replace]) => text.replaceAll(find, replace), value);
  if (Array.isArray(value)) return value.map((v) => correctValue(v, edits));
  if (value !== null && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, v]) => [key, correctValue(v, edits)]),
    );
  return value;
}

/** The record with its corrections made; itself when it has none. */
export function corrected<T extends { slug: string }>(
  kind: "dossier" | "story" | "entity",
  record: T,
): T {
  const edits = CORRECTIONS[`${kind}/${record.slug}`];
  return edits ? (correctValue(record, edits) as T) : record;
}
