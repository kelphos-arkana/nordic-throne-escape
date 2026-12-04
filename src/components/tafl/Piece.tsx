import type { PieceKind } from "@/game/types";
import { cn } from "@/lib/utils";

export function Piece({ kind, selected, animateIn = true }: { kind: PieceKind; selected: boolean; animateIn?: boolean }) {
  const bg = kind === "attacker" ? "var(--piece-dark)" : kind === "king" ? "var(--piece-king)" : "var(--piece-light)";
  return (
    <span
      className={cn(
        "relative flex aspect-square w-[78%] items-center justify-center rounded-full transition-transform duration-150",
        animateIn && "animate-piece-in",
        selected && "-translate-y-[6%] scale-110 ring-2 ring-gold",
      )}
      style={{ background: bg, boxShadow: "var(--shadow-piece)" }}
    >
      <span
        className={cn(
          "absolute inset-[18%] rounded-full border",
          kind === "attacker" ? "border-gold/40" : "border-wood-dark/30",
        )}
      />
      {kind === "king" && (
        <svg viewBox="0 0 24 24" className="relative w-[58%] text-wood-dark" aria-hidden>
          <path fill="currentColor" d="M3 8l4 3 5-7 5 7 4-3-2 11H5z" />
          <rect x="5" y="20" width="14" height="2" fill="currentColor" />
        </svg>
      )}
    </span>
  );
}
