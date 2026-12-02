export type Side = "attacker" | "defender";
export type PieceKind = "attacker" | "defender" | "king";
export interface Pos { r: number; c: number }
export type Cell = PieceKind | null;
export type Board = Cell[][];
export interface GameState {
  board: Board;
  turn: Side;
  winner: Side | null;
  winReason: "king-escaped" | "king-captured" | "no-moves" | null;
  captured: { attacker: number; defender: number };
  lastMove: { from: Pos; to: Pos; captures: Pos[] } | null;
}
export const sideOf = (p: PieceKind): Side => (p === "attacker" ? "attacker" : "defender");
