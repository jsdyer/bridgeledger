function normal(text) {
  return text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bm(?:a)?c *(kay|donald)\b/g, "mac$1")
    .replace(/\bharbor\b/g, "harbour")
    .replace(/\b(hfx|ann) *0*(\d+)/g, (_, prefix, digits) => prefix + digits.padStart(3, "0"))
    .trim();
}

export function scopeBridges(bridges, query, scope) {
  const normalized = normal(query);
  const terms = normalized.split(/ +/).filter(Boolean);
  const specific = terms.filter(w => !/^bridges?$/.test(w));
  const words = specific.length ? specific : terms;
  const found = bridges.filter(b => {
    if (normalized.includes("halifax harbour") && !b.history) return false;
    const county = b.history || b.id.startsWith("HFX") ? "HFX" : "ANN";
    if (scope === "both" && !b.visits?.some(r => r.evidence.some(e => e.release === 2023))) return false;
    if (scope === "harbour" && !b.history) return false;
    if (["HFX", "ANN"].includes(scope) && county !== scope) return false;
    const text = normal([b.id, b.name, b.registryId, b.aliases,
      county === "HFX" ? "Halifax County" : "Annapolis County",
      b.history ? "Halifax Harbour Bridges Dartmouth" : "",
    ].join(" "));
    return words.every(w => text.includes(w));
  });
  // Prefer the actual crossing when the same name appears in a road record.
  return words.length ? found.sort((a, b) => Number(!!b.history) - Number(!!a.history)) : found;
}
export function rating(level, value) {
  if (value === null)
    return level === "2v" ? "No repeated rating" : "No rating entered";
  if (level === "1")
    return (
      value +
      " · " +
      ({ 1: "Poor", 2: "Fair", 3: "Good" }[value] ?? "Unclassified")
    );
  return value + " / 9";
}
export function comparable(visits, level) {
  const rows = visits.filter(
    (v) =>
      v.level === level &&
      v.finalised &&
      v.rating != null &&
      !v.evidence.some((e) => e.inError === true),
  );
  const dates = new Map();
  for (const item of rows) {
    if (dates.has(item.date) && dates.get(item.date)?.rating !== item.rating)
      dates.set(item.date, null);
    else if (!dates.has(item.date)) dates.set(item.date, item);
  }
  return [...dates.values()]
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date));
}
