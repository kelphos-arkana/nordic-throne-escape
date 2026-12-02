import { cellAt, inBounds, isCorner } from "./board";
import { DIRS } from "./moves";
import type { Board, Pos, Side } from "./types";
import { sideOf } from "./types";

/** A square hostile to `victimSide`: an enemy piece, or an empty corner (wildcard). The throne is never hostile. */
function isHostile(board: Board, p: Pos, victimSide: Side): boolean {
  if (!inBounds(p)) return false;
  const cell = cellAt(board, p);
  if (cell) return sideOf(cell) !== victimSide;
  return isCorner(p);
}

/** Pieces captured by the piece that just landed on `to` (custodial flanking, orthogonal only). */
export function findCaptures(board: Board, to: Pos): Pos[] {
  const mover = cellAt(board, to);
  if (!mover) return [];
  const moverSide = sideOf(mover);
  const out: Pos[] = [];
  for (const d of DIRS) {
    const n = { r: to.r + d.r, c: to.c + d.c };
    const victim = inBounds(n) ? cellAt(board, n) : null;
    if (!victim || sideOf(victim) === moverSide) continue;
    const beyond = { r: n.r + d.r, c: n.c + d.c };
    if (isHostile(board, beyond, sideOf(victim))) out.push(n);
  }
  return out;
}
