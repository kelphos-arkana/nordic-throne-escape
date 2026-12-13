import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMatch, type MatchSetup } from "@/components/tafl/match";
import { loadMatch, saveMatch } from "@/components/tafl/matchStorage";
import { SKINS } from "@/components/tafl/skin";
import { applyMove, newGame } from "@/game/engine";

const local: MatchSetup = { mode: "two-player", difficulty: "normal" };

describe("new match configuration", () => {
  it.each([
    [0, "attacker", "defender"],
    [0.999, "defender", "attacker"],
  ])("assigns opposite local sides from one random draw (%f)", (draw, playerOne, playerTwo) => {
    const random = vi.fn().mockReturnValue(draw);
    const match = createMatch(local, random);
    expect(match.localSides).toEqual({ playerOne, playerTwo });
    expect(random).toHaveBeenCalledTimes(2);
  });

  it.each([
    [0, "attacker", "defender"],
    [0.999, "defender", "attacker"],
  ])("assigns the AI opposite the human (%f)", (draw, humanSide, computerSide) => {
    const match = createMatch({ mode: "computer", difficulty: "hard" }, () => draw);
    expect(match.options.humanSide).toBe(humanSide);
    expect(match.options.mode).toBe("computer");
    expect(match.options.difficulty).toBe("hard");
    expect(computerSide).not.toBe(humanSide);
  });

  it("selects the first and last registered skins at the random range boundaries", () => {
    expect(createMatch(local, vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(0)).skin).toBe(SKINS[0]?.id);
    expect(createMatch(local, vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(0.999)).skin).toBe(SKINS.at(-1)?.id);
  });


  it("uses an explicitly selected skin instead of randomizing it", () => {
    const match = createMatch({ ...local, skinChoice: "runes" }, vi.fn(() => 0));
    expect(match.skin).toBe("runes");
    expect(match.skinChoice).toBe("runes");
  });

  it.each(["easy", "normal", "hard"] as const)("preserves the selected %s AI difficulty", (difficulty) => {
    expect(createMatch({ mode: "computer", difficulty }, () => 0).options.difficulty).toBe(difficulty);
  });

  it("creates a fresh board and fresh configuration for each genuinely new match", () => {
    const first = createMatch(local, () => 0);
    first.state = applyMove(first.state, { r: 0, c: 3 }, { r: 2, c: 3 });
    const second = createMatch(local, () => 0.999);
    expect(second.state).toEqual(newGame());
    expect(second.localSides).not.toEqual(first.localSides);
    expect(second.skin).not.toBe(first.skin);
  });
});

describe("saved current match", () => {
  beforeEach(() => localStorage.clear());

  it("restores the exact sides, skin, difficulty, and board after refresh", () => {
    const match = createMatch({ mode: "computer", difficulty: "hard" }, () => 0.999);
    match.state = applyMove(match.state, { r: 0, c: 3 }, { r: 2, c: 3 });
    saveMatch(match);
    expect(loadMatch()).toEqual(match);
    expect(loadMatch()).toEqual(match);
  });

  it("rejects an unavailable saved skin instead of changing the match appearance", () => {
    const match = createMatch(local, () => 0);
    saveMatch(match);
    const raw = localStorage.getItem("tafl-current-match-v1");
    if (!raw) throw new Error("Missing saved match");
    localStorage.setItem("tafl-current-match-v1", raw.replace('"skin":"classic"', '"skin":"unfinished"'));
    expect(loadMatch()).toBeNull();
  });
});
