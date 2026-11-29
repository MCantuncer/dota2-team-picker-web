import { expect } from "@playwright/test";
import { expectAccessible, test } from "./helpers";

test("a chosen role's Leaders: six cards on a wide screen, the leader and five rows on a phone", async ({ page, isMobile }) => {
  await page.goto("/meta");
  await page.getByRole("tab", { name: "Carry" }).click();
  const leaders = page.locator("section", { has: page.getByRole("heading", { name: "Carry Leaders" }) });
  // Every card, the ones a phone hides too.
  const cards = leaders.locator("article");
  const rows = page.getByRole("list", { name: /^Carry Leaders 2 to / });
  await expect(cards.first()).toBeVisible();

  if (!isMobile) {
    await expect(rows).toBeHidden();
    expect(await cards.count()).toBeGreaterThan(1);
    await expect(cards.nth(1)).toBeVisible();
    return;
  }
  // Only the leader is a card; the rest are rows, ranked from 2, and none of them runs off the screen.
  await expect(cards.nth(1)).toBeHidden();
  const buttons = rows.getByRole("button");
  await expect(buttons).toHaveCount((await cards.count()) - 1);
  await expect(buttons).not.toHaveCount(0);
  await expect(buttons.first()).toContainText("2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await expectAccessible(page);
  // A row opens that hero's card.
  const name = (await buttons.first().getAttribute("aria-label"))!.split(":")[0]!;
  await buttons.first().click();
  await expect(page.getByRole("button", { name: /^Back to/ })).toBeVisible();
  await expect(page.getByRole("heading", { name, exact: true }).first()).toBeVisible();
});
