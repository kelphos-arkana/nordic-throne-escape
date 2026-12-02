import { CORNERS, SIZE, cellAt, isCorner } from "./board";
import { applyMove } from "./engine";
import { legalMoves } from "./moves";
import { sideOf, type GameState, type Pos, type Side } from "./types";

export type Difficulty = "easy" | "normal" | "hard";
export interface AIMove { from: Pos; to: Pos }
export interface GameOptions { mode: "two-player" | "computer"; humanSide: Side; difficulty: Difficulty }
export const DEFAULT_OPTIONS: GameOptions = { mode: "two-player", humanSide: "attacker", difficulty: "normal" };
export const SEARCH_LIMITS = {
  easy: { depth: 1, timeMs: 250, nodes: 5000 },
  normal: { depth: 3, timeMs: 1400, nodes: 35000 },
  hard: { depth: 5, timeMs: 2800, nodes: 90000 },
} as const;

export function isComputerTurn(state: GameState, options: GameOptions): boolean {
  return !state.winner && options.mode === "computer" && state.turn !== options.humanSide;
}

/** Only enumerates destinations from the existing legal move generator. */
export function allLegalMoves(state: GameState): AIMove[] {
  if (state.winner) return [];
  const moves: AIMove[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const from = { r, c };
      const piece = cellAt(state.board, from);
      if (piece && sideOf(piece) === state.turn) {
        for (const to of legalMoves(state.board, from)) moves.push({ from, to });
      }
    }
  }
  return moves;
}

const WIN = 1_000_000;
const distance = (a: Pos, b: Pos) => Math.abs(a.r - b.r) + Math.abs(a.c - b.c);
const positionKey = (state: GameState) => state.turn + state.board.map(row => row.map(p => p === "attacker" ? "a" : p === "defender" ? "d" : p === "king" ? "k" : ".").join("")).join("");

/** Defender-positive positional heuristic. Capture/win decisions belong to applyMove, not this heuristic. */
export function evaluatePosition(state: GameState, difficulty: Difficulty): number {
  if (state.winner) return state.winner === "defender" ? WIN : -WIN;
  let score = 0;
  let king: Pos | null = null;
  const attackers: Pos[] = [];
  const defenders: Pos[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const p = cellAt(state.board, { r, c });
      if (p === "king") king = { r, c };
      if (p === "attacker") { score -= 90; attackers.push({ r, c }); }
      if (p === "defender") { score += 145; defenders.push({ r, c }); }
    }
  }
  if (!king) return -WIN;
  const exits = legalMoves(state.board, king);
  const closestCorner = Math.min(...CORNERS.map(p => distance(king, p)));
  score += (20 - closestCorner) * 18 + exits.length * 5;
  // A clear corner lane is valuable, but never confused with an actual victory.
  score += exits.filter(isCorner).length * 650;
  if (difficulty === "easy") return score;
  for (const p of attackers) {
    const d = distance(p, king);
    score -= Math.max(0, 6 - d) * 14;
    if (d === 1) score -= 100;
    if (p.r === king.r || p.c === king.c) score -= 18;
    // Blocking an edge near an escape corner prevents a free escape lane.
    if ((p.r === 0 || p.r === SIZE - 1 || p.c === 0 || p.c === SIZE - 1) && Math.min(...CORNERS.map(corner => distance(corner, p))) <= 3) score -= 20;
  }
  for (const p of defenders) score += Math.max(0, 5 - distance(p, king)) * 9;
  if (difficulty === "hard") {
    // Count king destinations with a subsequent open escape lane; actual replies
    // and two-sided king captures are resolved by minimax through the engine.
    for (const p of exits) {
      if (p.r === 0 || p.r === SIZE - 1 || p.c === 0 || p.c === SIZE - 1) score += 12;
    }
  }
  return score;
}

interface Candidate { move: AIMove; state: GameState; score: number }
interface CacheEntry { depth: number; value: number; bound: "exact" | "lower" | "upper" }
export interface SearchResult { move: AIMove | null; depth: number; nodes: number; elapsedMs: number }
export interface SearchOptions { timeMs?: number; nodeLimit?: number; maxDepth?: number; random?: () => number }

