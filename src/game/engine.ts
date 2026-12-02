import { cellAt, cloneBoard, initialBoard } from "./board";
import { findCaptures } from "./captures";
import { isLegalMove } from "./moves";
import type { GameState, Pos } from "./types";
import { sideOf } from "./types";
import { checkVictory } from "./victory";

export function newGame(): GameState {
  return {
    board: initialBoard(), turn: "attacker", winner: null, winReason: null,
    captured: { attacker: 0, defender: 0 }, lastMove: null,
  };
}

/** Applies a move; returns the same state if the move is illegal. */
export function applyMove(state: GameState, from: Pos, to: Pos): GameState {
  if (state.winner) return state;
  const piece = cellAt(state.board, from);
  if (!piece || sideOf(piece) !== state.turn || !isLegalMove(state.board, from, to)) return state;
  const board = cloneBoard(state.board);
  board[to.r]![to.c] = piece;
  board[from.r]![from.c] = null;
  const captures = findCaptures(board, to);
  const kinds = captures.map((p) => cellAt(board, p) ?? "");
  const captured = { ...state.captured };
  for (const p of captures) {
    const k = cellAt(board, p);
    if (k === "attacker") captured.attacker++;
    else if (k) captured.defender++;
    board[p.r]![p.c] = null;
  }
  const next = state.turn === "attacker" ? "defender" : "attacker";
  const v = checkVictory(board, to, captures, kinds, next);
  return { board, turn: v.winner ? state.turn : next, ...v, captured, lastMove: { from, to, captures } };
}
