import { describe, expect, it } from "vitest";
import { createMatch } from "@/components/tafl/match";
import { createSeries, sideForRound } from "@/components/tafl/series";

describe("series setup", () => {
  it("keeps Single Match as the default without a series", () => {
    const match = createMatch({ mode: "two-player", difficulty: "normal" }, () => 0);
    expect(match.format).toBe("single");
    expect(match.series).toBeUndefined();
  });

  it.each(["two-player", "computer"] as const)("creates round one with zero scores in %s mode", mode => {
    const match = createMatch({ mode, difficulty: "hard", format: "best-of-three" }, () => 0.9);
    expect(match.series).toEqual(createSeries("defender"));
    expect(match.options.difficulty).toBe("hard");
    expect(match.localSides).toEqual({ playerOne: "defender", playerTwo: "attacker" });
  });

  it.each(["attacker", "defender"] as const)("alternates from initial %s assignment without rerandomizing", side => {
    const series = createSeries(side);
    const other = side === "attacker" ? "defender" : "attacker";
    expect(sideForRound(series)).toBe(side);
    expect(sideForRound({ ...series, round: 2 })).toBe(other);
    expect(sideForRound({ ...series, round: 3 })).toBe(side);
  });
});