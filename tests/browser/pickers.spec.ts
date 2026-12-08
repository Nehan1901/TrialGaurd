import { expect, test } from "@playwright/test";

test("uses a themed calendar with keyboard navigation, selection and clear", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/add");
  const date = page.getByRole("textbox", { name: /Expected renewal date/ });
  await date.fill("2026-12-05");
  const trigger = page.getByRole("button", { name: "Open expected renewal date calendar" });
  await trigger.press("Enter");
  const calendar = page.getByRole("dialog", { name: "Choose expected renewal date" });
  await expect(calendar).toHaveCSS("background-color", "rgb(41, 53, 43)");
  const selected = calendar.getByRole("button", { name: "Saturday, December 5, 2026" });
  await expect(selected).toBeFocused();
  await expect(selected).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({ path: testInfo.outputPath("dark-calendar.png") });
  await selected.press("ArrowRight");
  const next = calendar.getByRole("button", { name: "Sunday, December 6, 2026" });
  await expect(next).toBeFocused();
  await next.press("PageDown");
  const january = calendar.getByRole("button", { name: "Wednesday, January 6, 2027" });
  await expect(january).toBeFocused();
  await january.press("Enter");
  await expect(date).toHaveValue("2027-01-06");
  await expect(trigger).toBeFocused();

  await trigger.click();
  await calendar.getByRole("button", { name: "Clear" }).click();
  await expect(date).toHaveValue("");
  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(calendar).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByText("Advanced details",{exact:true}).click();
  const cutoff = page.getByRole("textbox", { name: /Provider cutoff date/ });
  await cutoff.fill("2026-02-30");
  await cutoff.press("Tab");
  await expect(page.getByText(/Enter a valid date/)).toBeVisible();
});

test("searches currencies and IANA zones and previews the selected values", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/add");
  await page.getByLabel("Subscription name").fill("Sample Studio");
  const currency = page.getByRole("button", { name: "Currency Unknown" });
  await currency.click();
  const choices = page.getByRole("dialog", { name: "Choose currency" });
  const search = choices.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("kuwait");
  await expect(choices.getByRole("button", { name: /KWD/ })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("mobile-dark-currency.png") });
  await search.press("ArrowDown");
  const dinar = choices.getByRole("button", { name: /KWD/ });
  await expect(dinar).toBeFocused();
  await dinar.press("Enter");
  await expect(page.getByRole("button", { name: "Currency KWD" })).toBeFocused();

  await page.getByLabel(/renewal amount/i).fill("4.125");
  await page.getByRole("button", { name: /Billing time zone Unknown/ }).click();
  const zone = page.getByRole("searchbox", { name: "Search time zones" });
  await zone.fill("no such place");
  await expect(page.getByRole("status")).toHaveText("No matching options. Try another search.");
  await zone.fill("kolkata");
  await zone.press("Enter");

  await page.getByRole("button", { name: /Record type Free trial/ }).click();
  await page.getByRole("dialog", { name: "Choose record type" }).getByRole("button", { name: "Subscription" }).click();
  await page.getByRole("button", { name: "Review details" }).click();
  const preview = page.getByRole("region", { name: "Record preview" });
  await expect(preview.getByText("Subscription · KWD 4.125")).toBeVisible();
  await expect(preview.getByText("Asia/Kolkata")).toBeVisible();
});

test("keeps the light calendar in view and accepts a tap at 320 pixels", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ viewport: { width: 320, height: 780 }, isMobile: true, hasTouch: true });
  try {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(new URL("/add", baseURL).href);
    await page.getByText("Advanced details",{exact:true}).click();
  const cutoff = page.getByRole("textbox", { name: /Provider cutoff date/ });
    await cutoff.fill("2026-02-10");
    await page.getByRole("button", { name: "Open provider cutoff date calendar" }).tap();
    const calendar = page.getByRole("dialog", { name: "Choose provider cutoff date" });
    await expect(calendar).toHaveCSS("background-color", "rgb(255, 254, 245)");
    const bounds = await calendar.boundingBox();
    expect(bounds?.x).toBeGreaterThanOrEqual(0);
    expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeLessThanOrEqual(320);
    await calendar.getByRole("button", { name: "Wednesday, February 11, 2026" }).tap();
    await expect(cutoff).toHaveValue("2026-02-11");
  } finally {
    await page.close();
  }
});
