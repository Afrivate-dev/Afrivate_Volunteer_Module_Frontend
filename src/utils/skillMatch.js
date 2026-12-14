const STOP_WORDS = new Set([
  "and", "the", "for", "with", "from", "your", "our", "that", "this", "into", "over",
]);

/** A skill matches when the whole name is in the text, or any meaningful word of it is. */
export function skillMatchesText(skill, text) {
  const phrase = String(skill || "").toLowerCase().trim();
  const haystack = String(text || "").toLowerCase();
  if (phrase.length < 3 || !haystack) return false;
  if (haystack.includes(phrase)) return true;
  return phrase
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 4 && !STOP_WORDS.has(word))
    .some((word) => haystack.includes(word));
}

export function opportunityMatchText(opportunity) {
  const tags = Array.isArray(opportunity?.role_skill_tags) ? opportunity.role_skill_tags.join(" ") : "";
  return `${opportunity?.title || ""} ${opportunity?.description || ""} ${tags}`;
}
