import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Bot, Dices, Play, Shuffle, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Difficulty, GameOptions } from "@/game/ai";
import { createMatch } from "@/components/tafl/match";
import { saveMatch } from "@/components/tafl/matchStorage";
import { SKINS, type SkinId } from "@/components/tafl/skin";
import { cn } from "@/lib/utils";
import type { MatchFormat } from "@/components/tafl/series";

export const Route = createFileRoute("/new-game")({
  head: () => ({
    meta: [
      { title: "Prepare a New Match — TAFL | Arkana Crafts" },
      { name: "description", content: "Choose local play or the computer, set AI difficulty, and begin a TAFL match with random sides and board skin." },
      { property: "og:title", content: "Prepare a New Match — TAFL | Arkana Crafts" },
      { property: "og:description", content: "Choose local play or the computer, set AI difficulty, and begin a TAFL match with random sides and board skin." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewGameSetup,
});

function NewGameSetup() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<GameOptions["mode"]>("two-player");
  const [difficulty, setDifficulty] = useState<Difficulty>("normal");
  const [format, setFormat] = useState<MatchFormat>("single");
  const [skinChoice, setSkinChoice] = useState<SkinId | "random">("random");

  function startGame() {
    const match = createMatch({ mode, difficulty, format, skinChoice });
    saveMatch(match);
    void navigate({ to: "/play" });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-5 sm:px-6 sm:py-8">
      <div className="flex items-center justify-between gap-4">
        <Button asChild variant="ghost" className="border border-gold/40 px-3 font-display text-xs uppercase tracking-widest text-gold hover:bg-secondary hover:text-gold">
          <Link to="/"><ArrowLeft className="mr-2" />Back</Link>
        </Button>
        <p className="font-display text-xs uppercase tracking-[0.25em] text-muted-foreground">Arkana Crafts</p>
      </div>
      <header className="mb-6 mt-7 text-center">
        <p className="font-display text-xs uppercase tracking-[0.35em] text-gold">Prepare the board</p>
        <h1 className="mt-2 font-display text-3xl font-black tracking-wider text-foreground sm:text-4xl">New Game</h1>
        <p className="mt-2 italic text-muted-foreground">Every match begins with a fresh fate.</p>
      </header>

      <div className="space-y-5 rounded-lg border border-gold/35 bg-card/70 p-4 shadow-[0_20px_50px_-25px_var(--gold)] sm:p-6">
        <fieldset>
          <legend className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-gold">Match format</legend>
          <RadioGroup aria-label="Match format" value={format} onValueChange={value => setFormat(value === "best-of-three" ? value : "single")} className="grid grid-cols-2 gap-3">
            {([{ value: "single", label: "Single Match" }, { value: "best-of-three", label: "Best of Three" }] as const).map(item => (
              <label key={item.value} className={cn("flex min-w-0 cursor-pointer items-center gap-3 rounded-md border p-3 font-display text-sm", format === item.value ? "border-gold bg-secondary text-gold" : "border-border/60")}>
                <RadioGroupItem value={item.value} /><span>{item.label}</span>
              </label>
            ))}
          </RadioGroup>
          {format === "best-of-three" && <p className="mt-2 text-sm text-muted-foreground">Win two out of three matches to win the series.</p>}
        </fieldset>
        <fieldset>
          <legend className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-gold">Game mode</legend>
          <RadioGroup aria-label="Game mode" value={mode} onValueChange={value => setMode(value === "computer" ? "computer" : "two-player")} className="grid gap-3 sm:grid-cols-2">
            <label className={cn("flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors", mode === "two-player" ? "border-gold bg-secondary" : "border-border/60 hover:border-gold/50")}>
              <RadioGroupItem value="two-player" className="mt-1" />
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden />
              <span><span className="block font-display font-bold">Local</span><span className="mt-1 block text-sm text-muted-foreground">Two players share this device and take turns on one board.</span></span>
            </label>
            <label className={cn("flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors", mode === "computer" ? "border-gold bg-secondary" : "border-border/60 hover:border-gold/50")}>
              <RadioGroupItem value="computer" className="mt-1" />
              <Bot className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden />
              <span><span className="block font-display font-bold">Play Against AI</span><span className="mt-1 block text-sm text-muted-foreground">Face the existing computer opponent on your own.</span></span>
            </label>
          </RadioGroup>
        </fieldset>

        {mode === "computer" && (
          <fieldset className="border-t border-border/50 pt-5">
            <legend className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-gold">AI difficulty</legend>
            <RadioGroup aria-label="AI difficulty" value={difficulty} onValueChange={value => setDifficulty(value === "easy" || value === "hard" ? value : "normal")} className="grid grid-cols-3 gap-2">
              {(["easy", "normal", "hard"] as const).map(level => (
                <label key={level} className={cn("flex cursor-pointer items-center justify-center gap-2 rounded-md border px-2 py-3 font-display text-sm capitalize", difficulty === level ? "border-gold bg-secondary text-gold" : "border-border/60")}>
                  <RadioGroupItem value={level} />{level}
                </label>
              ))}
            </RadioGroup>
          </fieldset>
        )}

        <div className="grid gap-5 border-t border-border/50 pt-5 sm:grid-cols-2">
          <fieldset>
            <legend className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-gold">Player sides</legend>
            <RadioGroup aria-label="Player side assignment" value="random">
              <div className="flex items-center gap-3 rounded-md border border-gold/50 bg-secondary/60 p-3">
                <RadioGroupItem value="random" />
                <Dices className="h-5 w-5 text-gold" aria-hidden />
                <label className="font-display text-sm">Random assignment</label>
              </div>
            </RadioGroup>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{mode === "computer" ? "You will be assigned Black or White; the AI receives the other side." : "Player 1 and Player 2 receive opposite sides."}</p>
          </fieldset>
          <fieldset>
            <legend className="mb-3 font-display text-sm font-bold uppercase tracking-widest text-gold">Board skin</legend>
            <RadioGroup aria-label="Board skin selection" value={skinChoice} onValueChange={value => setSkinChoice(value === "random" ? "random" : SKINS.some(skin => skin.id === value) ? value as SkinId : "random")} className="space-y-2">
              <label className={cn("flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors", skinChoice === "random" ? "border-gold bg-secondary text-gold" : "border-border/60 hover:border-gold/50")}>
                <RadioGroupItem value="random" />
                <Shuffle className="h-5 w-5 text-gold" aria-hidden />
                <span className="font-display text-sm">Random skin</span>
              </label>
              {SKINS.map(skin => (
                <label key={skin.id} className={cn("flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors", skinChoice === skin.id ? "border-gold bg-secondary text-gold" : "border-border/60 hover:border-gold/50")}>
                  <RadioGroupItem value={skin.id} />
                  <span className="font-display text-sm">{skin.name}</span>
                </label>
              ))}
            </RadioGroup>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{skinChoice === "random" ? (format === "best-of-three" ? "A different random skin is chosen for each round." : "A random skin is chosen for this match.") : (format === "best-of-three" ? "This skin will be used for all three rounds." : "This skin will remain for the entire match.")}</p>
          </fieldset>
        </div>
      </div>

      <Button onClick={startGame} size="lg" className="mt-6 w-full rounded-md border border-gold bg-gold py-6 font-display text-base font-black uppercase tracking-[0.2em] text-primary-foreground shadow-[0_8px_30px_-12px_var(--gold)] hover:bg-gold/85">
        <Play className="mr-2" />Start Game
      </Button>
      <p className="mt-3 text-center text-sm italic text-muted-foreground">{format === "best-of-three" ? "Players swap sides after each round. Wins follow the player." : "Sides and skin stay fixed for the whole match."}</p>
    </main>
  );
}
