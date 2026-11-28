import type { Metadata } from "next";
import type { GamesWins, Position, RankBracket } from "@/lib/engine/types";
import { NightRail } from "@/components/night-rail";
import { getHeroes } from "@/lib/heroes";
import { toParty } from "@/lib/party";
import { toSeatedPlayers } from "@/lib/party-seats";
import { signedInUser } from "@/lib/supabase/claims";
import { createClient } from "@/lib/supabase/server";
import { topByPosition } from "@/lib/top-heroes";
import { DraftBoard, type PartyInfo, type Player } from "./draft-board";
import type { PlannableStack } from "./use-team-lineup";

export const metadata: Metadata = { title: "Draft · Dota 2 Team Picker" };

/**
 * The draft screen: enter both teams as they pick, get 8 heroes for your position. In a party the
 * draft is shared with the whole party.
 */
export default async function DraftPage() {
  const supabase = await createClient();
  // The page is the first thing a player opens, so the sign-in check stays on this server (claims.ts).
  const user = await signedInUser(supabase);

  // Portraits are decoration: if OpenDota is down the screen falls back to hero names.
  const heroesPromise = getHeroes().catch(() => []);
  let player: Player = { heroes: {}, top: {}, positions: [], rank: null, personal: {} };
  let party: PartyInfo | null = null;
  // Stacks for Plan For (out of a party) or Invite from Stack (in one).
  let stacks: PlannableStack[] = [];
  if (user) {
    const [
      { data: positions, error: posError },
      { data: favorites, error: favError },
      { data: profile, error: profileError },
      { data: partyRows, error: partyError },
      { data: seatRows, error: seatError },
      owned,
      joined,
    ] = await Promise.all([
      supabase.from("favorite_positions").select("position").eq("user_id", user.id),
      supabase.from("favorite_heroes").select("position, hero_id, top_slot").eq("user_id", user.id).order("created_at"),
      supabase.from("profiles").select("rank_tier, hero_stats, steam_name").eq("id", user.id).single(),
      supabase.rpc("party_view"),
      supabase.rpc("party_seats_view"),
      // Stacks in the same round trip as the rest: which ones count depends on the party, so the role is read too.
      supabase.from("teams").select("id, name").eq("owner_id", user.id).order("created_at"),
      supabase.from("team_members").select("role, teams(id, name)").eq("user_id", user.id),
    ]);
    const error = posError ?? favError ?? profileError;
    if (error) throw new Error(`Could not load your heroes: ${error.message}`);
    if (partyError ?? seatError) throw new Error(`Could not load your party: ${(partyError ?? seatError)!.message}`);

    const found = toParty(partyRows);
    if (found) {
      const me = found.members.find((m) => m.id === user.id);
      party = {
        id: found.id,
        userId: user.id,
        names: Object.fromEntries(found.members.map((m) => [m.id, m.name])),
        myPosition: me?.position ? (me.position as Position) : null,
        members: found.members.map((m) => ({ id: m.id, position: (m.position as Position | null) ?? null })),
        party: found,
        seated: toSeatedPlayers(seatRows),
      };
    }

    // Out of a party: Stacks the player runs (owner or Manager), to plan for. In a party: every Stack
    // they are in, for Invite from Stack, as the Party page had; the database checks each invite.
    // Stacks are an extra: without them the draft and the party still work.
    if (owned.error ?? joined.error) console.error("Draft Stacks:", (owned.error ?? joined.error)!.message);
    else
      stacks = [
        ...(owned.data ?? []),
        // One team per membership row (teams.id is the key), typed loosely by the client.
        ...(joined.data ?? [])
          .filter((m) => party || m.role === "co_captain")
          .map((m) => m.teams as unknown as PlannableStack | null)
          .filter((t): t is PlannableStack => t !== null),
      ];

    const heroes: Record<number, number[]> = {};
    for (const f of favorites ?? []) (heroes[f.position] ??= []).push(f.hero_id);
    player = {
      heroes,
      top: topByPosition(favorites ?? []),
      positions: (positions ?? []).map((p) => p.position as Position).sort(),
      // rank_tier is medal and star (e.g. 54 = Legend 4); the engine uses the medal.
      rank: profile?.rank_tier ? (Math.floor(profile.rank_tier / 10) as RankBracket) : null,
      personal: (profile?.hero_stats ?? {}) as unknown as Record<number, GamesWins>,
      steamName: profile?.steam_name ?? null,
    };
  }
  const heroList = await heroesPromise;
  const portraits = Object.fromEntries(heroList.map((h) => [h.id, h.image]));

  return (
    <>
      <NightRail />
      <main className="page flex flex-1 flex-col gap-5 py-8">
        <DraftBoard key={party?.id ?? "solo"} player={player} portraits={portraits} signedIn={Boolean(user)} party={party} userId={user?.id ?? null} stacks={stacks} />
      </main>
    </>
  );
}
