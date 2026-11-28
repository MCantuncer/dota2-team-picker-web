import { expect } from "@playwright/test";
import { expectAccessible, newPlayer, seedMidHeroes, test, uniqueEmail } from "./helpers";

// Invoker 74, Puck 13, Storm Spirit 17.
test("a player adds and removes heroes in the Hero Grid Sheet", async ({ page }) => {
  const email = uniqueEmail("grid");
  await newPlayer(page, email, "Grid Sheet");
  await seedMidHeroes(email, [74]);
  await page.goto("/my-heroes");
  await page.getByRole("navigation", { name: "Positions" }).getByRole("button", { name: /Mid/ }).click();
  const mid = page.getByRole("region", { name: "Mid heroes" });
  await expect(mid.getByRole("button", { name: /^1\s*Invoker/ })).toBeVisible();

  // The grid is not on the page until Add Heroes opens it.
  await expect(page.getByRole("searchbox", { name: "Search heroes" })).toHaveCount(0);
  await mid.getByRole("button", { name: "Add Heroes" }).click();
  const sheet = page.getByRole("dialog", { name: "Add Mid Heroes" });
  await expect(sheet).toContainText("1 in your pool");
  await expectAccessible(page);

  // A phone shows one attribute at a time, so the heroes are found by search here, which looks in all four.
  const search = sheet.getByRole("searchbox", { name: "Search heroes" });
  await search.fill("invoker");
  await expect(sheet.getByRole("button", { name: "Invoker", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Enter adds the best match, a click adds or removes any portrait.
  await search.fill("puck");
  await search.press("Enter");
  await expect(sheet).toContainText("2 in your pool");
  await expect(search).toHaveValue("");
  await search.fill("storm");
  await sheet.getByRole("button", { name: "Storm Spirit", exact: true }).click();
  await expect(sheet).toContainText("3 in your pool");
  await search.fill("invoker");
  await sheet.getByRole("button", { name: "Invoker", exact: true }).click();
  await expect(sheet).toContainText("2 in your pool");
  await expectAccessible(page);

  // Done closes it and the list shows the change, also after a reload.
  await sheet.getByRole("button", { name: "Done" }).click();
  await expect(sheet).toHaveCount(0);
  await expect(mid.getByRole("button", { name: /^1\s*Puck/ })).toBeVisible();
  await expect(mid.getByRole("button", { name: /^2\s*Storm Spirit/ })).toBeVisible();
  await expect(mid.getByRole("button", { name: /^\d\s*Invoker/ })).toHaveCount(0);
  await page.reload();
  await page.getByRole("navigation", { name: "Positions" }).getByRole("button", { name: /Mid/ }).click();
  await expect(mid.getByRole("button", { name: /^1\s*Puck/ })).toBeVisible();
  await expect(mid.getByRole("button", { name: /^2\s*Storm Spirit/ })).toBeVisible();
});
