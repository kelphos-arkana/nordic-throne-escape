import type { Difficulty, GameOptions } from "@/game/ai";
import { newGame } from "@/game/engine";
import type { GameState, Side } from "@/game/types";
import { SKINS, type SkinId } from "./skin";
import { createSeries, recordRound, sideForRound, type MatchFormat, type SeriesState } from "./series";

export interface MatchSetup {
  mode: GameOptions["mode"];
  difficulty: Difficulty;
  format?: MatchFormat;
}

export interface SavedMatch {
  options: GameOptions;
  localSides: { playerOne: Side; playerTwo: Side };
  skin: SkinId;
  state: GameState;
  format?: MatchFormat;
  series?: SeriesState;
}

export const oppositeSide = (side: Side): Side => side === "attacker" ? "defender" : "attacker";

export function randomSkin(random: () => number = Math.random): SkinId {
  const index = Math.max(0, Math.min(SKINS.length - 1, Math.floor(random() * SKINS.length)));
  const selected = SKINS[index] ?? SKINS[0];
  if (!selected) throw new Error("No registered TAFL skins are available.");
  return selected.id;
}

/** Creates every per-match random choice once. Later renders and moves only reuse this object. */
export function createMatch(setup: MatchSetup, random: () => number = Math.random): SavedMatch {
  const playerOne = random() < 0.5 ? "attacker" : "defender";
  const skin = randomSkin(random);
  return {
    options: { mode: setup.mode, difficulty: setup.difficulty, humanSide: playerOne },
    localSides: { playerOne, playerTwo: oppositeSide(playerOne) },
    skin,
    state: newGame(),
    format: setup.format ?? "single",
    ...(setup.format === "best-of-three" ? { series: createSeries(playerOne) } : {}),
  };
}

export function finishRound(match: SavedMatch): SavedMatch {
  if (!match.series || !match.state.winner) return match;
  const series = recordRound(match.series, match.state.winner);
  return series === match.series ? match : { ...match, series };
}

export function continueSeries(match: SavedMatch, random: () => number = Math.random): SavedMatch {
  const series = match.series;
  if (!series || series.status !== "round-over" || series.winner || series.round >= 3 || !match.state.winner) return match;
  const nextSeries: SeriesState = { ...series, round: series.round + 1, status: "playing" };
  const playerOne = sideForRound(nextSeries);
  return {
    ...match,
    series: nextSeries,
    options: { ...match.options, humanSide: playerOne },
    localSides: { playerOne, playerTwo: oppositeSide(playerOne) },
    skin: randomSkin(random),
    state: newGame(),
  };
}

export function restartRound(match: SavedMatch): SavedMatch {
  if (!match.series || match.series.status !== "playing") return match;
  return { ...match, state: newGame() };
}
