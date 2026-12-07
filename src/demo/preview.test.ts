import { expect, it } from "vitest";
import { displayCivilDate, previewFromForm } from "./preview";

it("keeps empty and zero amounts distinct in the preview", () => {
  const form = new FormData();
  form.set("name", " Sample Trial ");
  form.set("currency", "USD");
  form.set("amount", "");
  expect(previewFromForm(form)).toMatchObject({ name: "Sample Trial", price: "Price unknown" });
  form.set("amount", "0.00");
  expect(previewFromForm(form)).toMatchObject({ price: "USD 0.00" });
});

it("rejects a blank name", () => {
  const form = new FormData();
  form.set("name", "  ");
  expect(previewFromForm(form)).toBeNull();
});

it("displays a civil date without an inferred time or a shifted day", () => {
  expect(displayCivilDate("2026-12-05")).toBe("December 5, 2026");
  expect(displayCivilDate("")).toBe("Unknown");
});
