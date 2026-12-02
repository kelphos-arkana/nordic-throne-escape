import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { allLegalMoves, isComputerTurn, type GameOptions } from "@/game/ai";
import type { AIResponse } from "@/game/ai.worker";
import { applyMove } from "@/game/engine";
import type { GameState } from "@/game/types";

export function useComputerTurn(state: GameState, setState: Dispatch<SetStateAction<GameState>>, options: GameOptions, paused: boolean) {
  const [notice, setNotice] = useState<string | null>(null);
  const thinking = isComputerTurn(state, options) && !paused;
  useEffect(() => {
    setNotice(null);
    if (!thinking) return;
    let active = true;
    let worker: Worker | undefined;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    function finish(response?: AIResponse) {
      if (!active) return;
      active = false;
      worker?.terminate();
      clearTimeout(timeout);
      const requested = response && "result" in response ? response.result.move : null;
      let next = requested ? applyMove(state, requested.from, requested.to) : state;
      if (next === state) {
        // Worker failure cannot strand a turn or run an expensive search on UI.
        const fallback = allLegalMoves(state)[0];
        if (fallback) next = applyMove(state, fallback.from, fallback.to);
        setNotice("Computer used a fallback move. Start a new game to retry the search.");
      }
      setState(current => current === state ? next : current);
    }
    try {
      worker = new Worker(new URL("../../game/ai.worker.ts", import.meta.url), { type: "module" });
      worker.onmessage = (event: MessageEvent<AIResponse>) => finish(event.data);
      worker.onerror = () => finish();
      worker.postMessage({ state, difficulty: options.difficulty });
      timeout = setTimeout(() => finish(), 8000);
    } catch {
      finish();
    }
    return () => {
      active = false;
      clearTimeout(timeout);
      worker?.terminate();
    };
  }, [state, setState, options, thinking]);
  return { thinking, notice };
}