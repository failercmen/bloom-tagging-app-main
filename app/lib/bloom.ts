export const BLOOM_LEVELS = [
  "REMEMBER",
  "UNDERSTAND",
  "APPLY",
  "ANALYZE",
  "EVALUATE",
  "CREATE",
] as const;

export type BloomLevel = (typeof BLOOM_LEVELS)[number];

/** Revised Bloom taxonomy (Anderson & Krathwohl, 2001) — cognitive process dimension. */
export const BLOOM_EXPLANATIONS: Record<BloomLevel, string> = {
  REMEMBER:
    "Retrieving, recognizing, and recalling relevant knowledge from long-term memory.",
  UNDERSTAND:
    "Constructing meaning: interpreting, exemplifying, classifying, summarizing, inferring, comparing, explaining.",
  APPLY:
    "Carrying out or using a procedure in a familiar or new situation (executing / implementing).",
  ANALYZE:
    "Breaking into parts and relating them (differentiating, organizing, attributing).",
  EVALUATE:
    "Making judgments based on criteria and standards (checking, critiquing).",
  CREATE:
    "Reorganizing elements into a new whole or producing something original (generating, planning, producing).",
};
