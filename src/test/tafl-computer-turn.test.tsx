import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { useComputerTurn } from "@/components/tafl/useComputerTurn";
import { DEFAULT_OPTIONS, type GameOptions } from "@/game/ai";
import { newGame } from "@/game/engine";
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
    act(() => { vi.advanceTimersByTime(800); });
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
    act(() => { vi.advanceTimersByTime(800); });
    expect(result.current.state.turn).toBe("defender");
    expect(result.current.state.board[0]?.[0]).toBeNull();
  });
});