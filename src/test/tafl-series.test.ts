import { beforeEach, describe, expect, it, vi } from "vitest";
import { continueSeries, createMatch, finishRound, restartRound, type SavedMatch } from "@/components/tafl/match";
import { clearMatch, loadMatch, saveMatch } from "@/components/tafl/matchStorage";
import { createSeries, isSeriesState, playerScores, sideForRound } from "@/components/tafl/series";
import { applyMove, newGame } from "@/game/engine";
import type { Board, Side } from "@/game/types";

function won(match: SavedMatch, side: Side): SavedMatch {
  const board: Board = Array.from({ length: 11 }, () => Array(11).fill(null));
  const row = board[0];
  if (!row) throw new Error("Missing board row");
  row[1] = "king";
  row[3] = "attacker";
  const state = { ...newGame(), board, turn: side };
  const next = side === "defender"
    ? applyMove(state, { r: 0, c: 1 }, { r: 0, c: 0 })
    : applyMove(state, { r: 0, c: 3 }, { r: 0, c: 2 });
  expect(next.winner).toBe(side);
  return finishRound({ ...match, state: next });
}

const setup = { mode: "two-player", difficulty: "normal", format: "best-of-three" } as const;

describe("series setup", () => {
  it("keeps Single Match as the default without a series", () => {
    const match = createMatch({ mode: "two-player", difficulty: "normal" }, () => 0);
    expect(match.format).toBe("single");
    expect(match.series).toBeUndefined();
  });

  it.each(["two-player", "computer"] as const)("creates round one with zero scores in %s mode", mode => {
    const match = createMatch({ mode, difficulty: "hard", format: "best-of-three" }, () => 0.9);
    expect(match.series).toEqual(createSeries("defender"));
    expect(match.options.difficulty).toBe("hard");
    expect(match.localSides).toEqual({ playerOne: "defender", playerTwo: "attacker" });
  });

  it.each(["attacker", "defender"] as const)("alternates from initial %s assignment without rerandomizing", side => {
    const series = createSeries(side);
    const other = side === "attacker" ? "defender" : "attacker";
    expect(sideForRound(series)).toBe(side);
    expect(sideForRound({ ...series, round: 2 })).toBe(other);
    expect(sideForRound({ ...series, round: 3 })).toBe(side);
  });
});

