import { cellAt, inBounds, isCorner, isThrone } from "./board";
import type { Board, Pos, Side } from "./types";
import { sideOf } from "./types";

const DIRS: Pos[] = [{ r: -1, c: 0 }, { r: 1, c: 0 }, { r: 0, c: -1 }, { r: 0, c: 1 }];
export { DIRS };

/** Rook-style moves. Corners and the throne are king-only landing squares; an empty throne may be passed through. */
export function legalMoves(board: Board, from: Pos): Pos[] {
  const piece = cellAt(board, from);
  if (!piece) return [];
  const isKing = piece === "king";
  const out: Pos[] = [];
  for (const d of DIRS) {
    let p = { r: from.r + d.r, c: from.c + d.c };
    while (inBounds(p) && cellAt(board, p) === null) {
      if (isKing || (!isCorner(p) && !isThrone(p))) out.push(p);
      p = { r: p.r + d.r, c: p.c + d.c };
    }
  }
  return out;
}

export function isLegalMove(board: Board, from: Pos, to: Pos): boolean {
  return legalMoves(board, from).some((m) => m.r === to.r && m.c === to.c);
}

export function hasAnyMove(board: Board, side: Side): boolean {
  for (let r = 0; r < board.length; r++)
    for (let c = 0; c < board.length; c++) {
      const p = board[r]![c];
      if (p && sideOf(p) === side && legalMoves(board, { r, c }).length) return true;
    }
  return false;
}
