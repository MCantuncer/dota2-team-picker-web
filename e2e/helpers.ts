import AxeBuilder from "@axe-core/playwright";
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";
import { SNAPSHOT_URL } from "../src/lib/engine/snapshot";
import type { Database, Json } from "../src/lib/supabase/database.types";

/**
 * The backend commit the tests run against: the newest one whose database types match the site's copy. CI sets
 * BACKEND_REF once for the job; a local run works it out (see scripts/check-backend-sync.mjs).
 */
const BACKEND_REF =
  process.env.BACKEND_REF ??
  execFileSync("node", ["scripts/check-backend-sync.mjs", "--schema-commit"], { encoding: "utf8" }).trim();
if (!/^[0-9a-f]{40}$/.test(BACKEND_REF)) throw new Error("BACKEND_REF must be a full commit SHA");
/** The backend's committed hero data at that commit. Older than the bucket's, but fixed, so tests repeat. */
const HERO_DATA_FIXTURE = `https://raw.githubusercontent.com/MCantuncer/dota2-team-picker/${BACKEND_REF}/services/engine/data/snapshot.json`;

let heroDataCache: Promise<Record<string, unknown>> | undefined;

/** The hero data the tests serve in place of the Storage bucket, downloaded once per worker. */
export function heroData(): Promise<Record<string, unknown>> {
  heroDataCache ??= fetch(HERO_DATA_FIXTURE).then((res) => {
    if (!res.ok) throw new Error(`Hero data fixture download failed (${res.status})`);
    return res.json() as Promise<Record<string, unknown>>;
  });
  return heroDataCache;
}

/**
 * Playwright's `test`, with the hero data bucket answered from the fixture: the local Supabase stack runs
 * without Storage, so the site's real hero data URL has nothing behind it in tests.
 */
/** Serves the hero data fixture to a page or a second player's browser context. */
export async function routeHeroData(target: Page | BrowserContext) {
  await target.route(SNAPSHOT_URL, async (route) => route.fulfill({ json: await heroData() }));
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    await routeHeroData(page);
    // No edge functions locally: My Heroes' first-visit fill gets "not now", so the saved state stands.
    await page.route("**/functions/v1/fill-heroes", (route) => route.fulfill({ json: { claimed: false } }));
    await provide(page);
  },
});

/**
 * On a phone a picked hero is a portrait in its team's row, and its line (name, position, Remove) opens on a tap.
 * Opens it; does nothing on a wide screen, where the line is always shown.
 */
export async function openSlot(page: Page, hero: string) {
  const portrait = page.getByRole("region", { name: "Picks and Bans" }).getByRole("button", { name: new RegExp(`^${hero}(,|$)`), expanded: false });
  if (await portrait.isVisible()) await portrait.click();
}

