import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { GameScreen } from "@/components/tafl/GameScreen";
import { finishRound, type SavedMatch } from "@/components/tafl/match";
import { loadMatch, saveMatch } from "@/components/tafl/matchStorage";

export const Route = createFileRoute("/play")({
  head: () => ({
    meta: [
      { title: "Your TAFL Match — Arkana Crafts" },
      { name: "description", content: "Play your saved TAFL match with fixed player sides and board skin, smooth animations, and the existing computer opponent." },
      { property: "og:title", content: "Your TAFL Match — Arkana Crafts" },
      { property: "og:description", content: "Play your saved TAFL match with fixed player sides and board skin, smooth animations, and the existing computer opponent." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayRoute,
});

function PlayRoute() {
  const navigate = useNavigate();
  const [match, setMatch] = useState<SavedMatch | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const saved = loadMatch();
    if (saved) setMatch(finishRound(saved));
    else void navigate({ to: "/new-game", replace: true });
    setLoaded(true);
  }, [navigate]);
  useEffect(() => { if (match) saveMatch(match); }, [match]);
  const onChange = useCallback<Dispatch<SetStateAction<SavedMatch>>>((action) => {
    setMatch(current => current ? finishRound(typeof action === "function" ? action(current) : action) : current);
  }, []);

  if (!loaded || !match) return <main className="flex min-h-dvh items-center justify-center font-display text-sm uppercase tracking-widest text-gold">Preparing the board…</main>;
  return <GameScreen key={match.series?.round ?? "single"} match={match} onChange={onChange} />;
}
