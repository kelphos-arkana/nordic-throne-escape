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

export function playerScores(series: SeriesState): Record<PlayerId, number> {
  return {
    "player-one": series.results.filter(result => result.player === "player-one").length,
    "player-two": series.results.filter(result => result.player === "player-two").length,
  };
}

/** Count a completed round once, using player identity rather than the current color. */
export function recordRound(series: SeriesState, side: Side): SeriesState {
  if (series.status !== "playing" || series.results.some(result => result.round === series.round)) return series;
  const player = side === sideForRound(series) ? "player-one" : "player-two";
  const results: RoundResult[] = [...series.results, { round: series.round, side, player }];
  const winner = results.filter(result => result.player === player).length >= 2 ? player : null;
  return {
    ...series,
    results,
    victories: { ...series.victories, [side]: series.victories[side] + 1 },
    status: winner ? "finished" : "round-over",
    winner,
  };
}

export function isSeriesState(value: unknown): value is SeriesState {
  if (typeof value !== "object" || value === null) return false;
  const s = value as Record<string, unknown>;
  const round = s["round"];
  const initial = s["initialPlayerOneSide"];
  const results = s["results"];
  if (typeof round !== "number" || !Number.isInteger(round) || round < 1 || round > 3) return false;
  if (initial !== "attacker" && initial !== "defender") return false;
  if (!Array.isArray(results) || (results.length !== round && results.length !== round - 1)) return false;
  let expected = createSeries(initial);
  for (const [index, result] of results.entries()) {
    if (typeof result !== "object" || result === null || result.round !== index + 1) return false;
    if (result.side !== "attacker" && result.side !== "defender") return false;
    if (expected.status === "finished") return false;
    expected = recordRound({ ...expected, round: index + 1, status: "playing" }, result.side);
    if (expected.results.at(-1)?.player !== result.player) return false;
  }
  const playing = results.length === round - 1;
  if (playing && expected.winner) return false;
  const status = playing ? "playing" : expected.status;
  const victories = s["victories"];
  if (typeof victories !== "object" || victories === null) return false;
  const v = victories as Record<string, unknown>;
  return s["status"] === status && s["winner"] === expected.winner
    && v["attacker"] === expected.victories.attacker && v["defender"] === expected.victories.defender;
}