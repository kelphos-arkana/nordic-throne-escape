import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMoveAnimation } from "@/components/tafl/useMoveAnimation";
import { applyMove, newGame } from "@/game/engine";
import type { Board, GameState } from "@/game/types";

function empty(): Board { return Array.from({ length: 11 }, () => Array(11).fill(null)); }
function at(board: Board, turn: GameState["turn"]): GameState { return { ...newGame(), board, turn }; }

describe("move animation and captured holders", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("multiple captures reach the holder only after travel and fade", () => {
    const b = empty();
    b[5]![1] = "attacker"; b[4]![3] = "defender"; b[3]![3] = "attacker"; b[6]![3] = "defender"; b[7]![3] = "attacker"; b[0]![5] = "king"; b[10]![10] = "defender";
    const start = at(b, "attacker");
    const next = applyMove(start, { r: 5, c: 1 }, { r: 5, c: 3 });
    expect(next.lastMove?.captures).toHaveLength(2);
    const hooks = { onLand: vi.fn(), onCapture: vi.fn() };
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, hooks), { initialProps: { s: start } });
    rerender({ s: next });
    expect(result.current.anim?.phase).toBe("moving");
    expect(result.current.captured).toEqual([]);
    act(() => { vi.advanceTimersByTime(800); });
    expect(hooks.onLand).toHaveBeenCalledOnce();
    expect(hooks.onCapture).toHaveBeenCalledOnce();
    expect(result.current.anim?.phase).toBe("capturing");
    act(() => { vi.advanceTimersByTime(600); });
    expect(result.current.anim).toBeNull();
    expect(result.current.captured).toEqual(["defender", "defender"]);
  });
  it("a captured king goes to the white holder", () => {
    const b = empty();
    b[5]![1] = "attacker"; b[5]![4] = "king"; b[5]![5] = "attacker"; b[10]![10] = "defender";
    const start = at(b, "attacker");
    const next = applyMove(start, { r: 5, c: 1 }, { r: 5, c: 3 });
    expect(next.winReason).toBe("king-captured");
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, { onLand() {}, onCapture() {} }), { initialProps: { s: start } });
    rerender({ s: next });
    act(() => { vi.advanceTimersByTime(1400); });
    expect(result.current.captured).toEqual(["king"]);
  });
  it("new game clears holders", () => {
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, { onLand() {}, onCapture() {} }), { initialProps: { s: newGame() } });
    rerender({ s: newGame() });
    expect(result.current.captured).toEqual([]);
  });
});