/** Bounded iterative-deepening minimax. Every child uses the unmodified engine. */
export function chooseComputerMove(state: GameState, difficulty: Difficulty, options: SearchOptions = {}): SearchResult {
  const start = performance.now();
  const limits = SEARCH_LIMITS[difficulty];
  const deadline = start + (options.timeMs ?? limits.timeMs);
  const nodeLimit = options.nodeLimit ?? limits.nodes;
  const maxDepth = options.maxDepth ?? limits.depth;
  const rootSide = state.turn;
  const sign = rootSide === "defender" ? 1 : -1;
  let nodes = 0;
  let completedDepth = 0;
  const evaluationCache = new Map<string, number>();
  const transpositions = new Map<string, CacheEntry>();
  const stop = Symbol("search budget exhausted");
  function checkBudget() {
    if (nodes >= nodeLimit || performance.now() >= deadline) throw stop;
  }
  function evaluate(s: GameState, ply: number): number {
    if (s.winner) return s.winner === rootSide ? WIN - ply : -WIN + ply;
    const key = positionKey(s);
    const cached = evaluationCache.get(key);
    if (cached !== undefined) return cached;
    const score = sign * evaluatePosition(s, difficulty);
    evaluationCache.set(key, score);
    return score;
  }
  function children(s: GameState, ply: number, bounded = true): Candidate[] {
    const out: Candidate[] = [];
    for (const move of allLegalMoves(s)) {
      if (bounded) checkBudget();
      const next = applyMove(s, move.from, move.to);
      nodes++;
      out.push({ move, state: next, score: evaluate(next, ply) });
    }
    const direction = s.turn === rootSide ? -1 : 1;
    return out.sort((a, b) => direction * (a.score - b.score));
  }
  function minimax(s: GameState, depth: number, alpha: number, beta: number, ply: number): number {
    checkBudget();
    if (s.winner || depth === 0) return evaluate(s, ply);
    const key = `${positionKey(s)}:${ply}`;
    const cached = transpositions.get(key);
    const originalAlpha = alpha;
    const originalBeta = beta;
    if (cached && cached.depth >= depth) {
      if (cached.bound === "exact") return cached.value;
      if (cached.bound === "lower") alpha = Math.max(alpha, cached.value);
      else beta = Math.min(beta, cached.value);
      if (alpha >= beta) return cached.value;
    }
    const maximizing = s.turn === rootSide;
    let value = maximizing ? -Infinity : Infinity;
    const candidates = children(s, ply + 1);
    if (!candidates.length) return evaluate(s, ply);
    for (const child of candidates) {
      const score = minimax(child.state, depth - 1, alpha, beta, ply + 1);
      value = maximizing ? Math.max(value, score) : Math.min(value, score);
      if (maximizing) alpha = Math.max(alpha, value);
      else beta = Math.min(beta, value);
      if (alpha >= beta) break;
    }
    transpositions.set(key, { depth, value, bound: value <= originalAlpha ? "upper" : value >= originalBeta ? "lower" : "exact" });
    return value;
  }

  // Complete one shallow pass even with a tiny budget: always have a legal
  // fallback, and never overlook an immediate winning move at the root.
  let roots = children(state, 1, false);
  let best = roots[0]?.move ?? null;
  const immediateWin = roots.find(child => child.state.winner === rootSide);
  if (immediateWin) return { move: immediateWin.move, depth: 1, nodes, elapsedMs: performance.now() - start };
  if (roots.length) completedDepth = 1;
  if (difficulty === "easy" && roots.length) {
    const top = roots[0];
    if (top) {
      const reasonable = roots.filter(child => child.score >= top.score - 35 && !child.state.winner).slice(0, 4);
      const random = options.random ?? Math.random;
      best = reasonable[Math.min(reasonable.length - 1, Math.floor(random() * reasonable.length))]?.move ?? top.move;
    }
  }
  for (let depth = 2; depth <= maxDepth && roots.length; depth++) {
    try {
      checkBudget();
      const scored: Candidate[] = [];
      let alpha = -Infinity;
      for (const child of roots) {
        const score = minimax(child.state, depth - 1, alpha, Infinity, 1);
        scored.push({ ...child, score });
        alpha = Math.max(alpha, score);
      }
      scored.sort((a, b) => b.score - a.score);
      roots = scored;
      best = roots[0]?.move ?? best;
      completedDepth = depth;
      if ((roots[0]?.score ?? 0) > WIN / 2) break;
    } catch (error) {
      if (error !== stop) throw error;
      break; // Keep only the last fully completed iteration.
    }
  }
  return { move: best, depth: completedDepth, nodes, elapsedMs: performance.now() - start };
}