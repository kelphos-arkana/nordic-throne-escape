import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMoveAnimation, useVictoryPresentation, VICTORY_PAUSE_MS } from "@/components/tafl/useMoveAnimation";
import { applyMove, newGame } from "@/game/engine";
import type { Board, GameState } from "@/game/types";

function empty(): Board { return Array.from({ length: 11 }, () => Array(11).fill(null)); }
function at(board: Board, turn: GameState["turn"]): GameState { return { ...newGame(), board, turn }; }
function put(board: Board, r: number, c: number, kind: Board[number][number]) {
  const row = board[r];
  if (!row) throw new Error("Missing fixture row");
  row[c] = kind;
}

describe("move animation and captured holders", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  it.each([
    ["short horizontal", { r: 2, c: 2 }, { r: 2, c: 3 }],
    ["long horizontal", { r: 2, c: 2 }, { r: 2, c: 9 }],
    ["short vertical", { r: 2, c: 2 }, { r: 3, c: 2 }],
    ["long vertical", { r: 2, c: 2 }, { r: 9, c: 2 }],
  ] as const)("%s keeps input locked until 450ms", (_, from, to) => {
    const b = empty();
    put(b, from.r, from.c, "attacker"); put(b, 5, 5, "king");
    const start = at(b, "attacker");
    const next = applyMove(start, from, to);
    expect(next).not.toBe(start);
    const hooks = { onLand: vi.fn(), onCapture: vi.fn() };
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, hooks), { initialProps: { s: start } });
    rerender({ s: next });
    expect(result.current.anim).toMatchObject({ from, to, phase: "moving" });
    expect(result.current.busy).toBe(true);
    act(() => { vi.advanceTimersByTime(449); });
    expect(result.current.busy).toBe(true);
    expect(hooks.onLand).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.busy).toBe(false);
    expect(hooks.onLand).toHaveBeenCalledOnce();
    expect(hooks.onCapture).not.toHaveBeenCalled();
  });
  it("multiple captures reach the holder only after travel and fade", () => {
    const b = empty();
    put(b, 5, 1, "attacker"); put(b, 4, 3, "defender"); put(b, 3, 3, "attacker"); put(b, 6, 3, "defender"); put(b, 7, 3, "attacker"); put(b, 0, 5, "king"); put(b, 10, 10, "defender");
    const start = at(b, "attacker");
    const next = applyMove(start, { r: 5, c: 1 }, { r: 5, c: 3 });
    expect(next.lastMove?.captures).toHaveLength(2);
    const hooks = { onLand: vi.fn(), onCapture: vi.fn() };
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, hooks), { initialProps: { s: start } });
    rerender({ s: next });
    expect(result.current.anim?.phase).toBe("moving");
    expect(result.current.captured).toEqual([]);
    act(() => { vi.advanceTimersByTime(450); });
    expect(hooks.onLand).toHaveBeenCalledOnce();
    expect(hooks.onCapture).toHaveBeenCalledOnce();
    expect(hooks.onCapture).toHaveBeenCalledWith(["defender", "defender"]);
    expect(result.current.anim?.phase).toBe("capturing");
    act(() => { vi.advanceTimersByTime(349); });
    expect(result.current.busy).toBe(true);
    expect(result.current.captured).toEqual([]);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.anim).toBeNull();
    expect(result.current.captured).toEqual(["defender", "defender"]);
  });
  it("a captured king goes to the white holder", () => {
    const b = empty();
    put(b, 5, 1, "attacker"); put(b, 5, 4, "king"); put(b, 5, 5, "attacker"); put(b, 10, 10, "defender");
    const start = at(b, "attacker");
    const next = applyMove(start, { r: 5, c: 1 }, { r: 5, c: 3 });
    expect(next.winReason).toBe("king-captured");
    const hooks = { onLand: vi.fn(), onCapture: vi.fn() };
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, hooks), { initialProps: { s: start } });
    rerender({ s: next });
    expect(result.current.busy).toBe(true); // Victory must wait for the presentation.
    act(() => { vi.advanceTimersByTime(450); });
    expect(hooks.onCapture).toHaveBeenCalledExactlyOnceWith(["king"]);
    expect(result.current.anim?.ghosts).toEqual([{ p: { r: 5, c: 4 }, kind: "king" }]);
    expect(result.current.anim?.phase).toBe("capturing");
    act(() => { vi.advanceTimersByTime(350); });
    expect(result.current.busy).toBe(false);
    expect(result.current.captured).toEqual(["king"]);
  });
  it("single capture stays visible throughout travel and finishes after 800ms", () => {
    const b = empty();
    put(b, 2, 1, "attacker"); put(b, 2, 4, "defender"); put(b, 2, 5, "attacker"); put(b, 5, 5, "king");
    const start = at(b, "attacker");
    const next = applyMove(start, { r: 2, c: 1 }, { r: 2, c: 3 });
    expect(next.lastMove?.captures).toHaveLength(1);
    const hooks = { onLand: vi.fn(), onCapture: vi.fn() };
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, hooks), { initialProps: { s: start } });
    rerender({ s: next });
    act(() => { vi.advanceTimersByTime(449); });
    expect(result.current.anim?.phase).toBe("moving");
    expect(result.current.anim?.ghosts).toHaveLength(1);
    expect(hooks.onCapture).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.anim?.phase).toBe("capturing");
    act(() => { vi.advanceTimersByTime(350); });
    expect(result.current.captured).toEqual(["defender"]);
    expect(result.current.busy).toBe(false);
  });
  it.each([200, 500])("new game at %ims cancels travel or capture timers", (elapsed) => {
    const b = empty();
    put(b, 2, 1, "attacker"); put(b, 2, 4, "defender"); put(b, 2, 5, "attacker"); put(b, 5, 5, "king");
    const start = at(b, "attacker");
    const hooks = { onLand: vi.fn(), onCapture: vi.fn() };
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, hooks), { initialProps: { s: start } });
    rerender({ s: applyMove(start, { r: 2, c: 1 }, { r: 2, c: 3 }) });
    act(() => { vi.advanceTimersByTime(elapsed); });
    rerender({ s: newGame() });
    const landCount = hooks.onLand.mock.calls.length;
    act(() => { vi.advanceTimersByTime(2000); });
    expect(result.current.anim).toBeNull();
    expect(result.current.busy).toBe(false);
    expect(result.current.captured).toEqual([]);
    expect(hooks.onLand).toHaveBeenCalledTimes(landCount);
  });
  it("new game clears holders", () => {
    const { result, rerender } = renderHook(({ s }) => useMoveAnimation(s, { onLand() {}, onCapture() {} }), { initialProps: { s: newGame() } });
    rerender({ s: newGame() });
    expect(result.current.captured).toEqual([]);
  });
  it("restores captured holders from a saved board without replaying its last animation", () => {
    const start = newGame();
    const next = applyMove(start, { r: 0, c: 3 }, { r: 2, c: 3 });
    next.board[3]![5] = null;
    next.captured.defender = 1;
    const { result } = renderHook(() => useMoveAnimation(next, { onLand() {}, onCapture() {} }));
    expect(result.current.captured).toEqual(["defender"]);
    expect(result.current.anim).toBeNull();
    expect(result.current.busy).toBe(false);
  });
});

