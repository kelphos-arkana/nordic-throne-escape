import type { Side } from "@/game/types";

export type MatchFormat = "single" | "best-of-three";
export type PlayerId = "player-one" | "player-two";

export interface RoundResult {
  round: number;
  side: Side;
  player: PlayerId;
}

export interface SeriesState {
  round: number;
  initialPlayerOneSide: Side;
  victories: { attacker: number; defender: number };
  results: RoundResult[];
  status: "playing" | "round-over" | "finished";
  winner: PlayerId | null;
}

export function createSeries(initialPlayerOneSide: Side): SeriesState {
  return {
    round: 1,
    initialPlayerOneSide,
    victories: { attacker: 0, defender: 0 },
    results: [],
    status: "playing",
    winner: null,
  };
}

export function sideForRound(series: Pick<SeriesState, "initialPlayerOneSide" | "round">): Side {
  return series.round % 2 === 1
    ? series.initialPlayerOneSide
    : series.initialPlayerOneSide === "attacker" ? "defender" : "attacker";
}