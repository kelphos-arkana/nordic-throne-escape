import { SIZE } from "@/game/board";
import type { SavedMatch } from "./match";
import { SKINS } from "./skin";
import { isSeriesState, sideForRound } from "./series";

const STORAGE_KEY = "tafl-current-match-v1";
const cells = new Set<unknown>(["attacker", "defender", "king", null]);
const sides = new Set<unknown>(["attacker", "defender"]);
const reasons = new Set<unknown>(["king-escaped", "king-captured", "no-moves", null]);

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function position(value: unknown): boolean {
  if (!record(value)) return false;
  const r = value["r"];
  const c = value["c"];
  return Number.isInteger(r) && Number.isInteger(c)
    && (r as number) >= 0 && (r as number) < SIZE
    && (c as number) >= 0 && (c as number) < SIZE;
}

function validState(value: unknown): boolean {
  if (!record(value)) return false;
  const board = value["board"];
  if (!Array.isArray(board) || board.length !== SIZE) return false;
  if (!board.every(row => Array.isArray(row) && row.length === SIZE && row.every(cell => cells.has(cell)))) return false;
  if (!sides.has(value["turn"]) || (!sides.has(value["winner"]) && value["winner"] !== null) || !reasons.has(value["winReason"])) return false;
  const captured = value["captured"];
  if (!record(captured) || typeof captured["attacker"] !== "number" || typeof captured["defender"] !== "number") return false;
  const lastMove = value["lastMove"];
  if (lastMove === null) return true;
  return record(lastMove) && position(lastMove["from"]) && position(lastMove["to"])
    && Array.isArray(lastMove["captures"]) && lastMove["captures"].every(position);
}

function validMatch(value: unknown): value is SavedMatch {
  if (!record(value)) return false;
  const options = value["options"];
  const localSides = value["localSides"];
  if (!record(options) || !record(localSides)) return false;
  if (!(options["mode"] === "two-player" || options["mode"] === "computer")) return false;
  if (!sides.has(options["humanSide"]) || !["easy", "normal", "hard"].includes(options["difficulty"] as string)) return false;
  if (!sides.has(localSides["playerOne"]) || !sides.has(localSides["playerTwo"]) || localSides["playerOne"] === localSides["playerTwo"]) return false;
  if (!SKINS.some(skin => skin.id === value["skin"])) return false;
  if (value["skinChoice"] !== undefined && value["skinChoice"] !== "random" && !SKINS.some(skin => skin.id === value["skinChoice"])) return false;
  if (value["skinChoice"] !== undefined && value["skinChoice"] !== "random" && value["skin"] !== value["skinChoice"]) return false;
  if (value["format"] !== undefined && value["format"] !== "single" && value["format"] !== "best-of-three") return false;
  if (value["format"] === "best-of-three") {
    const series = value["series"];
    if (!isSeriesState(series)) return false;
    if (localSides["playerOne"] !== sideForRound(series) || options["humanSide"] !== sideForRound(series)) return false;
    const state = value["state"];
    if (!record(state)) return false;
    if (series.status !== "playing" && state["winner"] !== series.results.at(-1)?.side) return false;
  } else if (value["series"] !== undefined) return false;
  return validState(value["state"]);
}

export function loadMatch(): SavedMatch | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return validMatch(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveMatch(match: SavedMatch): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(match)); } catch { /* Storage may be unavailable in private browsing. */ }
}

export function clearMatch(): void {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* Storage may be unavailable. */ }
}
