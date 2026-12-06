import { SIZE, isCorner, isThrone, samePos } from "@/game/board";
import type { GameState, Pos } from "@/game/types";
import { cn } from "@/lib/utils";
import { Piece } from "./Piece";
import type { MoveAnim } from "./useMoveAnimation";
import { useSkin } from "./skin";

interface Props {
  state: GameState;
  selected: Pos | null;
  targets: Pos[];
  onSquare: (p: Pos) => void;
  anim?: MoveAnim | null;
}

const FILES = "ABCDEFGHIJK";

export function TaflBoard({ state, selected, targets, onSquare, anim = null }: Props) {
  const lm = state.lastMove;
  const runes = useSkin() === "runes";
  return (
    <div className="relative rounded-lg p-[2.5%] sm:p-4" style={{ background: "var(--frame-surface)", boxShadow: "var(--shadow-board)" }}>
      {runes && <RuneFrame />}
      <div
        className="relative grid aspect-square w-[min(86vw,calc(100dvh-14rem),640px)] grid-cols-11 grid-rows-11 overflow-hidden rounded-sm border border-wood-dark"
        style={{ background: "var(--board-surface)" }}
        role="grid"
        aria-label="Tafl board"
      >
        {Array.from({ length: SIZE * SIZE }, (_, i) => {
          const p = { r: Math.floor(i / SIZE), c: i % SIZE };
          const piece = state.board[p.r]?.[p.c] ?? null;
          const isSel = !!selected && samePos(selected, p);
          const isTarget = targets.some((t) => samePos(t, p));
          const corner = isCorner(p);
          const throne = isThrone(p);
          const ghost = anim?.ghosts.find((g) => samePos(g.p, p));
          const wasCapture = anim?.phase === "capturing" && !!ghost;
          const hidden = !!anim && samePos(anim.to, p);
          const isLast = lm && (samePos(lm.from, p) || samePos(lm.to, p));
          const label = `${FILES[p.c]}${SIZE - p.r}${piece ? ` ${piece}` : ""}${corner ? " escape square" : ""}${throne ? " throne" : ""}`;
          return (
            <button
              key={i}
              type="button"
              aria-label={label}
              data-testid={`sq-${p.r}-${p.c}`}
              onClick={() => onSquare(p)}
              className={cn(
                "relative flex min-h-0 min-w-0 items-center justify-center border-[0.5px] border-wood-dark/50 outline-hidden focus-visible:ring-2 focus-visible:ring-gold",
                isLast && "bg-gold/15",
                isTarget && "cursor-pointer",
              )}
            >
              {runes && (corner || throne) ? (
                <span className={cn("absolute inset-[6%] border", corner ? "rounded-[2px] border-iron-edge bg-iron-deep/70" : "rounded-full border-bone/50 bg-wood-dark/40")}>
                  <svg viewBox="0 0 24 24" className="h-full w-full text-bone/55" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.2">
                    {corner ? (
                      <path d="M7 20V6l5-3 5 3v14M10 20v-7h4v7" />
                    ) : (
                      <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5.5" /><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" opacity="0.7" /></>
                    )}
                  </svg>
                </span>
              ) : (corner || throne) && (
                <span
                  className={cn(
                    "absolute inset-[6%] rounded-[3px] border-2",
                    corner ? "border-gold/80 bg-wood-dark/70" : "border-gold bg-ember/25",
                  )}
                >
                  <svg viewBox="0 0 24 24" className="h-full w-full text-gold/70" aria-hidden>
                    {corner ? (
                      <path d="M4 4L20 20M20 4L4 20" stroke="currentColor" strokeWidth="1.5" />
                    ) : (
                      <path d="M12 3v18M3 12h18M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1" />
                    )}
                  </svg>
                </span>
              )}
              {piece && !hidden && <Piece kind={piece} selected={isSel} animateIn={!isLast} />}
              {ghost && (
                <span className={cn("absolute inset-0 flex items-center justify-center", wasCapture && "animate-capture")}>
                  <Piece kind={ghost.kind} selected={false} animateIn={false} />
                </span>
              )}
              {wasCapture && ghost && (
                <span
                  aria-hidden
                  data-testid={ghost.kind === "king" ? "king-capture-effect" : "capture-effect"}
                  className={cn("capture-impact", ghost.kind === "king" && "capture-impact-king")}
                >
                  <span className="capture-flash" />
                  <span className="capture-sparks">{[0, 1, 2, 3].map(spark => <i key={spark} />)}</span>
                </span>
              )}
              {isTarget && (
                <span className={cn("pointer-events-none absolute h-[30%] w-[30%] rounded-full", runes ? "border-2 border-ember/90 bg-wood-dark/50 shadow-[0_0_5px_var(--ember)]" : "bg-gold/85 shadow-[0_0_8px_var(--gold)] ring-1 ring-wood-dark/60")} />
              )}
            </button>
          );
        })}
        {anim && (
          <span
            key={`${anim.from.r}-${anim.from.c}-${anim.to.r}-${anim.to.c}`}
            data-testid="moving-piece"
            className="animate-piece-travel pointer-events-none absolute z-10 flex items-center justify-center"
            style={{
              width: `${100 / SIZE}%`, height: `${100 / SIZE}%`,
              left: `${(anim.to.c * 100) / SIZE}%`, top: `${(anim.to.r * 100) / SIZE}%`,
              ["--dx" as string]: anim.from.c - anim.to.c, ["--dy" as string]: anim.from.r - anim.to.r,
            }}
          >
            <Piece kind={anim.piece} selected={false} animateIn={false} />
          </span>
        )}
      </div>
    </div>
  );
}

const RUNES = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ";
/** Decorative runic frame and iron corner plates (runes skin only). */
function RuneFrame() {
  const row = RUNES + RUNES;
  const strip = "pointer-events-none absolute overflow-hidden whitespace-nowrap text-center font-display leading-none tracking-[0.35em] text-bone/35 text-[min(1.6vw,10px)]";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className={cn(strip, "inset-x-[8%] top-[0.6%]")}>{row}</div>
      <div className={cn(strip, "inset-x-[8%] bottom-[0.6%] rotate-180")}>{row}</div>
      <div className={cn(strip, "left-[0.6%] inset-y-[8%] [writing-mode:vertical-rl]")}>{row}</div>
      <div className={cn(strip, "right-[0.6%] inset-y-[8%] [writing-mode:vertical-rl] rotate-180")}>{row}</div>
      {["left-0 top-0", "right-0 top-0 rotate-90", "right-0 bottom-0 rotate-180", "left-0 bottom-0 -rotate-90"].map((pos) => (
        <svg key={pos} viewBox="0 0 40 40" className={cn("absolute h-[9%] w-[9%]", pos)}>
          <path d="M2 2h30l-8 8H10v14l-8 8z" fill="var(--iron-deep)" stroke="var(--iron-edge)" strokeWidth="1.5" />
          <circle cx="8" cy="8" r="2.2" fill="var(--iron-edge)" /><circle cx="20" cy="6" r="1.4" fill="var(--iron-edge)" /><circle cx="6" cy="20" r="1.4" fill="var(--iron-edge)" />
        </svg>
      ))}
    </div>
  );
}