describe("series lifecycle", () => {
  beforeEach(() => localStorage.clear());

  it.each(["two-player", "computer"] as const)("ends after the same player wins both colors in %s mode", mode => {
    let match = won(createMatch({ ...setup, mode }, () => 0), "attacker");
    match = continueSeries(match, () => 0.99);
    expect(match.options.humanSide).toBe("defender");
    match = won(match, "defender");
    expect(match.series?.winner).toBe("player-one");
    expect(match.series?.status).toBe("finished");
    expect(match.series?.victories).toEqual({ attacker: 1, defender: 1 });
    expect(match.series && playerScores(match.series)).toEqual({ "player-one": 2, "player-two": 0 });
    expect(continueSeries(match)).toBe(match);
    expect(match.series?.round).toBe(2);
  });


  it("keeps a manually selected skin for every round of a series", () => {
    let match = createMatch({ ...setup, skinChoice: "runes" }, () => 0);
    expect(match.skin).toBe("runes");
    match = won(match, "attacker");
    match = continueSeries(match, () => 0);
    expect(match.skin).toBe("runes");
    expect(match.skinChoice).toBe("runes");
    saveMatch(match);
    expect(loadMatch()).toEqual(match);
  });

  it("counts repeated victory events only once", () => {
    const match = won(createMatch(setup, () => 0), "attacker");
    expect(finishRound(match)).toBe(match);
    expect(finishRound(finishRound(match)).series?.results).toHaveLength(1);
  });

  it("plays round three only after split player wins, even if both wins were Black", () => {
    let match = won(createMatch(setup, () => 0), "attacker");
    match = won(continueSeries(match), "attacker");
    expect(match.series?.status).toBe("round-over");
    expect(match.series?.victories.attacker).toBe(2);
    expect(match.series?.winner).toBeNull();
    match = continueSeries(match);
    expect(match.series?.round).toBe(3);
    expect(match.localSides.playerOne).toBe("attacker");
    match = won(match, "defender");
    expect(match.series?.winner).toBe("player-two");
    expect(match.series?.results).toHaveLength(3);
    expect(continueSeries(match)).toBe(match);
  });

  it.each(["easy", "normal", "hard"] as const)("preserves %s AI settings while rotating sides and resetting the complete board", difficulty => {
    const first = won(createMatch({ ...setup, mode: "computer", difficulty }, () => 0), "attacker");
    const random = vi.fn(() => 0.99);
    const second = continueSeries(first, random);
    expect(second.state).toEqual(newGame());
    expect(second.options).toEqual({ mode: "computer", difficulty, humanSide: "defender" });
    expect(second.localSides).toEqual({ playerOne: "defender", playerTwo: "attacker" });
    expect(second.series?.results).toEqual(first.series?.results);
    expect(second.series?.victories).toEqual(first.series?.victories);
    expect(second.format).toBe("best-of-three");
    expect(second.skin).toBe("runes");
    expect(first.skin).toBe("classic");
    expect(random).toHaveBeenCalledTimes(1);
    expect(continueSeries(second, random)).toBe(second);
    expect(random).toHaveBeenCalledTimes(1);
  });

  it("restart clears round data without scoring a win or changing skin, sides, or prior results", () => {
    const second = continueSeries(won(createMatch(setup, () => 0), "attacker"));
    const moved = { ...second, state: applyMove(second.state, { r: 0, c: 3 }, { r: 2, c: 3 }) };
    const restarted = restartRound(moved);
    expect(restarted.state).toEqual(newGame());
    expect(restarted.series).toBe(second.series);
    expect(restarted.localSides).toEqual(second.localSides);
    expect(restarted.skin).toBe(second.skin);
    const completed = won(second, "defender");
    expect(restartRound(completed)).toBe(completed);
  });

  it("persists results and assignments across completed and active rounds", () => {
    let match = won(createMatch(setup, () => 0), "attacker");
    saveMatch(match);
    expect(loadMatch()).toEqual(match);
    match = continueSeries(match, () => 0.99);
    saveMatch(match);
    expect(loadMatch()).toEqual(match);
    match = won(match, "defender");
    saveMatch(match);
    expect(loadMatch()).toEqual(match);
  });

  it("rejects invalid, missing, double-counted, or mismatched series saves", () => {
    const match = won(createMatch(setup, () => 0), "attacker");
    const series = match.series;
    if (!series) throw new Error("Missing series");
    expect(isSeriesState({ ...series, round: 3 })).toBe(false);
    expect(isSeriesState({ ...series, results: [...series.results, ...series.results] })).toBe(false);
    expect(isSeriesState({ ...series, winner: "player-one" })).toBe(false);
    saveMatch({ ...match, series: { ...series, victories: { attacker: 2, defender: 0 } } });
    expect(loadMatch()).toBeNull();
    saveMatch({ ...match, options: { ...match.options, humanSide: "defender" } });
    expect(loadMatch()).toBeNull();
  });

  it("replaying creates a new series and returning to the menu can clear the old series", () => {
    const completed = won(createMatch(setup, () => 0), "attacker");
    saveMatch(completed);
    clearMatch();
    expect(loadMatch()).toBeNull();
    const replay = createMatch(setup, () => 0.99);
    expect(replay.series).toEqual(createSeries("defender"));
    expect(replay.state).toEqual(newGame());
    expect(replay.skin).toBe("runes");
  });

  it("keeps legacy and current Single Match behavior unchanged", () => {
    const single = createMatch({ mode: "two-player", difficulty: "normal" }, () => 0);
    expect(finishRound(single)).toBe(single);
    expect(continueSeries(single)).toBe(single);
    expect(restartRound(single)).toBe(single);
    const { format: _format, ...legacy } = single;
    saveMatch(legacy);
    expect(loadMatch()).toEqual(legacy);
  });
});