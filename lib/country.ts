import flagIconCountries from "flag-icons/country.json";

const UNKNOWN = "xx";
const ISO_ALPHA2 = /^[a-z]{2}$/;

/** ISO 3166-1 alpha-2 codes that have an SVG in flag-icons. */
const FLAG_CODES = new Set(
  flagIconCountries.map((c) => c.code).filter((code) => ISO_ALPHA2.test(code)),
);

const regionNames = new Intl.DisplayNames(["ro"], { type: "region", fallback: "none" });

function normalize(code: string): string | null {
  const c = code.trim().toLowerCase();
  return ISO_ALPHA2.test(c) && c !== UNKNOWN ? c : null;
}

/**
 * flag-icons code (`fi fi-{code}`) for an ISO 3166-1 alpha-2 country code.
 * Unknown, invalid or flagless codes (incl. Vercel's "XX") map to "xx".
 */
export function countryFlagCode(code: string): string {
  const c = normalize(code);
  return c && FLAG_CODES.has(c) ? c : UNKNOWN;
}

/** Romanian country name, or "Necunoscută" for unknown/invalid codes. */
export function countryName(code: string): string {
  const c = normalize(code);
  return (c && regionNames.of(c.toUpperCase())) || "Necunoscută";
}
