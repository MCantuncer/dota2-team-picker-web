import { expect } from "@playwright/test";
import { SNAPSHOT_URL } from "../src/lib/engine/snapshot";
import type { Page } from "@playwright/test";
import { expectAccessible, heroData, newPlayer, openSlot, savedSuggestions, seedHeroStats, seedMidHeroes, startPartyOnDraft, test, uniqueEmail } from "./helpers";

/** The position chosen for an ally, as its checked radio. */
const chosen = (page: Page, hero: string) =>
  page.getByRole("radiogroup", { name: `${hero} position` }).getByRole("radio", { checked: true });

test("the draft screen suggests heroes as both teams fill in", async ({ page }) => {
  await page.goto("/draft");
  const ally = page.getByLabel("My team pick, e.g. cm5");
  await expect(ally).toBeVisible();

  await page.getByLabel("Bans, several at once: pa sf am").fill("pa sf am");
  await page.keyboard.press("Enter");
  await ally.fill("cm5");
  await ally.press("Enter");
  await page.getByLabel("Enemy pick").fill("pudge");
  await page.keyboard.press("Enter");

  await expect(page.getByRole("region", { name: "My team" }).getByText("Crystal Maiden")).toBeVisible();
  await expect(chosen(page, "Crystal Maiden")).toHaveAccessibleName(/^Pos 5/);
  await expect(page.getByRole("region", { name: "Enemy" }).getByText("Pudge")).toBeVisible();
  await expect(page.getByRole("button", { name: "Unban Anti-Mage" })).toBeVisible();

  const picks = page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li");
  await expect(picks).toHaveCount(8);
  await expectAccessible(page);

  // Taking a suggestion puts it on your team and ends the list.
  await page.getByRole("button", { name: "Picked" }).first().click();
  await expect(page.getByText(/Good luck!/)).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(picks).toHaveCount(8);
});

test("a number key opens a pick and Enter then marks it picked", async ({ page }) => {
  await page.goto("/draft");
  const enemy = page.getByLabel("Enemy pick");
  await enemy.fill("pudge");
  await enemy.press("Enter");
  const picks = page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li");
  await expect(picks).toHaveCount(8);
  const second = await picks.nth(1).locator("[data-hero-name]").innerText();

  // The Enemy box is empty again, so a digit is a pick's number and not part of a hero's name.
  await enemy.press("2");
  await expect(enemy).toHaveValue("");
  await expect(page.locator("#pick-detail")).toHaveAccessibleName(second);
  await enemy.press("Enter");
  await expect(page.getByRole("region", { name: "My team" }).getByText(second)).toBeVisible();
});

