export function previewFromForm(form: FormData) {
  const name = String(form.get("name") ?? "").trim();
  if (!name) return null;

  return {
    name,
    kind: String(form.get("kind")),
    price: form.get("amount") === "" ? "Price unknown" : `${form.get("currency")} ${form.get("amount")}`,
    cadence: String(form.get("cadence")),
    intent: String(form.get("intent")),
    renewal: String(form.get("renewal")),
    cutoff: String(form.get("cutoff")),
    timezone: String(form.get("timezone")),
  };
}

export type DraftPreview = NonNullable<ReturnType<typeof previewFromForm>>;

export function displayCivilDate(value: string) {
  if (!value) return "Unknown";
  // The form supplies a calendar date. UTC preserves the entered day for display.
  const formatter = new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
  return formatter.format(new Date(`${value}T00:00:00Z`));
}