/** Fails on accessibility problems axe rates serious or critical (WCAG 2.2 AA rules). */
export async function expectAccessible(page: Page) {
  // Typing scrolls the page by a different amount each run, which can leave a button half under the
  // sticky header; axe then reports it as too small. Check the page from the top so results are stable.
  await page.evaluate(() => window.scrollTo(0, 0));
  // With reduced motion every animation stops at its end state, so contrast is never measured mid-fade. The
  // motion itself is checked by eye in screenshots; tests after this go on with motion allowed.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  await page.emulateMedia({ reducedMotion: null });
  const bigEnough = await fullSizeTargets(page, results.violations.find((v) => v.id === "target-size")?.nodes.map((n) => n.target.join(" ")) ?? []);
  const blocking = results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => (v.id === "target-size" ? { ...v, nodes: v.nodes.filter((n) => !bigEnough.includes(n.target.join(" "))) } : v))
    .filter((v) => v.nodes.length > 0);
  // Each problem names the elements it is about, so a failure in CI can be read without opening the report.
  expect(blocking.map((v) => `${v.id}: ${v.help} (${v.nodes.length}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
}

/**
 * The targets axe calls too small that are in fact 24 by 24 CSS pixels or more. axe measures the part of a target it
 * can see, so a full-size button counts as small while something is drawn over part of it: a sticky bar it has
 * scrolled under, the phone's bottom bar, the Page Tour's tip. That changes with the scroll position of each run,
 * and the player can always scroll the button clear, so it is not a finding. A target whose own box is under 24
 * pixels still fails.
 */
async function fullSizeTargets(page: Page, selectors: string[]): Promise<string[]> {
  if (!selectors.length) return [];
  return page.evaluate((list) => {
    const MIN = 24;
    return list.filter((selector) => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      return box !== undefined && box.width >= MIN && box.height >= MIN;
    });
  }, selectors);
}

/** A fresh email per test, so tests can run in parallel and again without cleanup. */
export function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/** A made-up SteamID64 no other test uses, since profiles.steam_id is unique and tests run in parallel. */
function uniqueSteamId() {
  return `7656119${String(randomInt(1e10)).padStart(10, "0")}`;
}

/** Admin access to the local test database, for setup the site has no UI for (like account types). */
function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.E2E_SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and E2E_SUPABASE_SECRET_KEY must point at the local stack");
  if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) throw new Error("E2E tests only run against a local Supabase");
  return createClient<Database>(url, key, { auth: { persistSession: false } });
}

/** Links a made-up Steam account with this Steam name to the user, as Steam sign-in does. Returns the SteamID64. */
export async function linkSteam(email: string, steamName: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const steamId = uniqueSteamId();
  const { error: steamError } = await db
    .from("profiles")
    .update({ steam_id: steamId, steam_name: steamName, display_name: steamName })
    .eq("id", id);
  if (steamError) throw steamError;
  return steamId;
}

/** The suggestion lists saved for a user in party drafts. */
export async function savedSuggestions(email: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  const { data, error: readError } = await db.from("draft_suggestions").select("position, heroes, list_rule, outside").eq("user_id", id!);
  if (readError) throw readError;
  return data;
}

/**
 * Links a made-up Steam account to the user and opens a hero pool card for Monkey King at carry,
 * as the trends job would. Returns the card id.
 */
export async function seedPoolCard(email: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const steamId = uniqueSteamId();
  const { error: steamError } = await db.from("profiles").update({ steam_id: steamId }).eq("id", id);
  if (steamError) throw steamError;
  const { data, error: cardError } = await db
    .from("pool_suggestions")
    .insert({
      user_id: id,
      hero_id: 114,
      position: 1,
      question: "Add Monkey King to your carry heroes?",
      reason: "You won 86% of your last 7 Monkey King games as carry (pos 1).",
      evidence: { games: 7, wins: 6 },
    })
    .select("id")
    .single();
  if (cardError) throw cardError;
  return data.id;
}

/**
 * Links a made-up Steam account to the user and saves game feedback for them, as the
 * refresh-trends job would: one strength and one problem over 6 games.
 */
export async function seedFeedback(email: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const steamId = uniqueSteamId();
  const { error: steamError } = await db.from("profiles").update({ steam_id: steamId }).eq("id", id);
  if (steamError) throw steamError;
  const day = 24 * 60 * 60 * 1000;
  const { error: saveError } = await db.from("player_feedback").insert({
    user_id: id,
    version: 1,
    games: 6,
    parsed_games: 5,
    first_game_at: new Date(Date.now() - 9 * day).toISOString(),
    last_game_at: new Date(Date.now() - day).toISOString(),
    improved: [{ kind: "laning", headline: "You fall behind in lane" }],
    findings: [
      {
        kind: "farm",
        tone: "strength",
        score: 1.4,
        headline: "Strong farm",
        happened: ["Monkey King: 84th percentile for farm (GPM and last hits)"],
        pattern:
          "Across 5 games on Monkey King, you had higher farm (GPM and last hits) than 81% of games on these heroes on OpenDota (all ranks).",
        cost: null,
        change: null,
        matchIds: [1, 2, 3, 4, 5],
      },
      {
        kind: "early_deaths",
        tone: "problem",
        score: 1.2,
        headline: "Early deaths are costing your lanes",
        happened: ["Monkey King: died at 6:20 to Ember Spirit (210 gold lost, 18s dead)"],
        pattern: "You died 6 times before 10 minutes in 4 of your last 5 games.",
        cost: "1260 gold lost and 108 seconds dead before 10 minutes.",
        change:
          "Most early deaths came from Ember Spirit. Before minute 10, keep a Town Portal Scroll, stand behind your creep wave and step back when the enemy mid goes missing after a rune.",
        matchIds: [1, 2, 3, 4],
      },
    ],
  });
  if (saveError) throw saveError;
  const finding = (tone: string, headline: string, change: string | null) => ({
    kind: tone === "strength" ? "farm" : "early_deaths",
    tone,
    score: 1,
    headline,
    happened: [tone === "strength" ? "84th percentile for farm" : "Died at 6:20 to Ember Spirit (210 gold lost, 18s dead)"],
    pattern: null,
    cost: null,
    change,
    matchIds: [],
  });
  const game = (matchId: number, daysAgo: number, isWin: boolean, findings: ReturnType<typeof finding>[]) => ({
    user_id: id,
    match_id: matchId,
    hero_id: 114,
    position: 1,
    is_win: isWin,
    started_at: new Date(Date.now() - daysAgo * day).toISOString(),
    duration_s: 2045,
    status: "parsed",
    summary: {
      card: { kills: 9, deaths: 2, assists: 7, goldPerMin: 712, xpPerMin: 640, lastHits: 310, denies: 12 },
      lastHitsAt10: 52,
      deniesAt10: 6,
      laneNetWorthDiffAt10: -640,
      deaths: [
        { time: 380, goldLost: 210, timeDead: 18, killerHeroId: 106, isKillerFromMid: true, buildingsLost: [] },
        {
          time: 545,
          goldLost: 260,
          timeDead: 21,
          killerHeroId: 106,
          isKillerFromMid: true,
          buildingsLost: ["npc_dota_goodguys_tower1_bot"],
        },
      ],
    },
    summary_version: 1,
    findings,
  });
  const { error: gamesError } = await db
    .from("player_game_facts")
    .insert([
      game(8100000001 + Math.floor(Math.random() * 1e6), 1, true, [finding("strength", "Strong farm", null)]),
      game(8200000001 + Math.floor(Math.random() * 1e6), 2, false, [
        finding(
          "problem",
          "2 deaths before 10 minutes",
          "Keep a Town Portal Scroll and step back when Ember Spirit goes missing.",
        ),
      ]),
    ]);
  if (gamesError) throw gamesError;
}

/** Gives a Steam user a six month hero record and a rank, as the profile sync saves them. */
export async function seedHeroStats(email: string) {
  const db = admin();
  const DAY = 24 * 60 * 60;
  const now = Math.floor(Date.now() / 1000);
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const { error: saveError } = await db
    .from("profiles")
    .update({
      rank_tier: 61,
      synced_at: new Date().toISOString(),
      hero_stats: {
        "14": { games: 67, wins: 38 },
        "74": { games: 50, wins: 16 },
        "76": { games: 46, wins: 29 },
        "114": { games: 30, wins: 14 },
      },
      // The last week: three Pudge wins and a Storm Spirit loss, then an older game outside it.
      hero_games: [
        [14, 1, now - 1 * DAY],
        [14, 1, now - 2 * DAY],
        [14, 1, now - 3 * DAY],
        [17, 0, now - 4 * DAY],
        [74, 0, now - 20 * DAY],
      ],
    })
    .eq("id", id);
  if (saveError) throw saveError;
}

/** Makes two signed-up users friends, so one can invite the other to a party. */
export async function befriend(emailA: string, emailB: string) {
  const db = admin();
  const ids = await Promise.all(
    [emailA, emailB].map(async (address) => {
      const { data, error } = await db.rpc("user_id_by_email", { address });
      if (error) throw error;
      if (!data) throw new Error(`No user ${address}`);
      return data;
    }),
  );
  const { error } = await db.from("friendships").insert({ requester_id: ids[0]!, addressee_id: ids[1]!, status: "accepted" });
  if (error) throw error;
}

/**
 * Makes a new user with this name a friend of the signed-up user (or a pending request from them),
 * as if they had accepted, optionally with sharing turned off. Returns their id.
 */
export async function seedFriend(
  email: string,
  name: string,
  { position, shares = true, status = "accepted" }: { position?: number; shares?: boolean; status?: "accepted" | "pending" } = {},
) {
  const db = admin();
  const { data: me, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!me) throw new Error(`No user ${email}`);
  const { data: created, error: userError } = await db.auth.admin.createUser({
    email: uniqueEmail("friend"),
    email_confirm: true,
  });
  if (userError) throw userError;
  const id = created.user.id;
  const steps = [
    db.from("profiles").update({ display_name: name, share_heroes_with_friends: shares }).eq("id", id),
    db.from("friendships").insert({ requester_id: id, addressee_id: me, status }),
    ...(position ? [db.from("favorite_positions").insert({ user_id: id, position })] : []),
  ];
  for (const step of steps) {
    const { error: stepError } = await step;
    if (stepError) throw stepError;
  }
  return id;
}

/** Saves one game the signed-up user played on the same team as a friend, as the refresh-trends job would. */
export async function seedGameTogether(email: string, friendId: string, { won, myHero, friendHero }: { won: boolean; myHero: number; friendHero: number }) {
  const db = admin();
  const { data: me, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!me) throw new Error(`No user ${email}`);
  const matchId = 9_000_000_000 + Math.floor(Math.random() * 1_000_000_000);
  const game = { match_id: matchId, is_win: won, started_at: new Date(Date.now() - 3_600_000).toISOString(), game_mode: 22, lobby_type: 7 };
  const { error: insertError } = await db.from("player_games").insert([
    { ...game, user_id: me, hero_id: myHero },
    { ...game, user_id: friendId, hero_id: friendHero },
  ]);
  if (insertError) throw insertError;
}

/**
 * Makes a new player and signs them in the way Steam sign-in does: the backend's steam-login function makes the
 * account, then sends the browser to /auth/confirm with a one-time token the site swaps for a session. CI runs
 * Supabase without edge functions, so the test makes the account and the token itself. `email` is only the
 * test's handle for the player; nothing is sent to it.
 */
export async function newPlayer(page: Page, email: string, name: string) {
  const { error } = await admin().auth.admin.createUser({ email, email_confirm: true, user_metadata: { display_name: name } });
  if (error) throw error;
  await signInAs(page, email);
}

/** Signs an existing player in through /auth/confirm with a one-time token, as Steam sign-in does, and opens `next`. */
export async function signInAs(page: Page, email: string, next = "/profile") {
  const { data, error } = await admin().auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  const params = new URLSearchParams({ token_hash: data.properties.hashed_token, type: "email", next });
  await page.goto(`/auth/confirm?${params}`);
  // Match the path, not the whole URL, so a query string on `next` still counts.
  await expect(page).toHaveURL((url) => url.pathname === next);
}

/** Seeds an ended party draft that the user played, with a match report holding `facts`. Returns the draft id. */
export async function seedReport(email: string, report: { status: string; facts: object | null }) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const { data: party, error: partyError } = await db
    .from("parties")
    .insert({ leader_id: id, closed_at: new Date().toISOString() })
    .select("id")
    .single();
  if (partyError) throw partyError;
  const matchId = 9072422905;
  const { data: draft, error: draftError } = await db
    .from("party_drafts")
    .insert({ party_id: party.id, started_by: id, ended_at: new Date().toISOString(), match_id: matchId, won: true })
    .select("id")
    .single();
  if (draftError) throw draftError;
  const { error: playerError } = await db
    .from("draft_players")
    .insert({ draft_id: draft.id, user_id: id, hero_id: 145, hero_source: "position" });
  if (playerError) throw playerError;
  const { error: reportError } = await db.from("match_reports").insert({
    draft_id: draft.id,
    match_id: matchId,
    status: report.status,
    facts: report.facts as Json,
    facts_version: report.facts ? 1 : null,
    game_mode: 22, // Ranked All Pick, so the game counts in the player's records.
  });
  if (reportError) throw reportError;
  return draft.id;
}

/** Seeds the player's own feedback row for the reported game, linked to its party draft like the backend does. */
export async function seedReportFeedback(email: string, draftId: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const { error: factError } = await db.from("player_game_facts").insert({
    user_id: id,
    match_id: 9072422905, // The match seedReport plays.
    draft_id: draftId,
    hero_id: 145,
    position: 1,
    is_win: true,
    started_at: new Date().toISOString(),
    duration_s: 2066,
    status: "waiting_parse",
  });
  if (factError) throw factError;
}

/**
 * Stands in for the browser's share prompt: a canvas showing a hero select screenshot plays the Dota
 * window for Watch Dota. The default shows nine picks and the bans; "draft-strategy-ten-picked.png" is
 * strategy time, the first moment the enemy's last pick shows. With `later`, the window shows that
 * frame once the test calls window.nextDotaFrame().
 */
export async function fakeDotaWindow(page: Page, fixture = "draft-nine-picked.png", later?: string) {
  const base64 = (name: string) => readFileSync(join(__dirname, "fixtures", name)).toString("base64");
  await page.addInitScript(
    ([first, next]) => {
      navigator.mediaDevices.getDisplayMedia = async () => {
        const load = async (data: string) => {
          const image = new Image();
          image.src = `data:image/png;base64,${data}`;
          await image.decode();
          return image;
        };
        let image = await load(first!);
        // The window moves on to the `later` frame when the test calls window.nextDotaFrame().
        if (next) (window as unknown as { nextDotaFrame: () => Promise<void> }).nextDotaFrame = async () => void (image = await load(next));
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const ctx = canvas.getContext("2d")!;
        setInterval(() => ctx.drawImage(image, 0, 0, canvas.width, canvas.height), 100);
        return canvas.captureStream(5);
      };
    },
    [base64(fixture), later ? base64(later) : null] as const,
  );
}

/**
 * A Stack owned by a signed-up user, with players who never open the site: each gets an account
 * with the given name, joins as a member and, if given, a favorite position. Returns the Stack id.
 */
export async function seedStack(
  ownerEmail: string,
  name: string,
  players: { name: string; position?: number; role?: "player" | "co_captain" }[],
) {
  const db = admin();
  const { data: owner, error } = await db.rpc("user_id_by_email", { address: ownerEmail });
  if (error) throw error;
  if (!owner) throw new Error(`No user ${ownerEmail}`);
  const { data: team, error: teamError } = await db.from("teams").insert({ owner_id: owner, name }).select("id").single();
  if (teamError) throw teamError;
  for (const p of players) {
    const { data: created, error: userError } = await db.auth.admin.createUser({
      email: uniqueEmail("stack-mate"),
      email_confirm: true,
    });
    if (userError) throw userError;
    const id = created.user.id;
    const steps = [
      db.from("profiles").update({ display_name: p.name }).eq("id", id),
      db.from("team_members").insert({ team_id: team.id, user_id: id, role: p.role ?? "player" }),
      ...(p.position ? [db.from("favorite_positions").insert({ user_id: id, position: p.position })] : []),
    ];
    for (const step of steps) {
      const { error: stepError } = await step;
      if (stepError) throw stepError;
    }
  }
  return team.id;
}

/** Moves the user's started games back in time, as if Start Game was pressed `minutes` ago. */
export async function backdateGameStart(email: string, minutes: number) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const { error: updateError } = await db
    .from("game_check_ins")
    .update({ started_at: new Date(Date.now() - minutes * 60_000).toISOString() })
    .eq("user_id", id)
    .not("started_at", "is", null);
  if (updateError) throw updateError;
}

/** The user's saved games with their check-in answers. */
export async function savedCheckIns(email: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  const { data, error: readError } = await db
    .from("game_check_ins")
    .select("played, player_won, picks_feel, tags, note, answered_at, skipped_at")
    .eq("user_id", id!);
  if (readError) throw readError;
  return data;
}

/** Makes the user an admin, as Can does by hand in the SQL Editor. */
export async function makeAdmin(email: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const { error: saveError } = await db.from("profiles").update({ user_type: "admin" }).eq("id", id);
  if (saveError) throw saveError;
}

/**
 * Saves a fill for the user as fill-heroes would: `state` on the profile and, when done, Outworld Devourer
 * at mid with the numbers his reason shows. Links a made-up Steam account first, since only those are filled.
 */
export async function seedFill(email: string, state: "done" | "failed") {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const { error: profileError } = await db
    .from("profiles")
    .update({
      steam_id: uniqueSteamId(),
      hero_fill_state: state,
      hero_fill_at: new Date().toISOString(),
      hero_fill_games: state === "done" ? 835 : null,
    })
    .eq("id", id);
  if (profileError) throw profileError;
  if (state !== "done") return;
  const { error: positionError } = await db.from("favorite_positions").insert({ user_id: id, position: 2 });
  if (positionError) throw positionError;
  const { error: heroError } = await db.from("favorite_heroes").insert({ user_id: id, position: 2, hero_id: 76 });
  if (heroError) throw heroError;
  const { error: pickError } = await db.from("hero_fill_picks").insert({
    user_id: id,
    position: 2,
    hero_id: 76,
    kind: "regular",
    games: 58,
    wins: 22,
    strong_games: 10,
    judged_games: 40,
    last_played: new Date().toISOString(),
    games_needed: 32,
  });
  if (pickError) throw pickError;
}

/** Saves Mid heroes for the user, starring `top` in that slot order, as My Heroes and set_top_hero would. */
export async function seedMidHeroes(email: string, heroes: number[], top: number[] = []) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  if (!id) throw new Error(`No user ${email}`);
  const { error: positionError } = await db.from("favorite_positions").insert({ user_id: id, position: 2 });
  if (positionError) throw positionError;
  const { error: heroError } = await db.from("favorite_heroes").insert(
    heroes.map((hero_id, i) => ({
      user_id: id,
      position: 2,
      hero_id,
      top_slot: top.includes(hero_id) ? top.indexOf(hero_id) + 1 : null,
      created_at: new Date(Date.now() - (heroes.length - i) * 1000).toISOString(),
    })),
  );
  if (heroError) throw heroError;
}

/** The user's Mid Top 5 as saved, hero ids in slot order. */
export async function savedMidTop(email: string) {
  const db = admin();
  const { data: id, error } = await db.rpc("user_id_by_email", { address: email });
  if (error) throw error;
  const { data, error: readError } = await db
    .from("favorite_heroes")
    .select("hero_id, top_slot")
    .eq("user_id", id!)
    .eq("position", 2)
    .not("top_slot", "is", null)
    .order("top_slot");
  if (readError) throw readError;
  return data.map((r) => r.hero_id);
}

/** Opens Draft's Plan For menu and chooses Just Me or Team. */
export async function choosePlanFor(page: Page, plan: "Just Me" | "Team") {
  await page.getByRole("button", { name: /^Plan For: / }).click();
  await page.getByRole("group", { name: "Plan For" }).getByRole("button", { name: plan, exact: true }).click();
  await expect(page.getByRole("button", { name: `Plan For: ${plan}` })).toBeFocused();
}

/** Starts a party from Draft's Team Seats (Plan For Team, then Start Party) and waits for its seats. */
export async function startPartyOnDraft(page: Page) {
  await page.goto("/draft");
  await choosePlanFor(page, "Team");
  await page.getByRole("region", { name: "Plan For" }).getByRole("button", { name: "Start Party" }).click();
  await expect(page.getByRole("list", { name: "Seats", exact: true })).toBeVisible();
}

/** Invites a friend or Stack mate into an open seat of the party on Draft, through Add Player. */
export async function inviteOnDraft(page: Page, name: string, position: number) {
  await page.getByRole("region", { name: "Team Seats" }).getByRole("button", { name: `Add Player to Pos ${position}` }).click();
  await page.getByRole("option", { name: new RegExp(name) }).click();
  await expect(page.getByRole("list", { name: "Seats", exact: true }).getByRole("listitem").filter({ hasText: name })).toBeVisible();
}
