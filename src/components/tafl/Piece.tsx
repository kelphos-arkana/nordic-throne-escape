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
      style={{
        background: bg,
        border: forest
          ? `3px solid ${kind === "attacker" ? "oklch(0.68 0.09 72)" : kind === "king" ? "oklch(0.78 0.11 88)" : "oklch(0.78 0.025 250)"}`
          : undefined,
        boxShadow: forest
          ? kind === "attacker"
            ? "0 3px 5px oklch(0 0 0 / 0.7), inset 0 0 0 1px oklch(0.22 0.06 42), inset 0 2px 2px oklch(1 0.08 80 / 0.35), inset 0 -3px 3px oklch(0.12 0.04 35 / 0.55)"
            : "0 3px 5px oklch(0 0 0 / 0.7), inset 0 0 0 1px oklch(0.25 0.02 250), inset 0 2px 2px oklch(1 0 0 / 0.55), inset 0 -3px 3px oklch(0.2 0.02 250 / 0.45)"
          : "var(--shadow-piece)",
      }}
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
  // Attackers carry the three-armed spiral of the triskele.
  if (kind === "attacker") return (
    <svg viewBox="0 0 24 24" className="relative h-[76%] w-[76%]" aria-hidden fill="none" stroke="oklch(0.2 0.07 48 / 0.88)" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="1.15" fill="currentColor" stroke="none" />
      <path d="M12 10.8C9.8 8.5 8.2 6.3 9.2 4.7c1-1.7 3.8-.9 4.2.9.3 1.3-.7 2.4-1.8 2.4" />
      <path d="M13 12C16.2 11.6 19 11.1 20 12.8c1 1.7-1 3.8-2.8 3-1.2-.5-1.5-2-.8-2.8" />
      <path d="M11 12.8C9.8 15.8 8.8 18.6 6.8 18.5c-2-.1-2.8-2.8-1.2-4 1-.8 2.5-.4 2.9.7" />
    </svg>
  );

  // Defenders and the king bear a four-loop witch's knot, an interlaced protective emblem.
  return (
    <svg viewBox="0 0 24 24" className="relative h-[72%] w-[72%]" aria-hidden fill="none" stroke="oklch(0.28 0.015 250 / 0.88)" strokeWidth={kind === "king" ? "1.45" : "1.25"} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3.2C9.5 3.2 8.2 5.1 8.2 7.2c0 2.1 1.7 3.3 3.8 4.8 2.1-1.5 3.8-2.7 3.8-4.8 0-2.1-1.3-4-3.8-4Z" />
      <path d="M20.8 12c0-2.5-1.9-3.8-4-3.8s-3.3 1.7-4.8 3.8c1.5 2.1 2.7 3.8 4.8 3.8s4-1.3 4-3.8Z" />
      <path d="M12 20.8c2.5 0 3.8-1.9 3.8-4s-1.7-3.3-3.8-4.8c-2.1 1.5-3.8 2.7-3.8 4.8s1.3 4 3.8 4Z" />
      <path d="M3.2 12c0 2.5 1.9 3.8 4 3.8s3.3-1.7 4.8-3.8C10.5 9.9 9.3 8.2 7.2 8.2s-4 1.3-4 3.8Z" />
      <circle cx="12" cy="12" r="1.15" fill="currentColor" stroke="none" />
      {kind === "king" && <path d="M9 2.2l3-1.2 3 1.2" strokeWidth="1.1" />}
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