describe("victory presentation pause", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("waits for animation completion and then 500ms before showing the banner", () => {
    const won: GameState = { ...newGame(), winner: "defender", winReason: "king-escaped" };
    const { result, rerender } = renderHook(({ busy }) => useVictoryPresentation(won, busy), { initialProps: { busy: true } });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current).toBe(false);
    rerender({ busy: false });
    act(() => { vi.advanceTimersByTime(VICTORY_PAUSE_MS - 1); });
    expect(result.current).toBe(false);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current).toBe(true);
  });

  it("does not reuse the banner-ready state for a new match won by the same side", () => {
    const firstWin: GameState = { ...newGame(), winner: "attacker", winReason: "king-captured" };
    const { result, rerender } = renderHook(({ state }) => useVictoryPresentation(state, false), { initialProps: { state: firstWin } });
    act(() => { vi.advanceTimersByTime(VICTORY_PAUSE_MS); });
    expect(result.current).toBe(true);
    rerender({ state: newGame() });
    const secondWin: GameState = { ...newGame(), winner: "attacker", winReason: "king-captured" };
    rerender({ state: secondWin });
    expect(result.current).toBe(false);
    act(() => { vi.advanceTimersByTime(VICTORY_PAUSE_MS); });
    expect(result.current).toBe(true);
  });
});
