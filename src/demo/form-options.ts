export type PickerOption = { value: string; label: string; detail?: string };

export function labeledOptions(values: readonly string[]): PickerOption[] {
  return values.map((value) => ({ value, label: value }));
}

const currencyCodes = (
  "USD EUR GBP INR AED AUD BDT BHD BRL CAD CHF CLP CNY COP CZK DKK EGP ETB GHS HKD HUF " +
  "IDR ILS ISK JOD JPY KES KRW KWD LKR MAD MXN MYR NGN NOK NPR NZD OMR PEN PHP PKR PLN " +
  "QAR RON RSD SAR SEK SGD THB TND TRY TWD UAH UGX VND XAF XOF ZAR"
).split(" ");
const currencyNames = new Intl.DisplayNames("en", { type: "currency" });

export const currencies: PickerOption[] = currencyCodes.map((value) => ({
  value,
  label: value,
  detail: currencyNames.of(value),
}));

const zoneNames: Record<string, string> = {
  "America/Los_Angeles": "Los Angeles (Pacific)",
  "America/Denver": "Denver (Mountain)",
  "America/Chicago": "Chicago (Central)",
  "America/New_York": "New York (Eastern)",
  "Europe/London": "London",
  "Asia/Kolkata": "Kolkata (India Standard Time)",
};
const popularZones = Object.keys(zoneNames);
const browserZones = Intl.supportedValuesOf("timeZone").filter((value) => value !== "Asia/Calcutta");
const zones = [...new Set([...popularZones, ...browserZones])];

export const timeZones: PickerOption[] = [
  { value: "", label: "Unknown" },
  { value: "UTC", label: "UTC", detail: "Coordinated Universal Time" },
  ...zones.map((value) => ({
    value,
    label: zoneNames[value] ?? value.split("/").at(-1)!.replaceAll("_", " "),
    detail: value,
  })),
];
