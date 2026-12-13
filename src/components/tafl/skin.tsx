// Visual skins: presentation-only. CSS tokens live under `.skin-<id>` in styles.css.
import { createContext, useContext } from "react";

export type SkinId = "classic" | "runes" | "forest";
export const SKINS: { id: SkinId; name: string }[] = [
  { id: "classic", name: "Arkana Classic" },
  { id: "runes", name: "Runes of the Old Gods" },
  { id: "forest", name: "The Old Forest" },
];
const KEY = "tafl-skin";
export function loadSkinPref(): SkinId {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "runes" || saved === "forest" ? saved : "classic";
  } catch { return "classic"; }
}
export function saveSkinPref(s: SkinId) {
  try { localStorage.setItem(KEY, s); } catch { /* ignore */ }
}
export const SkinContext = createContext<SkinId>("classic");
export const useSkin = () => useContext(SkinContext);
