const UNKNOWN_FLAG = "🌐";
const ISO_ALPHA2 = /^[A-Z]{2}$/;
// Regional indicator symbol "A" minus ASCII "A".
const REGIONAL_OFFSET = 0x1f1e6 - 65;

const regionNames = new Intl.DisplayNames(["ro"], { type: "region", fallback: "none" });

function normalize(code: string): string | null {
  const c = code.trim().toUpperCase();
  return ISO_ALPHA2.test(c) && c !== "XX" ? c : null;
}

/** ISO 3166-1 alpha-2 code → flag emoji (🌐 for unknown/invalid, incl. "XX"). */
export function countryFlag(code: string): string {
  const c = normalize(code);
  if (!c) return UNKNOWN_FLAG;
  return String.fromCodePoint(...[...c].map((ch) => ch.charCodeAt(0) + REGIONAL_OFFSET));
}

/** Romanian country name, or "Necunoscută" for unknown/invalid codes. */
export function countryName(code: string): string {
  const c = normalize(code);
  return (c && regionNames.of(c)) || "Necunoscută";
}
