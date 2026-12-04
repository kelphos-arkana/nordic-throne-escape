import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { useComputerTurn } from "@/components/tafl/useComputerTurn";
import { useMoveAnimation } from "@/components/tafl/useMoveAnimation";
import { DEFAULT_OPTIONS, type GameOptions } from "@/game/ai";
import { applyMove, newGame } from "@/game/engine";
import type { GameState } from "@/game/types";

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  terminate = vi.fn();
  postMessage = vi.fn();
  constructor() { FakeWorker.instances.push(this); }
  reply() { this.onmessage?.({ data: { result: { move: { from: { r: 0, c: 3 }, to: { r: 2, c: 3 } } } } } as MessageEvent); }
}
const computerOptions: GameOptions = { mode: "computer", humanSide: "defender", difficulty: "normal" };
function useGame(options: GameOptions, paused = false, initial: GameState = newGame()) {
  const [state, setState] = useState(initial);
  return { ...useComputerTurn(state, setState, options, paused), state, setState };
}

describe("computer turn lifecycle", () => {
  beforeEach(() => { FakeWorker.instances = []; vi.stubGlobal("Worker", FakeWorker); vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });
  it("computer black moves through the engine and returns control to human white", () => {
    const { result } = renderHook(() => useGame(computerOptions));
    expect(result.current.thinking).toBe(true);
    act(() => FakeWorker.instances[0]?.reply());
    expect(result.current.state.board[2]?.[3]).toBeNull(); // waits for the minimum delay
    act(() => { vi.advanceTimersByTime(499); });
    expect(result.current.state.board[2]?.[3]).toBeNull();
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.state.board[2]?.[3]).toBe("attacker");
    expect(result.current.state.turn).toBe("defender");
    expect(result.current.thinking).toBe(false);
  });
  it("two players never creates a worker", () => {
    renderHook(() => useGame(DEFAULT_OPTIONS));
    expect(FakeWorker.instances).toHaveLength(0);
  });
  it("pausing for new game terminates search and ignores stale replies", () => {
    const { result, rerender } = renderHook(({ paused }) => useGame(computerOptions, paused), { initialProps: { paused: false } });
    const worker = FakeWorker.instances[0];
    rerender({ paused: true });
    expect(worker?.terminate).toHaveBeenCalled();
    act(() => worker?.reply());
    expect(result.current.state.board[0]?.[3]).toBe("attacker");
    rerender({ paused: false });
    expect(FakeWorker.instances).toHaveLength(2);
  });
  it("victory cancels an in-flight worker and prevents further processing", () => {
    const { result } = renderHook(() => useGame(computerOptions));
    const worker = FakeWorker.instances[0];
    act(() => result.current.setState(state => ({ ...state, winner: "defender", winReason: "king-escaped" })));
    expect(worker?.terminate).toHaveBeenCalled();
    act(() => worker?.reply());
    expect(result.current.state.winner).toBe("defender");
    expect(result.current.state.board[0]?.[3]).toBe("attacker");
    expect(result.current.thinking).toBe(false);
  });
  it("an invalid worker response falls back to a validated legal move", () => {
    const { result } = renderHook(() => useGame(computerOptions));
    act(() => FakeWorker.instances[0]?.onmessage?.({ data: { result: { move: { from: { r: 0, c: 3 }, to: { r: 0, c: 0 } } } } } as MessageEvent));
    act(() => { vi.advanceTimersByTime(500); });
    expect(result.current.state.turn).toBe("defender");
    expect(result.current.state.board[0]?.[0]).toBeNull();
  });
  it("duplicate replies execute only once and restarting cancels a delayed reply", () => {
    const { result } = renderHook(() => useGame(computerOptions));
    const worker = FakeWorker.instances[0];
    act(() => { worker?.reply(); worker?.reply(); });
    expect(worker?.terminate).toHaveBeenCalledOnce();
    act(() => { vi.advanceTimersByTime(200); result.current.setState(newGame()); });
    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current.state.lastMove).toBeNull();
    expect(result.current.state.board[0]?.[3]).toBe("attacker");
  });
  it("human animation blocks computer search from the first render until landing", () => {
    const options: GameOptions = { ...computerOptions, humanSide: "attacker" };
    const { result } = renderHook(() => {
      const [state, setState] = useState(newGame);
      const presentation = useMoveAnimation(state, { onLand() {}, onCapture() {} });
      const computer = useComputerTurn(state, setState, options, presentation.busy);
      return { state, setState, ...presentation, ...computer };
    });
    act(() => result.current.setState(s => applyMove(s, { r: 0, c: 3 }, { r: 2, c: 3 })));
    expect(result.current.busy).toBe(true);
    expect(FakeWorker.instances).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(449); });
    expect(FakeWorker.instances).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.busy).toBe(false);
    expect(result.current.thinking).toBe(true);
    expect(FakeWorker.instances).toHaveLength(1);
  });
  it("multiple captures finish before the next computer turn starts", () => {
    const initial = newGame();
    initial.board = Array.from({ length: 11 }, () => Array(11).fill(null));
    for (const [r, c, kind] of [[2, 1, "attacker"], [1, 3, "defender"], [0, 3, "attacker"], [3, 3, "defender"], [4, 3, "attacker"], [5, 5, "king"]] as const) {
      const row = initial.board[r];
      if (!row) throw new Error("Missing fixture row");
      row[c] = kind;
    }
    const options: GameOptions = { ...computerOptions, humanSide: "attacker" };
    const { result } = renderHook(() => {
      const [state, setState] = useState(initial);
      const presentation = useMoveAnimation(state, { onLand() {}, onCapture() {} });
      const computer = useComputerTurn(state, setState, options, presentation.busy);
      return { state, setState, ...presentation, ...computer };
    });
    act(() => result.current.setState(s => applyMove(s, { r: 2, c: 1 }, { r: 2, c: 3 })));
    expect(result.current.state.lastMove?.captures).toHaveLength(2);
    expect(FakeWorker.instances).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(450); });
    expect(result.current.anim?.phase).toBe("capturing");
    expect(FakeWorker.instances).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(349); });
    expect(FakeWorker.instances).toHaveLength(0);
    act(() => { vi.advanceTimersByTime(1); });
    expect(result.current.captured).toEqual(["defender", "defender"]);
    expect(FakeWorker.instances).toHaveLength(1);
  });
  it("search taking longer than 500ms does not add another artificial wait", () => {
    const { result } = renderHook(() => useGame(computerOptions));
    act(() => { vi.advanceTimersByTime(900); FakeWorker.instances[0]?.reply(); vi.advanceTimersByTime(0); });
    expect(result.current.state.board[2]?.[3]).toBe("attacker");
    expect(result.current.state.turn).toBe("defender");
  });
});