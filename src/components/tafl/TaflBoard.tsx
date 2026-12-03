import { SIZE, isCorner, isThrone, samePos } from "@/game/board";
import type { GameState, Pos } from "@/game/types";
import { cn } from "@/lib/utils";
import { Piece } from "./Piece";
import type { MoveAnim } from "./useMoveAnimation";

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
  return (
    <div className="rounded-lg p-[2.5%] sm:p-4" style={{ background: "var(--frame-surface)", boxShadow: "var(--shadow-board)" }}>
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
              {(corner || throne) && (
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
              {wasCapture && <span className="animate-capture absolute inset-[15%] rounded-full bg-ember/60" />}
              {piece && !hidden && <Piece kind={piece} selected={isSel} />}
              {ghost && (
                <span className={cn("absolute inset-0 flex items-center justify-center", wasCapture && "animate-capture")}>
                  <Piece kind={ghost.kind} selected={false} />
                </span>
              )}
              {isTarget && (
                <span className="pointer-events-none absolute h-[30%] w-[30%] rounded-full bg-gold/85 shadow-[0_0_8px_var(--gold)] ring-1 ring-wood-dark/60" />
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
            <Piece kind={anim.piece} selected={false} />
          </span>
        )}
      </div>
    </div>
  );
}
