import type { PieceKind, Side } from "@/game/types";
import { sideOf } from "@/game/types";
import { cn } from "@/lib/utils";
import { Piece } from "./Piece";

const LABEL: Record<Side, string> = { attacker: "Black Attackers captured", defender: "White Defenders captured" };

export function CapturedHolder({ side, pieces, className }: { side: Side; pieces: PieceKind[]; className?: string }) {
  const own = pieces.filter((k) => sideOf(k) === side);
  return (
    <section
      aria-label={LABEL[side]}
      data-testid={`holder-${side}`}
      className={cn("flex flex-col gap-1.5 rounded-md border border-wood-dark p-2 holder-frame shadow-inner", className)}
      style={{ background: "var(--frame-surface)" }}
    >
      <h3 className="font-display text-[0.6rem] font-bold uppercase tracking-widest text-gold">{LABEL[side]}</h3>
      <div className="flex min-h-6 flex-wrap content-start gap-0.5 rounded-sm bg-wood-dark/60 p-1 lg:min-h-24">
        {own.map((k, i) => (
          <span key={i} className="flex h-6 w-6 items-center justify-center" aria-hidden>
            <Piece kind={k} selected={false} />
          </span>
        ))}
      </div>
      <p className="text-xs text-muted-foreground" data-testid={`holder-${side}-count`}>{own.length} captured</p>
    </section>
  );
}
