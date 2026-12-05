import { useLayoutEffect, useRef, useState } from "react";
import { initialBoard } from "@/game/board";
import type { Board, GameState, PieceKind, Pos } from "@/game/types";

export const MOVE_MS = 450;
export const CAPTURE_MS = 350;

export interface MoveAnim {
  phase: "moving" | "capturing";
  from: Pos;
  to: Pos;
  piece: PieceKind;
  ghosts: { p: Pos; kind: PieceKind }[];
}

function restoredCaptures(board: Board): PieceKind[] {
  const before = initialBoard().flat();
  const now = board.flat();
  return (["attacker", "defender", "king"] as const).flatMap(kind =>
    Array.from({ length: Math.max(0, before.filter(p => p === kind).length - now.filter(p => p === kind).length) }, () => kind),
  );
}

/** Presentation-only sequencing of the last applied move: travel, then captures fade, then holders update. */
export function useMoveAnimation(state: GameState, hooks: { onLand: () => void; onCapture: () => void }) {
  const prev = useRef(state);
  const hooksRef = useRef(hooks);
  hooksRef.current = hooks;
  const [anim, setAnim] = useState<MoveAnim | null>(null);
  const [captured, setCaptured] = useState<PieceKind[]>(() => state.lastMove ? restoredCaptures(state.board) : []);

  // Lock the very first render of an applied move, before effects can start the AI.
  const pending = state !== prev.current && !!state.lastMove && state.lastMove !== prev.current.lastMove;
  useLayoutEffect(() => {
    const before = prev.current;
    prev.current = state;
    const lm = state.lastMove;
    if (!lm) { setAnim(null); setCaptured([]); return; }
    if (before.lastMove === lm) return;
    const piece = state.board[lm.to.r]?.[lm.to.c];
    if (!piece) return;
    const ghosts = lm.captures.flatMap((p) => {
      const kind = before.board[p.r]?.[p.c];
      return kind ? [{ p, kind }] : [];
    });
    setAnim({ phase: "moving", from: lm.from, to: lm.to, piece, ghosts });
    const timers: ReturnType<typeof setTimeout>[] = [];
    timers.push(setTimeout(() => {
      hooksRef.current.onLand();
      if (!ghosts.length) { setAnim(null); return; }
      hooksRef.current.onCapture();
      setAnim((a) => a && { ...a, phase: "capturing" });
      timers.push(setTimeout(() => {
        setCaptured((c) => [...c, ...ghosts.map((g) => g.kind)]);
        setAnim(null);
      }, CAPTURE_MS));
    }, MOVE_MS));
    return () => timers.forEach(clearTimeout);
  }, [state]);

  return { anim, captured, busy: pending || !!anim };
}
