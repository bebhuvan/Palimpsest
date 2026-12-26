/**
 * People of the Age (BUILD_PLAN §17): short profiles of the people who mattered in each era.
 * Each is an entity record; these are the eras they are chosen by.
 */

export const PEOPLE_ERA_BANDS = [
  { id: "before-500bce", from: -3400, to: -500 },
  { id: "500bce-1", from: -500, to: 1 },
  { id: "1-500", from: 1, to: 500 },
  { id: "500-1000", from: 500, to: 1000 },
  { id: "1000-1300", from: 1000, to: 1300 },
  { id: "1300-1500", from: 1300, to: 1500 },
  { id: "1500-1700", from: 1500, to: 1700 },
  { id: "1700-1800", from: 1700, to: 1800 },
  { id: "1800-1850", from: 1800, to: 1850 },
  { id: "1850-1900", from: 1850, to: 1900 },
  { id: "1900-1950", from: 1900, to: 1950 },
] as const;
export type PeopleEraId = (typeof PEOPLE_ERA_BANDS)[number]["id"];

/**
 * The dossier link a People of the Age profile carries is the nearest story in time from the
 * same region, not one the person appears in; pages show it as "Read next", never "Appears in".
 */
export const NEAREST_STORY_ROLE = "Nearest story in time from the same part of the world";
