import { cellAt, isCorner } from "./board";
import { hasAnyMove } from "./moves";
import type { Board, GameState, Pos, Side } from "./types";

export function checkVictory(
  board: Board, movedTo: Pos, captured: Pos[], capturedKinds: string[], nextTurn: Side,
): Pick<GameState, "winner" | "winReason"> {
  if (cellAt(board, movedTo) === "king" && isCorner(movedTo)) return { winner: "defender", winReason: "king-escaped" };
  if (capturedKinds.includes("king")) return { winner: "attacker", winReason: "king-captured" };
  void captured;
  if (!hasAnyMove(board, nextTurn))
    return { winner: nextTurn === "attacker" ? "defender" : "attacker", winReason: "no-moves" };
  return { winner: null, winReason: null };
}
