import { describe, expect, it } from "vitest";
import { emptyBoard, initialBoard } from "@/game/board";
import { legalMoves } from "@/game/moves";
import { applyMove, newGame } from "@/game/engine";
import type { Board, GameState } from "@/game/types";

const st = (board: Board, turn: GameState["turn"]): GameState => ({
  board, turn, winner: null, winReason: null, captured: { attacker: 0, defender: 0 }, lastMove: null,
});
const has = (ms: { r: number; c: number }[], r: number, c: number) => ms.some((m) => m.r === r && m.c === c);

describe("tafl rules", () => {
  it("starts with 24 attackers, 12 defenders, 1 king", () => {
    const f = initialBoard().flat();
    expect(f.filter((x) => x === "attacker")).toHaveLength(24);
    expect(f.filter((x) => x === "defender")).toHaveLength(12);
    expect(f.filter((x) => x === "king")).toHaveLength(1);
  });
  it("normal pieces cannot land on corners or throne; king can", () => {
    const b = emptyBoard(); b[0]![3] = "attacker"; b[5]![3] = "defender"; b[2]![0] = "king";
    expect(has(legalMoves(b, { r: 0, c: 3 }), 0, 0)).toBe(false);
    expect(has(legalMoves(b, { r: 5, c: 3 }), 5, 5)).toBe(false);
    expect(has(legalMoves(b, { r: 2, c: 0 }), 0, 0)).toBe(true);
  });
  it("pieces cannot jump", () => {
    const b = emptyBoard(); b[3]![3] = "attacker"; b[3]![5] = "defender";
    expect(has(legalMoves(b, { r: 3, c: 3 }), 3, 6)).toBe(false);
  });
  it("captures by flanking, not diagonally", () => {
    const b = emptyBoard(); b[2]![2] = "attacker"; b[2]![3] = "defender"; b[4]![4] = "attacker"; b[8]![8] = "king";
    const s = applyMove(st(b, "attacker"), { r: 4, c: 4 }, { r: 2, c: 4 });
    expect(s.board[2]![3]).toBeNull();
    const b2 = emptyBoard(); b2[3]![3] = "defender"; b2[2]![2] = "attacker"; b2[6]![4] = "attacker"; b2[8]![8] = "king";
    const s2 = applyMove(st(b2, "attacker"), { r: 6, c: 4 }, { r: 4, c: 4 });
    expect(s2.board[3]![3]).toBe("defender");
  });
  it("corners act as wildcard, throne does not", () => {
    const b = emptyBoard(); b[0]![1] = "defender"; b[3]![2] = "attacker"; b[8]![8] = "king";
    expect(applyMove(st(b, "attacker"), { r: 3, c: 2 }, { r: 0, c: 2 }).board[0]![1]).toBeNull();
    const b2 = emptyBoard(); b2[5]![4] = "attacker"; b2[3]![3] = "defender"; b2[8]![8] = "king";
    expect(applyMove(st(b2, "defender"), { r: 3, c: 3 }, { r: 5, c: 3 }).board[5]![4]).toBe("attacker");
  });
  it("king escaping to a corner wins for defenders", () => {
    const b = emptyBoard(); b[0]![4] = "king"; b[9]![9] = "attacker";
    const s = applyMove(st(b, "defender"), { r: 0, c: 4 }, { r: 0, c: 0 });
    expect(s.winner).toBe("defender");
  });
  it("flanking the king wins for attackers", () => {
    const b = emptyBoard(); b[3]![3] = "king"; b[3]![2] = "attacker"; b[6]![4] = "attacker"; b[9]![9] = "defender";
    const s = applyMove(st(b, "attacker"), { r: 6, c: 4 }, { r: 3, c: 4 });
    expect(s.winner).toBe("attacker");
  });
  it("rejects moving the opponent's pieces", () => {
    const g = newGame();
    expect(applyMove(g, { r: 3, c: 5 }, { r: 3, c: 2 })).toBe(g);
  });
});