test("the ? button walks the page one control at a time and remembers it was opened", async ({ page }) => {
  await page.goto("/draft");
  const enemy = page.getByLabel("Enemy pick");
  await enemy.fill("pudge");
  await enemy.press("Enter");
  await expect(page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li")).toHaveCount(8);

  const help = page.getByRole("button", { name: "Page Tour" });
  await expect(help.locator(".tour-dot")).toBeVisible();
  await help.click();
  const tip = page.getByRole("dialog");
  await expect(tip).toHaveAccessibleName("Your Role");
  await expect(tip).toContainText(/^1 of \d+/);
  await expectAccessible(page);

  // The lit control still works and moves the tour on.
  await page.getByRole("group", { name: "Role" }).getByRole("button", { name: "Mid" }).click();
  await expect(tip).toHaveAccessibleName("Who to Plan For");
  // Opening the lit menu keeps the step and lights its values too; choosing one moves the tour on.
  await page.getByRole("button", { name: "Plan For: Just Me" }).click();
  const plans = page.getByRole("group", { name: "Plan For" });
  await expect(plans).toBeVisible();
  await expect(tip).toHaveAccessibleName("Who to Plan For");
  await plans.getByRole("button", { name: "Just Me" }).click();
  await expect(tip).toHaveAccessibleName("Add Enemy Heroes");
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(help).toBeFocused();

  await page.reload();
  await expect(page.getByRole("button", { name: "Page Tour" }).locator(".tour-dot")).toHaveCount(0);
});

test("starts the page with the cursor in the My team box, but not on a phone where it would open the keyboard", async ({ page, isMobile }) => {
  await page.goto("/draft");
  const ally = page.getByLabel("My team pick, e.g. cm5");
  await expect(ally).toBeVisible();
  if (isMobile) await expect(ally).not.toBeFocused();
  else await expect(ally).toBeFocused();
});

test("on Dire the Enemy team comes first, like the Radiant and Dire order in Dota", async ({ page }) => {
  await page.goto("/draft");
  await expect(page.getByLabel("My team pick, e.g. cm5")).toBeVisible();
  const teams = page.locator('section[aria-label="My Team"], section[aria-label="Enemy"]');
  await expect(teams.first()).toHaveAttribute("aria-label", "My Team");

  const side = page.getByRole("group", { name: "My Side" });
  await side.getByRole("button", { name: "Dire", exact: true }).click();
  await expect(teams.first()).toHaveAttribute("aria-label", "Enemy");
  await expect(page.getByRole("heading", { name: /^Enemy .*Radiant$/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^My Team .*Dire$/ })).toBeVisible();
  // Tab follows the screen: from the Enemy box to the My Team rail, whose header holds the side switch, then its box.
  await page.getByLabel("Enemy pick, e.g. sf2").focus();
  await page.keyboard.press("Tab");
  await expect(side.getByRole("button", { name: "Radiant", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(side.getByRole("button", { name: "Dire", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("My team pick, e.g. cm5")).toBeFocused();
  await expectAccessible(page);

  await side.getByRole("button", { name: "Radiant", exact: true }).click();
  await expect(teams.first()).toHaveAttribute("aria-label", "My Team");
});

test("the draft screen takes several heroes at once and forgives a typo", async ({ page }) => {
  await page.goto("/draft");
  const enemy = page.getByLabel("Enemy pick");
  await expect(enemy).toBeVisible();

  await enemy.fill("pa sf");
  await enemy.press("Enter");
  await page.getByLabel("My team pick, e.g. cm5").fill("cm5 lion 4");
  await page.keyboard.press("Enter");
  await enemy.fill("meduas");
  await enemy.press("Enter");

  const enemies = page.getByRole("region", { name: "Enemy" });
  for (const name of ["Phantom Assassin", "Shadow Fiend", "Medusa"]) await expect(enemies.getByText(name)).toBeVisible();
  await expect(chosen(page, "Crystal Maiden")).toHaveAccessibleName(/^Pos 5/);
  await expect(chosen(page, "Lion")).toHaveAccessibleName(/^Pos 4/);
});

test("the draft screen guesses ally positions and swaps them in one click", async ({ page }) => {
  await page.goto("/draft");
  const ally = page.getByLabel("My team pick, e.g. cm5");
  await ally.fill("cm5 lion");
  await ally.press("Enter");

  // Lion has no position typed, so it shows a guess until someone sets it.
  const lion = page.getByRole("radiogroup", { name: "Lion position" });
  await openSlot(page, "Lion");
  await expect(lion.getByRole("radio", { name: /guessed/ })).toBeVisible();
  await expect(page.getByText("Dashed Is a Guess")).toBeVisible();

  // Giving Lion Crystal Maiden's position swaps them, so two heroes never share one.
  await lion.getByRole("radio", { name: /^Pos 5/ }).click();
  await expect(chosen(page, "Lion")).toHaveAccessibleName(/^Pos 5/);
  await openSlot(page, "Crystal Maiden");
  await expect(page.getByRole("radiogroup", { name: "Crystal Maiden position" }).getByRole("radio", { name: /guessed/ })).toBeVisible();
  await expectAccessible(page);
});

test("the draft screen lets the player set enemy positions over the guess", async ({ page }) => {
  await page.goto("/draft");
  const enemy = page.getByLabel("Enemy pick, e.g. sf2");
  await enemy.fill("sf2 pa");
  await enemy.press("Enter");

  // A digit sets the position; without one the engine's guess shows dashed.
  await expect(chosen(page, "Shadow Fiend")).toHaveAccessibleName(/^Pos 2/);
  const pa = page.getByRole("radiogroup", { name: "Phantom Assassin position" });
  await openSlot(page, "Phantom Assassin");
  await expect(pa.getByRole("radio", { name: /guessed/ })).toBeVisible();
  await expect(page.getByText("Dashed Is a Guess")).toBeVisible();

  // Moving Phantom Assassin to mid swaps Shadow Fiend back to a guess, so two enemies never share one.
  await pa.getByRole("radio", { name: /^Pos 2/ }).click();
  await expect(chosen(page, "Phantom Assassin")).toHaveAccessibleName(/^Pos 2/);
  await openSlot(page, "Shadow Fiend");
  await expect(page.getByRole("radiogroup", { name: "Shadow Fiend position" }).getByRole("radio", { name: /guessed/ })).toBeVisible();
  await expectAccessible(page);
});

test("the draft screen shows the win chance once a checked model exists", async ({ page }) => {
  // The live data has no checked model yet, so add one that favours neither side.
  await page.route(SNAPSHOT_URL, async (route) => {
    const byKnown = Object.fromEntries([2, 4, 6, 8, 10].map((k) => [k, { a: 0, b: 0.05 }]));
    await route.fulfill({ json: { ...(await heroData()), winModel: { fittedAt: "2026-10-26T00:00:00Z", games: 5000, byKnown } } });
  });
  await page.goto("/draft");
  const ally = page.getByLabel("My team pick, e.g. cm5");
  await ally.fill("cm5");
  await ally.press("Enter");
  // One side picked: no checked model for one pick, so the band shows the draft edge in points. While picking it
  // is the Draft Edge view under the picks.
  const show = page.getByRole("group", { name: "Show" });
  await show.getByRole("button", { name: "Draft Edge" }).click();
  const band = page.getByRole("region", { name: "Who Has the Better Chance" });
  await expect(band).toContainText("Draft Edge Now, 1 Pick In");
  await expect(band).not.toContainText(/\d+\.\d%/);

  await page.getByLabel("Enemy pick").fill("pudge");
  await page.keyboard.press("Enter");
  await expect(band).toContainText(/\d+\.\d%/);
  // Every tile says how much its hero moves the win chance, and so does the open card.
  const picks = page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li");
  await expect(picks.getByTitle("Change in your team's win chance")).toHaveCount(8);
  await show.getByRole("button", { name: "Why This Hero" }).click();
  await expect(band).toHaveCount(0);
  await expect(page.locator("#pick-detail").getByTitle("Change in your team's win chance")).toHaveCount(1);
  await expectAccessible(page);
});

test("the draft screen shows what teams with drafts like this won once all 10 heroes are in", async ({ page }) => {
  // One band for every edge: Radiant won 55% to 58%, so Dire won 42% to 45%.
  const band = { games: 4000, won: 0.565, low: 0.55, high: 0.58 };
  await page.route(SNAPSHOT_URL, async (route) => {
    const winRange = { fittedAt: "2026-11-15T00:00:00Z", games: 4000, days: { from: "2026-10-27", to: "2026-11-14" }, cuts: [], bands: [band] };
    await route.fulfill({ json: { ...(await heroData()), winRange } });
  });
  await page.goto("/draft");
  await page.getByRole("group", { name: "My Side" }).getByRole("button", { name: "Radiant", exact: true }).click();
  const ally = page.getByLabel("My team pick, e.g. cm5");
  const enemy = page.getByLabel("Enemy pick");
  for (const hero of ["spectre", "doom", "necrophos", "naga", "shadow shaman"]) {
    await ally.fill(hero);
    await ally.press("Enter");
  }
  for (const hero of ["ursa", "clinkz", "slardar", "earth spirit"]) {
    await enemy.fill(hero);
    await enemy.press("Enter");
  }
  // Nine heroes in: the card is still the Draft Edge view under the picks.
  await page.getByRole("group", { name: "Show" }).getByRole("button", { name: "Draft Edge" }).click();
  const card = page.getByRole("region", { name: "Who Has the Better Chance" });
  await expect(card).toContainText("Once all 10 heroes are in and your side is set");

  await enemy.fill("earthshaker");
  await enemy.press("Enter");
  // The tenth hero opens Game On, and the range is its title.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Game On: Your Team Favored: Drafts Like Yours Won 55% to 58%");
  await expectAccessible(page);

  // Edit Draft brings the board back, with the whole card.
  await page.getByRole("button", { name: "Edit Draft" }).click();
  await expect(card).toContainText("Teams With Drafts Like This Won");
  await expect(card.getByTestId("edge-now")).toHaveText("55% to 58%");
  await expect(card).toContainText("from 4,000 ranked games");
  await expectAccessible(page);

  await page.getByRole("group", { name: "My Side" }).getByRole("button", { name: "Dire", exact: true }).click();
  await expect(card.getByTestId("edge-now")).toHaveText("42% to 45%");
  await page.getByRole("button", { name: "Back to the Game" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Game On: Enemy Favored: Drafts Like Yours Won 42% to 45%");
});

test("in a party the draft is kept for the whole party", async ({ page }) => {
  await newPlayer(page, uniqueEmail("party-draft"), "Earthshaker");
  await startPartyOnDraft(page);
  await expect(page.getByRole("main").getByText("Party", { exact: true })).toBeVisible();
  const ally = page.getByLabel("My team pick, e.g. cm5");
  await ally.fill("cm5");
  await ally.press("Enter");
  const team = page.getByRole("region", { name: "My team" });
  await expect(team.getByText("Entered by You")).toBeVisible();

  // The draft lives in the database, so a reload (or a teammate's screen) shows it too.
  await page.reload();
  await expect(team.getByText("Crystal Maiden")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("button", { name: "Undo" }).click();
  await expect(team.getByText("Crystal Maiden")).toHaveCount(0);
  await ally.fill("pudge");
  await ally.press("Enter");
  await expect(team.getByText("Pudge")).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "New draft" }).click();
  await expect(team.getByText("Pudge")).toHaveCount(0);
});

test("the party leader can plan the whole team", async ({ page }) => {
  await newPlayer(page, uniqueEmail("party-plan"), "Tiny");
  await startPartyOnDraft(page);
  await page.getByRole("button", { name: "Team Plan" }).click();
  const plan = page.getByRole("list", { name: "Team Plan" }).locator(":scope > li");
  await expect(plan).toHaveCount(5);
  await expectAccessible(page);

  // Marking a planned hero as picked puts it on the team in its position.
  const first = plan.first();
  const hero = await first.locator("[data-hero-name]").innerText();
  await first.getByRole("button", { name: "Picked" }).click();
  await expect(page.getByRole("region", { name: "My team" }).getByText(hero)).toBeVisible();
  await expect(plan.first().getByText("Picked", { exact: true })).toBeVisible();
  // Undo on the card takes the hero back out of the draft.
  await plan.first().getByRole("button", { name: `Undo ${hero}` }).click();
  await expect(plan.first().getByRole("button", { name: "Picked" })).toBeVisible();
});

test("a party draft saves what each player was shown and ends with the after-game card", async ({ page }) => {
  const email = uniqueEmail("after-game");
  await newPlayer(page, email, "Lina");
  await startPartyOnDraft(page);
  await expect(page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li")).toHaveCount(8);
  await expect.poll(async () => (await savedSuggestions(email)).map((r) => r.heroes.length)).toEqual([8]);
  await expect(page.getByRole("link", { name: /^Add .+ Heroes$/ })).toHaveAttribute("href", "/my-heroes");
  // No heroes of her own, so the list is from every hero and Pool Check counts it as such.
  const [saved] = await savedSuggestions(email);
  expect(saved).toMatchObject({ list_rule: "any", outside: saved!.heroes });

  const ally = page.getByLabel("My team pick, e.g. cm5");
  for (const pick of ["cm5", "lion4", "axe3", "sf2", "am1"]) {
    await ally.fill(pick);
    await ally.press("Enter");
  }
  const card = page.getByRole("region", { name: "After the game" });
  await expect(card.getByRole("button", { name: "Find result" })).toBeVisible();
  await card.getByLabel("Or paste the match ID").fill("not a match");
  await card.getByRole("button", { name: "Check" }).click();
  await expect(card.getByRole("status")).toHaveText(/A match ID is a number/);
  await expectAccessible(page);
});

test("the draft screen shows the game plan once both teams are in", async ({ page }) => {
  await page.goto("/draft");
  const ally = page.getByLabel("My team pick, e.g. cm5");
  await expect(ally).toBeVisible();
  for (const pick of ["jugg1", "puck2", "mars3", "lion4", "cm5"]) {
    await ally.fill(pick);
    await ally.press("Enter");
  }
  const enemy = page.getByLabel("Enemy pick");
  for (const pick of ["pa", "sf", "axe", "wd", "lich"]) {
    await enemy.fill(pick);
    await enemy.press("Enter");
  }

  // Ten heroes open the Game On Stage. Your Game is the next two steps of the night, each a screen of its own.
  await expect(page.getByRole("heading", { level: 1, name: /^Game On: / })).toBeVisible();
  const plan = page.getByRole("region", { name: "Your Game" });
  await expect(plan).toHaveCount(0);
  await page.getByRole("link", { name: "Next Horn: First 10 Minutes" }).click();
  await expect(plan).toBeFocused();
  await expect(plan.getByRole("tab", { name: /Carry|Mid|Offlane|Soft Support|Hard Support/ })).toHaveCount(5);
  await expect(plan.getByRole("region", { name: "First 10 Minutes" })).toBeVisible();
  await expect(plan.getByRole("tab", { name: "Item Build" })).toHaveCount(0);
  await expectAccessible(page);

  await plan.getByRole("link", { name: "Next Game: Items, Fights, Skills" }).click();
  await expect(plan.getByRole("tab", { name: "Item Build" })).toHaveAttribute("aria-selected", "true");
  await expect(plan.getByRole("region", { name: "First 10 Minutes" })).toHaveCount(0);
  // The team's story is on the Game Story tab alone; G opens it while focus is inside Your Game.
  await plan.getByRole("tab", { name: "Item Build" }).focus();
  await page.keyboard.press("g");
  await expect(plan.getByRole("tab", { name: "Game Story" })).toHaveAttribute("aria-selected", "true");
  await expect(plan.getByRole("heading", { name: "The Team" })).toBeVisible();
  await expectAccessible(page);
});

test("the Night Rail follows the draft and a step opens as a screen of its own", async ({ page }) => {
  await page.goto("/draft");
  const ally = page.getByLabel("My team pick, e.g. cm5");
  await expect(ally).toBeVisible();
  const rail = page.getByRole("navigation", { name: "Your Night" });
  const step = (name: string) => rail.getByRole("link", { name });
  await expect(step("Draft 0 of 10 In")).toHaveAttribute("aria-current", "step");
  await expect(step("Horn First 10 Minutes")).toHaveAttribute("aria-disabled", "true");

  for (const pick of ["jugg1", "puck2", "mars3", "lion4", "cm5"]) {
    await ally.fill(pick);
    await ally.press("Enter");
  }
  await expect(step("Draft 5 of 10 In")).toBeVisible();
  const enemy = page.getByLabel("Enemy pick");
  for (const pick of ["pa", "sf", "axe", "wd", "lich"]) {
    await enemy.fill(pick);
    await enemy.press("Enter");
  }
  await expect(step("Draft 10 of 10 In")).toBeVisible();

  // Horn and Game open with the game guide. A click swaps the page to that step, lights it and puts the keyboard there.
  const stage = page.getByRole("heading", { level: 1, name: /^Game On: / });
  const guide = page.getByRole("region", { name: "Your Game" });
  await expect(stage).toBeVisible();
  await expect(guide).toHaveCount(0);
  await step("Horn First 10 Minutes").click();
  await expect(step("Horn First 10 Minutes")).toHaveAttribute("aria-current", "step");
  await expect(page).toHaveURL(/#stage-horn$/);
  await expect(guide).toBeFocused();
  await expect(guide.getByRole("region", { name: "First 10 Minutes" })).toBeVisible();
  await expect(stage).toHaveCount(0);
  await step("Game Items, Fights, Skills").click();
  await expect(step("Game Items, Fights, Skills")).toHaveAttribute("aria-current", "step");
  await expect(guide.getByRole("tab", { name: "Item Build" })).toBeVisible();
  await expect(guide.getByRole("region", { name: "First 10 Minutes" })).toHaveCount(0);
  // Back goes to the step before, and Draft brings the Stage back.
  await page.goBack();
  await expect(step("Horn First 10 Minutes")).toHaveAttribute("aria-current", "step");
  await expect(guide.getByRole("region", { name: "First 10 Minutes" })).toBeVisible();
  await step("Draft 10 of 10 In").click();
  await expect(stage).toBeVisible();
  await expect(guide).toHaveCount(0);
  // Taking a hero out closes Horn and Game again.
  await page.getByRole("button", { name: "Edit Draft" }).click();
  await openSlot(page, "Lich");
  await page.getByRole("button", { name: "Remove Lich" }).click();
  await expect(step("Horn First 10 Minutes")).toHaveAttribute("aria-disabled", "true");
  // Review stays closed until the game's result is saved.
  await expect(step("Review After the Game")).toHaveAttribute("aria-disabled", "true");
});

test("a hero in the player's Top 5 gets its small boost in the draft", async ({ page }) => {
  const email = uniqueEmail("draft-top3");
  await newPlayer(page, email, "Draft Top");
  await seedMidHeroes(email, [74, 76], [76]);
  await page.goto("/draft");
  const picks = page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li");
  // The Best pick's full card is open under the strip: every reason, the tags among them as lines, number first.
  const card = page.locator("#pick-detail");
  await expect(picks.first()).toContainText("Outworld Devourer");
  await expect(card.getByRole("heading", { name: "Outworld Devourer", exact: true })).toBeVisible();
  await expect(card).toContainText("+0.5 in your Top 5 for this position");
  // Invoker's tile opens its card in the same place.
  await picks.getByRole("button", { name: /^Invoker,/ }).click();
  await expect(card.getByRole("heading", { name: "Invoker", exact: true })).toBeVisible();
  await expect(card).toContainText("+1.5 one of your heroes for this position");
  await expect(card).not.toContainText("in your Top 5");
  // Every card after the first says how far behind the first it is and why.
  await expect(card).toContainText(/\d+\.\d points behind .+: /);
});

test("a hero from outside the pool shows under the list only when it clearly beats the pool", async ({ page }) => {
  const email = uniqueEmail("draft-outsider");
  await newPlayer(page, email, "Draft Outsider");
  // Nature's Prophet is one of the weakest mids in the data, so the best mid clears the margin.
  await seedMidHeroes(email, [53]);
  await page.goto("/draft");
  const picks = page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li");
  await expect(picks).toHaveCount(1);
  await expect(picks.first()).toContainText("Nature's Prophet");

  const outside = page.getByRole("list", { name: "Hero from outside your pool" }).locator(":scope > li");
  await expect(outside).toHaveCount(1);
  await expect(outside.getByText("Outside Pool")).toBeVisible();
  // Its tile opens its card, which starts with the engine's line on it.
  await outside.getByRole("button", { name: /Show why/ }).click();
  await expect(page.getByText(/^Scores \d+\.\d above Nature's Prophet, your best, more than the \d+\.\d the data could be off by\.$/)).toBeVisible();
  await expectAccessible(page);
});

test("heroes the player has played join their own heroes in one list, marked Outside Pool", async ({ page }) => {
  const email = uniqueEmail("draft-played");
  await newPlayer(page, email, "Draft Played");
  // Only Nature's Prophet in My Heroes, but a six month record with Invoker and Outworld Devourer.
  await seedMidHeroes(email, [53]);
  await seedHeroStats(email);
  await page.goto("/draft");
  const picks = page.getByRole("list", { name: "Suggested heroes" }).locator(":scope > li");
  // Each tile by its own name, since reason lines name other heroes too.
  const tileOf = (name: string) => picks.filter({ has: page.locator("[data-hero-name]", { hasText: new RegExp(`^${name}$`) }) });
  const played = tileOf("Outworld Devourer");
  await expect(played).toHaveCount(1);
  await expect(played.getByText("Outside Pool")).toBeVisible();
  // The first is the best pick: no hero for the position scores higher than it. Its full card is open.
  await expect(picks.first()).toContainText("Outworld Devourer");
  await expect(page.locator("#pick-detail")).toContainText(/(Clear Best Pick|Best Pick Right Now)/);
  // Nature's Prophet scores below 0 before any hero is picked, so it is in Not This Game instead of on a tile.
  await expect(tileOf("Nature's Prophet")).toHaveCount(0);
  const out = page.getByRole("region", { name: "Not This Game" });
  await expect(out.getByRole("listitem").filter({ hasText: "Nature's Prophet" })).toHaveCount(1);
  await expect(out.getByText("Outside Pool")).toHaveCount(0);
  await expectAccessible(page);
});
