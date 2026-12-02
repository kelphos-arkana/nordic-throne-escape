import { describe, expect, it } from "vitest";
import { allLegalMoves, chooseComputerMove, isComputerTurn, SEARCH_LIMITS, type Difficulty } from "@/game/ai";
import { emptyBoard, isCorner, isThrone } from "@/game/board";
import { applyMove, newGame } from "@/game/engine";
import { isLegalMove } from "@/game/moves";
import type { Board, GameState, PieceKind, Side } from "@/game/types";

function fixture(turn: Side, pieces: [number, number, PieceKind][]): GameState {
  const board: Board = emptyBoard();
  for (const [r, c, piece] of pieces) {
    const row = board[r];
    if (row) row[c] = piece;
  }
  return { ...newGame(), board, turn };
}
function search(state: GameState, difficulty: Difficulty = "normal") {
  return chooseComputerMove(state, difficulty, { timeMs: 5000, nodeLimit: 200000, maxDepth: difficulty === "easy" ? 1 : 2, random: () => 0 });
}
function play(state: GameState, difficulty: Difficulty = "normal") {
  const result = search(state, difficulty);
  expect(result.move).not.toBeNull();
  if (!result.move) throw new Error("Expected legal AI move");
  expect(isLegalMove(state.board, result.move.from, result.move.to)).toBe(true);
  return applyMove(state, result.move.from, result.move.to);
}
function hasImmediateWin(state: GameState): boolean {
  return allLegalMoves(state).some(move => applyMove(state, move.from, move.to).winner === state.turn);
}

