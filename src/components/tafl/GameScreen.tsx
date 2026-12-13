import { Link } from "@tanstack/react-router";
import { Home, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { isComputerTurn } from "@/game/ai";
import { cellAt, samePos } from "@/game/board";
import { applyMove } from "@/game/engine";
import { legalMoves } from "@/game/moves";
import { sideOf, type GameState, type Pos, type Side } from "@/game/types";
import { cn } from "@/lib/utils";
import { AudioControls } from "./AudioControls";
import { CapturedHolder } from "./CapturedHolder";
import { continueSeries, createMatch, oppositeSide, restartRound, type SavedMatch } from "./match";
import { SeriesResult, SeriesScoreboard } from "./SeriesPresentation";
import { TaflBoard } from "./TaflBoard";
import { SkinContext } from "./skin";
import { DEFAULT_AUDIO_PREFERENCES, loadAudioPreferences, saveAudioPreferences, sounds, stopAmbientAudio, unlockAudio, type AudioPreferences } from "./sound";
import { useComputerTurn } from "./useComputerTurn";
import { useMoveAnimation, useVictoryPresentation } from "./useMoveAnimation";

const NAMES: Record<Side, string> = { attacker: "Black Attackers", defender: "White Defenders" };
const REASONS = {
  "king-escaped": "The King has escaped to a corner.",
  "king-captured": "The King has been captured.",
  "no-moves": "The opponent has no moves left.",
} as const;

interface Props {
  match: SavedMatch;
  onChange: Dispatch<SetStateAction<SavedMatch>>;
}

export function GameScreen({ match, onChange }: Props) {
  const { options, skin, localSides } = match;
  const state = match.state;
  const [selected, setSelected] = useState<Pos | null>(null);
  const [audio, setAudio] = useState<AudioPreferences>(DEFAULT_AUDIO_PREFERENCES);
  const audioRef = useRef(audio);
  audioRef.current = audio;
  useEffect(() => {
    setAudio(loadAudioPreferences());
    return () => stopAmbientAudio();
  }, []);
  const setState = useCallback<Dispatch<SetStateAction<GameState>>>((action) => {
    onChange(current => {
      const next = typeof action === "function" ? action(current.state) : action;
      return next === current.state ? current : { ...current, state: next };
    });
  }, [onChange]);
  const { anim, captured, busy: animating } = useMoveAnimation(state, {
    onLand: () => audioRef.current.master && audioRef.current.effects && sounds.move(),
    onCapture: pieces => audioRef.current.master && audioRef.current.effects && sounds.capture(pieces.includes("king")),
  });
  const displayTurn = anim ? sideOf(anim.piece) : state.turn;
  const showWinner = useVictoryPresentation(state, animating);
  useEffect(() => {
    if (showWinner && audioRef.current.master && audioRef.current.effects) sounds.victory();
  }, [showWinner]);
  const { thinking, notice } = useComputerTurn(state, setState, options, animating);
  const lost = { attacker: captured.filter((k) => k === "attacker").length, defender: captured.filter((k) => k !== "attacker").length };

  function changeAudio(next: AudioPreferences) {
    setAudio(next);
    saveAudioPreferences(next);
    unlockAudio(next);
  }
  const targets = selected ? legalMoves(state.board, selected) : [];

  function onSquare(p: Pos) {
    unlockAudio(audioRef.current);
    if (state.winner || animating || isComputerTurn(state, options)) return;
    const piece = cellAt(state.board, p);
    if (selected && samePos(selected, p)) return setSelected(null);
    if (piece && sideOf(piece) === state.turn) return setSelected(p);
    if (selected && targets.some((t) => samePos(t, p))) {
      setState(applyMove(state, selected, p));
      setSelected(null);
    }
  }

  const assignment = options.mode === "computer"
    ? `You: ${NAMES[options.humanSide]} · Computer: ${NAMES[oppositeSide(options.humanSide)]}`
    : `Player 1: ${NAMES[localSides.playerOne]} · Player 2: ${NAMES[localSides.playerTwo]}`;
  const runes = skin === "runes";
  const forest = skin === "forest";
  return (
    <SkinContext.Provider value={skin}>
      <main data-skin={skin} className={cn(runes && "skin-runes", forest && "skin-forest", "mx-auto flex min-h-dvh max-w-6xl flex-col items-center gap-4 px-3 py-4 sm:gap-6 sm:py-8")}>
        <header className="flex w-full max-w-[680px] items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-black tracking-[0.2em] text-gold sm:text-4xl">TAFL</h1>
            <p className="truncate text-sm italic text-muted-foreground">The Game of Kings · Arkana Crafts</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {match.series?.status === "playing" && <Button variant="ghost" size="icon" title="Restart current round" aria-label="Restart current round" onClick={() => { setSelected(null); onChange(restartRound); }}><RotateCcw /></Button>}
            <Button asChild variant="ghost" size="icon" className="border border-gold/40 text-gold hover:bg-secondary hover:text-gold">
              <Link to="/" aria-label="Main menu" title="Main menu"><Home /></Link>
            </Button>
            <AudioControls preferences={audio} onChange={changeAudio} />
            <Button asChild className="shrink-0 rounded-md border border-gold/60 bg-secondary px-3 py-2 font-display text-xs font-bold uppercase tracking-widest text-gold transition-colors hover:bg-gold hover:text-primary-foreground sm:px-4">
              <Link to="/new-game">New game</Link>
            </Button>
          </div>
        </header>

        <p className="max-w-[680px] text-center font-display text-xs leading-relaxed tracking-wide text-gold" data-testid="match-assignment">{assignment}</p>
        {match.series && <SeriesScoreboard match={match} />}
        <div className="flex w-full max-w-[680px] items-stretch gap-2 font-display text-xs sm:text-sm">
          {(["attacker", "defender"] as const).map((side) => {
            const active = !showWinner && displayTurn === side;
            const playerLabel = options.mode === "computer"
              ? options.humanSide === side ? "You" : `Computer · ${options.difficulty}`
              : localSides.playerOne === side ? "Player 1" : "Player 2";
            return (
              <div
                key={side}
                className={cn(
                  "flex min-w-0 flex-1 items-center gap-2 rounded-md border px-3 py-2 transition-all",
                  active ? "border-gold bg-card text-foreground shadow-[0_0_14px_-4px_var(--gold)]" : "border-border/50 text-muted-foreground",
                )}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full"
                  style={{ background: side === "attacker" ? "var(--piece-dark)" : "var(--piece-light)", boxShadow: "var(--shadow-piece)" }}
                />
                <span className="min-w-0 flex-1 font-bold tracking-wide">{NAMES[side]}<span className="block font-body text-xs font-normal tracking-normal">{playerLabel}</span></span>
                <span className="shrink-0 tabular-nums opacity-80" title="Pieces lost">−{lost[side]}</span>
              </div>
            );
          })}
        </div>

        <p className="min-h-5 text-center text-sm italic text-muted-foreground" aria-live="polite">
          {animating ? `${NAMES[displayTurn]} moving...` : state.winner ? "" : thinking ? "Computer thinking..." : `${NAMES[state.turn]} to move${options.mode === "computer" && state.turn === options.humanSide ? " · Your turn" : ""}`}
        </p>
        {notice && <p role="status" className="max-w-[680px] text-center text-sm text-muted-foreground">{notice}</p>}

        {showWinner && match.series ? (
          <SeriesResult match={match} onContinue={() => onChange(current => continueSeries(current))} onReplay={() => onChange(current => createMatch({ mode: current.options.mode, difficulty: current.options.difficulty, format: "best-of-three" }))} />
        ) : <div className="flex w-full flex-col items-center gap-3 lg:flex-row lg:items-start lg:justify-center" onPointerDown={() => unlockAudio(audio)}>
          <CapturedHolder side="attacker" pieces={captured} className="w-full max-w-[680px] lg:mt-4 lg:w-36" />
          <div className="relative">
            <TaflBoard state={state} selected={selected} targets={targets} onSquare={onSquare} anim={anim} />
            {showWinner && (
              <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/70 p-4 backdrop-blur-xs">
                {runes ? (
                  <div
                    role="dialog"
                    aria-label="Game over"
                    className={cn("max-w-sm rounded-sm border-[3px] px-8 py-6 text-center shadow-2xl", state.winner === "defender" ? "border-wood-dark text-wood-dark" : "border-iron-edge text-bone")}
                    style={{ background: state.winner === "defender" ? "linear-gradient(180deg, oklch(0.9 0.02 85), oklch(0.78 0.03 80))" : "var(--frame-surface)", outline: "1px solid var(--iron-edge)", outlineOffset: "-8px" }}
                  >
                    <p className="font-display text-xs tracking-[0.5em] opacity-70" aria-hidden>ᚠ ᚱ ᛟ ᛏ ᛉ</p>
                    <h2 className="mt-3 font-display text-2xl font-black tracking-widest">{state.winner === "defender" ? "THE KING HAS ESCAPED" : "THE KING HAS FALLEN"}</h2>
                    <p className="mt-2 italic">{state.winner && NAMES[state.winner]} win · {state.winReason ? REASONS[state.winReason] : ""}</p>
                    <Button asChild className="mt-5 rounded-sm border border-iron-edge bg-iron-deep px-5 py-2 font-display text-xs font-bold uppercase tracking-widest text-bone hover:bg-wood-dark">
                      <Link to="/new-game">Play again</Link>
                    </Button>
                    <p className="mt-3 font-display text-xs tracking-[0.5em] opacity-70" aria-hidden>ᛞ ᛒ ᛗ ᛚ ᛜ</p>
                  </div>
                ) : (
                  <div role="dialog" aria-label="Game over" className="max-w-sm rounded-md border-2 border-gold px-8 py-6 text-center text-wood-dark shadow-2xl" style={{ background: "var(--parchment)" }}>
                    <p className="font-display text-xs uppercase tracking-[0.3em]">Victory</p>
                    <h2 className="mt-2 font-display text-2xl font-black">{state.winner && NAMES[state.winner]} win</h2>
                    <p className="mt-2 italic">{state.winReason ? REASONS[state.winReason] : ""}</p>
                    <Button asChild className="mt-5 rounded-md bg-wood-dark px-5 py-2 font-display text-xs font-bold uppercase tracking-widest text-parchment hover:bg-iron">
                      <Link to="/new-game">Play again</Link>
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
          <CapturedHolder side="defender" pieces={captured} className="w-full max-w-[680px] lg:mt-4 lg:w-36" />
        </div>}

        <details className="w-full max-w-[680px] rounded-md border border-border/50 px-4 py-2 text-sm text-muted-foreground">
          <summary className="cursor-pointer font-display text-xs uppercase tracking-widest text-gold">How to play</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Black moves first. All pieces move like a rook, any distance in a straight line, never jumping.</li>
            <li>Only the King may stand on the throne or the four corner escape squares.</li>
            <li>Trap an enemy between two of your pieces (or your piece and a corner) to capture it.</li>
            <li>White wins if the King reaches a corner. Black wins by trapping the King.</li>
          </ul>
        </details>
      </main>
    </SkinContext.Provider>
  );
}
