import { createFileRoute, Link } from "@tanstack/react-router";
import { Crown, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { loadMatch } from "@/components/tafl/matchStorage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tafl — The Game of Kings | Arkana Crafts" },
      { name: "description", content: "Enter Arkana Crafts’ medieval TAFL hall for local two-player matches and games against the computer." },
      { property: "og:title", content: "Tafl — The Game of Kings | Arkana Crafts" },
      { property: "og:description", content: "Enter Arkana Crafts’ medieval TAFL hall for local two-player matches and games against the computer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MainMenu,
});

function MainMenu() {
  const [canContinue, setCanContinue] = useState(false);
  useEffect(() => { setCanContinue(loadMatch() !== null); }, []);
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-5xl flex-col items-center justify-center overflow-hidden px-5 py-10 text-center">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gold/40" aria-hidden />
      <div className="mb-7 flex h-24 w-24 items-center justify-center rounded-full border-2 border-gold/60 bg-card shadow-[0_0_45px_-12px_var(--gold)]">
        <Crown className="h-12 w-12 text-gold" strokeWidth={1.25} aria-hidden />
      </div>
      <p className="font-display text-xs uppercase tracking-[0.45em] text-muted-foreground">Arkana Crafts presents</p>
      <h1 className="mt-3 font-display text-6xl font-black tracking-[0.18em] text-gold sm:text-8xl">TAFL</h1>
      <p className="mt-2 font-display text-sm uppercase tracking-[0.32em] text-foreground sm:text-base">The Game of Kings</p>
      <div className="my-7 flex w-full max-w-sm items-center gap-4" aria-hidden>
        <span className="h-px flex-1 bg-gold/40" /><span className="text-xl text-gold">ᛟ</span><span className="h-px flex-1 bg-gold/40" />
      </div>
      <p className="max-w-lg text-lg italic leading-relaxed text-muted-foreground">Command the attackers. Guard the king. Prepare your board and let the ancient contest begin.</p>
      <div className="mt-9 flex w-full max-w-xs flex-col gap-3">
        {canContinue && (
          <Button asChild size="lg" className="w-full rounded-md border border-gold bg-gold font-display text-sm font-bold uppercase tracking-widest text-primary-foreground hover:bg-gold/85">
            <Link to="/play"><RotateCcw className="mr-2" />Continue match</Link>
          </Button>
        )}
        <Button asChild size="lg" variant={canContinue ? "outline" : "default"} className={canContinue ? "w-full rounded-md border-gold/60 bg-secondary font-display text-sm font-bold uppercase tracking-widest text-gold hover:bg-gold hover:text-primary-foreground" : "w-full rounded-md border border-gold bg-gold font-display text-sm font-bold uppercase tracking-widest text-primary-foreground hover:bg-gold/85"}>
          <Link to="/new-game"><Play className="mr-2" />New Game</Link>
        </Button>
      </div>
      <p className="mt-8 text-sm text-muted-foreground">Local two-player · Play against AI · Three difficulties</p>
    </main>
  );
}
