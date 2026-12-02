import type { Board, Pos } from "./types";

export const SIZE = 11;
export const CENTER = 5;
export const THRONE: Pos = { r: CENTER, c: CENTER };
export const CORNERS: Pos[] = [
  { r: 0, c: 0 }, { r: 0, c: SIZE - 1 }, { r: SIZE - 1, c: 0 }, { r: SIZE - 1, c: SIZE - 1 },
];

export const inBounds = (p: Pos) => p.r >= 0 && p.c >= 0 && p.r < SIZE && p.c < SIZE;
export const isCorner = (p: Pos) => (p.r === 0 || p.r === SIZE - 1) && (p.c === 0 || p.c === SIZE - 1);
export const isThrone = (p: Pos) => p.r === THRONE.r && p.c === THRONE.c;
export const samePos = (a: Pos, b: Pos) => a.r === b.r && a.c === b.c;

const ATTACKERS: Pos[] = (() => {
  const out: Pos[] = [];
  for (let i = 3; i <= 7; i++) {
    out.push({ r: 0, c: i }, { r: SIZE - 1, c: i }, { r: i, c: 0 }, { r: i, c: SIZE - 1 });
  }
  out.push({ r: 1, c: CENTER }, { r: SIZE - 2, c: CENTER }, { r: CENTER, c: 1 }, { r: CENTER, c: SIZE - 2 });
  return out;
})();

const DEFENDERS: Pos[] = [
  { r: 3, c: 5 }, { r: 4, c: 5 }, { r: 6, c: 5 }, { r: 7, c: 5 },
  { r: 5, c: 3 }, { r: 5, c: 4 }, { r: 5, c: 6 }, { r: 5, c: 7 },
  { r: 4, c: 4 }, { r: 4, c: 6 }, { r: 6, c: 4 }, { r: 6, c: 6 },
];

export function emptyBoard(): Board {
  return Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => null));
}

export function initialBoard(): Board {
  const b = emptyBoard();
  for (const p of ATTACKERS) b[p.r]![p.c] = "attacker";
  for (const p of DEFENDERS) b[p.r]![p.c] = "defender";
  b[THRONE.r]![THRONE.c] = "king";
  return b;
}

export const cellAt = (b: Board, p: Pos) => b[p.r]?.[p.c] ?? null;
export const cloneBoard = (b: Board): Board => b.map((row) => row.slice());
