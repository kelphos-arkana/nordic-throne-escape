import type { PieceKind } from "@/game/types";
import { cn } from "@/lib/utils";
import { useSkin } from "./skin";

export function Piece({ kind, selected, animateIn = true }: { kind: PieceKind; selected: boolean; animateIn?: boolean }) {
  const skin = useSkin();
  const forest = skin === "forest";
  const bg = kind === "attacker" ? "var(--piece-dark)" : kind === "king" ? "var(--piece-king)" : "var(--piece-light)";
  return (
    <span
      className={cn(
        "relative flex aspect-square items-center justify-center transition-transform duration-150",
        forest ? (kind === "attacker" ? "w-[78%] rounded-full" : kind === "king" ? "w-[88%] [clip-path:polygon(50%_0%,100%_50%,50%_100%,0%_50%)]" : "w-[78%] [clip-path:polygon(50%_0%,100%_50%,50%_100%,0%_50%)]") : "rounded-full",
        !forest && skin === "runes" && kind === "king" ? "w-[86%]" : !forest ? "w-[78%]" : "",
        animateIn && "animate-piece-in",
        selected && "-translate-y-[6%] scale-110 ring-2 ring-gold",
      )}
      style={{ background: bg, boxShadow: "var(--shadow-piece)" }}
    >
      {forest ? <ForestMark kind={kind} /> : (
        <>
          <span className={cn("absolute inset-[18%] rounded-full border", kind === "attacker" ? "border-gold/40" : "border-wood-dark/30")} />
          {skin === "runes" ? <RuneMark kind={kind} /> : kind === "king" && (
            <svg viewBox="0 0 24 24" className="relative w-[58%] text-wood-dark" aria-hidden>
              <path fill="currentColor" d="M3 8l4 3 5-7 5 7 4-3-2 11H5z" />
              <rect x="5" y="20" width="14" height="2" fill="currentColor" />
            </svg>
          )}
        </>
      )}
    </span>
  );
}

function ForestMark({ kind }: { kind: PieceKind }) {
  if (kind === "attacker") return (
    <svg viewBox="0 0 24 24" className="relative h-[76%] w-[76%]" aria-hidden fill="none" stroke="oklch(0.2 0.07 48 / 0.75)" strokeLinecap="round">
      <path strokeWidth="1.3" d="M4 7c5 2 9-2 16-1M3 12c6 2 11-2 18-1M5 18c4-2 9 2 14-1" />
      <path strokeWidth="0.8" d="M8 4c-1 5 2 10 0 16M16 4c1 4-2 11 0 16" opacity="0.45" />
    </svg>
  );
  return (
    <svg viewBox="0 0 24 24" className="relative h-[68%] w-[68%]" aria-hidden fill="none" stroke="oklch(0.28 0.015 250 / 0.8)" strokeLinecap="round" strokeLinejoin="round">
      {kind === "king" ? (
        <g strokeWidth="1.25">
          <path d="M5 15l2-8 5 4 5-4 2 8zM7 17h10" />
          <path d="M12 4v4M4 19l3-1M20 19l-3-1" opacity="0.65" />
        </g>
      ) : (
        <g strokeWidth="1.1">
          <path d="M12 3l-2 6 3 3-4 3 1 6M12 12l5-2 1-5M11 9l-4-2M13 12l-2 4" />
          <path d="M5 18l3-1M17 17l3 2" opacity="0.55" />
        </g>
      )}
    </svg>
  );
}

/** Engraved marks for the "Runes of the Old Gods" skin. */
function RuneMark({ kind }: { kind: PieceKind }) {
  const engrave = kind === "attacker" ? "oklch(0.62 0.02 60 / 0.55)" : "oklch(0.35 0.03 60 / 0.55)";
  return (
    <svg viewBox="0 0 24 24" className="relative h-[70%] w-[70%]" aria-hidden fill="none" stroke={engrave} strokeLinecap="round">
      {kind === "attacker" && <g strokeWidth="1.3"><path d="M12 4c4 3 4 5 0 8s-4 5 0 8M12 4c-4 3-4 5 0 8s4 5 0 8" /><path d="M4 12c3-4 5-4 8 0s5 4 8 0M4 12c3 4 5 4 8 0s5-4 8 0" opacity="0.6" /></g>}
      {kind === "defender" && <path strokeWidth="1.4" d="M12 5v14M12 9l4-4M12 9L8 5M7 19h10" />}
      {kind === "king" && <g stroke="oklch(0.3 0.04 55 / 0.85)" strokeWidth="1.6"><circle cx="12" cy="12" r="9" strokeWidth="1" /><path d="M12 4v16M5 8l14 8M19 8L5 16" /><circle cx="12" cy="12" r="2.5" /></g>}
    </svg>
  );
}
