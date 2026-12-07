import { countryFlagCode, countryName } from "@/lib/country";

/** SVG flag (flag-icons) with the Romanian country name as tooltip and accessible label. */
export function CountryFlag({ code }: { code: string }) {
  const name = countryName(code);
  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={`fi fi-${countryFlagCode(code)} shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0/0.1)]`}
    />
  );
}