describe("local Tafl computer", () => {
  it.each(["easy", "normal", "hard"] as const)("%s plays legal moves for black and white without mutating input", difficulty => {
    const initial = newGame();
    const snapshot = JSON.stringify(initial);
    const first = play(initial, difficulty);
    expect(first.turn).toBe("defender");
    const second = play(first, difficulty);
    expect(second.turn).toBe("attacker");
    expect(JSON.stringify(initial)).toBe(snapshot);
  });

  it("enumerates only existing legal moves and excludes king-only squares for normal pieces", () => {
    const state = fixture("attacker", [[0, 3, "attacker"], [5, 3, "attacker"], [8, 8, "king"]]);
    for (const move of allLegalMoves(state)) {
      expect(isLegalMove(state.board, move.from, move.to)).toBe(true);
      expect(isCorner(move.to)).toBe(false);
      expect(isThrone(move.to)).toBe(false);
    }
    expect(allLegalMoves(state).length).toBeGreaterThan(0);
  });

  it.each(["easy", "normal", "hard"] as const)("%s takes an immediate king escape and ends the game", difficulty => {
    const next = play(fixture("defender", [[0, 4, "king"], [9, 9, "attacker"]]), difficulty);
    expect(next.winner).toBe("defender");
    expect(next.winReason).toBe("king-escaped");
    expect(allLegalMoves(next)).toEqual([]);
    expect(search(next, difficulty).move).toBeNull();
  });

  it.each(["easy", "normal", "hard"] as const)("%s takes a plain two-sided king capture", difficulty => {
    const next = play(fixture("attacker", [[3, 3, "king"], [3, 2, "attacker"], [6, 4, "attacker"], [9, 9, "defender"]]), difficulty);
    expect(next.winner).toBe("attacker");
    expect(next.winReason).toBe("king-captured");
    expect(next.board.flat()).not.toContain("king");
    expect(next.captured.defender).toBe(1);
  });

  it("uses the corner wildcard to capture the king in a straight adjacent line", () => {
    const next = play(fixture("attacker", [[0, 1, "king"], [3, 2, "attacker"]]));
    expect(next.winner).toBe("attacker");
    expect(next.lastMove?.to).toEqual({ r: 0, c: 2 });
  });

  it("does not mistake the throne for a wildcard when evaluating moves", () => {
    const state = fixture("attacker", [[5, 4, "king"], [3, 3, "attacker"], [9, 9, "defender"]]);
    for (const move of allLegalMoves(state)) {
      const next = applyMove(state, move.from, move.to);
      expect(next.winner).not.toBe("attacker");
      expect(next.board.flat()).toContain("king");
    }
    expect(play(state).winner).not.toBe("attacker");
  });

  it("does not treat a diagonal attacker as a king capture", () => {
    const state = fixture("attacker", [[3, 3, "king"], [2, 2, "attacker"], [6, 4, "attacker"], [9, 9, "defender"]]);
    expect(play(state).winner).not.toBe("attacker");
  });

  it.each(["normal", "hard"] as const)("%s blocks an obvious immediate king escape", difficulty => {
    const state = fixture("attacker", [[0, 2, "king"], [3, 1, "attacker"], [0, 8, "attacker"], [9, 9, "defender"]]);
    const next = play(state, difficulty);
    expect(next.winner).toBeNull();
    expect(hasImmediateWin(next)).toBe(false);
  });

  it.each(["normal", "hard"] as const)("%s saves the king from an obvious immediate two-sided capture", difficulty => {
    const next = play(fixture("defender", [[3, 3, "king"], [3, 2, "attacker"], [6, 4, "attacker"], [9, 9, "defender"]]), difficulty);
    expect(next.winner).not.toBe("attacker");
    expect(hasImmediateWin(next)).toBe(false);
  });

  it("white captures attackers through the existing engine", () => {
    const next = play(fixture("defender", [[0, 1, "attacker"], [2, 2, "king"], [9, 9, "attacker"]]));
    expect(next.captured.attacker).toBeGreaterThan(0);
    expect(next.lastMove?.captures.length).toBeGreaterThan(0);
  });

  it.each(["attacker", "defender"] as const)("AI simulations preserve symmetrical adjacent corner captures for %s", side => {
    const victim = side === "attacker" ? "defender" : "attacker";
    const state = fixture(side, [[0, 1, victim], [3, 2, side], [8, 8, "king"], [9, 9, "attacker"]]);
    const move = allLegalMoves(state).find(m => m.from.r === 3 && m.from.c === 2 && m.to.r === 0 && m.to.c === 2);
    if (!move) throw new Error("Expected adjacent corner capture move");
    const next = applyMove(state, move.from, move.to);
    expect(next.board[0]?.[1]).toBeNull();
    expect(next.lastMove?.captures).toContainEqual({ r: 0, c: 1 });
    expect(next.captured[victim]).toBe(1);
  });

  it("plays a 24-ply computer match with legal moves and consistent alternating turns", () => {
    let state = newGame();
    let played = 0;
    for (; played < 24 && !state.winner; played++) {
      const turn = state.turn;
      state = play(state, "easy");
      if (!state.winner) expect(state.turn).toBe(turn === "attacker" ? "defender" : "attacker");
    }
    expect(played).toBeGreaterThanOrEqual(2);
  });

  it("returns a legal fallback even when no search budget remains", () => {
    const state = newGame();
    const result = chooseComputerMove(state, "hard", { timeMs: 0, nodeLimit: 0 });
    expect(result.move).not.toBeNull();
    if (result.move) expect(isLegalMove(state.board, result.move.from, result.move.to)).toBe(true);
    expect(result.depth).toBe(1);
  });

  it("difficulty changes real depth, time, and node budgets", () => {
    expect(SEARCH_LIMITS.easy.depth).toBe(1);
    expect(SEARCH_LIMITS.normal.depth).toBeGreaterThan(SEARCH_LIMITS.easy.depth);
    expect(SEARCH_LIMITS.hard.depth).toBeGreaterThan(SEARCH_LIMITS.normal.depth);
    expect(SEARCH_LIMITS.hard.nodes).toBeGreaterThan(SEARCH_LIMITS.normal.nodes);
    expect(SEARCH_LIMITS.hard.timeMs).toBeGreaterThan(SEARCH_LIMITS.normal.timeMs);
    const state = fixture("attacker", [[3, 1, "attacker"], [5, 5, "king"]]);
    expect(search(state, "normal").depth).toBe(2);
  });

  it("two-player mode never schedules a computer and either human side controls the opposite computer", () => {
    const state = newGame();
    expect(isComputerTurn(state, { mode: "two-player", humanSide: "defender", difficulty: "hard" })).toBe(false);
    expect(isComputerTurn(state, { mode: "computer", humanSide: "defender", difficulty: "normal" })).toBe(true);
    expect(isComputerTurn(state, { mode: "computer", humanSide: "attacker", difficulty: "normal" })).toBe(false);
    expect(isComputerTurn({ ...state, turn: "defender" }, { mode: "computer", humanSide: "attacker", difficulty: "normal" })).toBe(true);
    expect(isComputerTurn({ ...state, winner: "attacker" }, { mode: "computer", humanSide: "defender", difficulty: "normal" })).toBe(false);
  });
});