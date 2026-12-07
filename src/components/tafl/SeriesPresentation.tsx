import { Link } from "@tanstack/react-router";
import { ArrowRight, Home, RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SavedMatch } from "./match";
import { clearMatch } from "./matchStorage";
import { playerScores, type PlayerId } from "./series";
import { cn } from "@/lib/utils";

export function playerName(match: SavedMatch, player: PlayerId): string {
  return match.options.mode === "computer"
    ? player === "player-one" ? "You" : "Computer"
    : player === "player-one" ? "Player 1" : "Player 2";
}

export function SeriesScoreboard({ match }: { match: SavedMatch }) {
  const series = match.series;
  if (!series) return null;
  const scores = playerScores(series);
  return (
    <section aria-label="Series scoreboard" className="w-full max-w-[680px] border-y border-gold/40 py-2 text-center">
      <p className="font-display text-xs uppercase tracking-widest text-gold">Best of Three · Round {series.round} / 3</p>
      <p className="mt-1 font-display text-sm text-foreground">{playerName(match, "player-one")} <strong className="tabular-nums text-gold">{scores["player-one"]} – {scores["player-two"]}</strong> {playerName(match, "player-two")}</p>
      <p className="mt-1 text-xs text-muted-foreground">Black victories: {series.victories.attacker} · White victories: {series.victories.defender}</p>
    </section>
  );
}

export function SeriesResult({ match, onContinue, onReplay }: { match: SavedMatch; onContinue: () => void; onReplay: () => void }) {
  const series = match.series;
  const result = series?.results.at(-1);
  if (!series || !result) return null;
  const finished = series.status === "finished";
  const winner = finished ? series.winner : result.player;
  const runes = match.skin === "runes";
  const scores = playerScores(series);
  return (
    <section role="region" aria-label={finished ? "Series victory" : "Round result"} aria-live="polite" className={cn("w-full max-w-[680px] border-y-2 py-8 text-center sm:py-10", runes ? "border-iron-edge" : "border-gold/60")}>
      <Trophy className="mx-auto h-10 w-10 text-gold" aria-hidden />
      <p className="mt-4 font-display text-xs uppercase tracking-[0.2em] text-gold">{finished ? "Series victory" : `Round ${series.round} complete`}</p>
      <h2 className="mt-3 font-display text-2xl font-black text-foreground sm:text-3xl">{winner && playerName(match, winner)} {winner === "player-one" && match.options.mode === "computer" ? "win" : "wins"}{finished ? " the series" : " the round"}</h2>
      <p className="mt-2 font-display text-sm text-gold">{match.state.winReason === "no-moves" ? "THE OPPONENT HAS NO MOVES LEFT" : result.side === "defender" ? "THE KING HAS ESCAPED" : "THE KING HAS FALLEN"}</p>
      <p className="mt-4 font-display text-lg text-foreground">{playerName(match, "player-one")} {scores["player-one"]} – {scores["player-two"]} {playerName(match, "player-two")}</p>
      <ol className="mx-auto my-5 max-w-sm divide-y divide-border/50 px-3 text-sm">
        {series.results.map(round => <li key={round.round} className="flex flex-wrap justify-between gap-2 py-2"><span className="text-muted-foreground">Round {round.round}</span><span className="text-foreground">{playerName(match, round.player)} · {round.side === "attacker" ? "Black" : "White"}</span></li>)}
      </ol>
      <div className="mx-auto flex max-w-sm flex-col justify-center gap-3 px-3 sm:flex-row">
        {finished ? <Button onClick={onReplay} className="font-display"><RotateCcw />Play Again</Button> : <Button onClick={onContinue} className="font-display"><ArrowRight />Continue</Button>}
        <Button asChild variant="outline" className="font-display"><Link to="/" onClick={clearMatch}><Home />Return to Main Menu</Link></Button>
      </div>
    </section>
  );
}