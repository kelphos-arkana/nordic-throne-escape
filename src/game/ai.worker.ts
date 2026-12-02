import { chooseComputerMove, type Difficulty, type SearchResult } from "./ai";
import type { GameState } from "./types";

export interface AIRequest { state: GameState; difficulty: Difficulty }
export type AIResponse = { result: SearchResult } | { error: string };

// Loaded only by new Worker inside a client effect, never by SSR.
const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<AIRequest>) => void) | null;
  postMessage: (response: AIResponse) => void;
};
workerScope.onmessage = ({ data }) => {
  try {
    workerScope.postMessage({ result: chooseComputerMove(data.state, data.difficulty) });
  } catch {
    workerScope.postMessage({ error: "Computer search unavailable" });
  }
};