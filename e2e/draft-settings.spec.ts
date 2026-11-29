import { expect, type Locator } from "@playwright/test";
import { choosePlanFor, expectAccessible, test } from "./helpers";

/** The vertical middle of a control, to tell which line of the head it sits on. */
const middle = async (control: Locator) => {
  const box = (await control.boundingBox())!;
  return box.y + box.height / 2;
};

test("Draft's settings are one line: Role stays open, Rank and Plan For are menus", async ({ page, isMobile }) => {
  await page.goto("/draft");
  const role = page.getByRole("group", { name: "Role" });
  const rank = page.getByRole("button", { name: /^Rank: / });
  const plan = page.getByRole("button", { name: /^Plan For: / });

  // Role is still one tap, with no menu to open.
  await role.getByRole("button", { name: "Hard Support" }).click();
  await expect(role.getByRole("button", { name: "Hard Support" })).toHaveAttribute("aria-pressed", "true");

  // Role and Rank share a line. Plan For joins them from a tablet up; on a phone it sits beside the title.
  expect(Math.abs((await middle(role)) - (await middle(rank)))).toBeLessThan(2);
  const planLine = isMobile ? page.getByRole("heading", { name: "Draft", level: 1 }) : role;
  expect(Math.abs((await middle(plan)) - (await middle(planLine)))).toBeLessThan(2);

  // Rank opens on the chosen value, stays on the screen, and a choice closes it and shows on the button.
  await expect(rank).toHaveAccessibleName("Rank: All Ranks");
  await rank.click();
  const ranks = page.getByRole("group", { name: "Rank" });
  await expect(ranks.getByRole("button", { name: "All Ranks" })).toBeFocused();
  const panel = (await ranks.boundingBox())!;
  const screen = page.viewportSize()!;
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(screen.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await expectAccessible(page);
  await ranks.getByRole("button", { name: "Legend" }).click();
  await expect(ranks).toBeHidden();
  await expect(rank).toHaveAccessibleName("Rank: Legend");
  await expect(rank).toBeFocused();

  // By keyboard: Enter opens on the chosen rank, Esc closes and leaves the draft alone.
  await page.keyboard.press("Enter");
  await expect(ranks.getByRole("button", { name: "Legend" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(ranks).toBeHidden();
  await expect(rank).toBeFocused();

  // A click outside closes it too.
  await rank.click();
  await expect(ranks).toBeVisible();
  await page.getByRole("heading", { name: "Draft", level: 1 }).click();
  await expect(ranks).toBeHidden();

  // Plan For: Team brings the Team Seats, Just Me takes them away again.
  await expect(plan).toHaveAccessibleName("Plan For: Just Me");
  await choosePlanFor(page, "Team");
  await expect(page.getByRole("list", { name: "Team Seats" })).toBeVisible();
  await choosePlanFor(page, "Just Me");
  await expect(page.getByRole("list", { name: "Team Seats" })).toHaveCount(0);
});
