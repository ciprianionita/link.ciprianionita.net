import { countryFlag, countryName } from "@/lib/country";

/** Flag emoji with the Romanian country name as tooltip and accessible label. */
export function CountryFlag({ code }: { code: string }) {
  const name = countryName(code);
  return (
    <span role="img" aria-label={name} title={name} className="text-base leading-none">
      {countryFlag(code)}
    </span>
  );
}
