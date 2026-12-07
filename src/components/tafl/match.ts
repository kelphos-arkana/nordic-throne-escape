import type { Difficulty, GameOptions } from "@/game/ai";
import { newGame } from "@/game/engine";
import type { GameState, Side } from "@/game/types";
import { SKINS, type SkinId } from "./skin";
import { createSeries, type MatchFormat, type SeriesState } from "./series";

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

/** Creates every per-match random choice once. Later renders and moves only reuse this object. */
export function createMatch(setup: MatchSetup, random: () => number = Math.random): SavedMatch {
  const playerOne = random() < 0.5 ? "attacker" : "defender";
  const skinIndex = Math.max(0, Math.min(SKINS.length - 1, Math.floor(random() * SKINS.length)));
  const selectedSkin = SKINS[skinIndex] ?? SKINS[0];
  if (!selectedSkin) throw new Error("No registered TAFL skins are available.");
  return {
    options: { mode: setup.mode, difficulty: setup.difficulty, humanSide: playerOne },
    localSides: { playerOne, playerTwo: oppositeSide(playerOne) },
    skin: selectedSkin.id,
    state: newGame(),
    format: setup.format ?? "single",
    ...(setup.format === "best-of-three" ? { series: createSeries(playerOne) } : {}),
  };
}
