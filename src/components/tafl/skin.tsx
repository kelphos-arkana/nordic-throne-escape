// Visual skins: presentation-only. CSS tokens live under `.skin-<id>` in styles.css.
import { createContext, useContext } from "react";

export type SkinId = "classic" | "runes";
export const SKINS: { id: SkinId; name: string }[] = [
  { id: "classic", name: "Arkana Classic" },
  { id: "runes", name: "Runes of the Old Gods" },
];
const KEY = "tafl-skin";
export function loadSkinPref(): SkinId {
  try { return localStorage.getItem(KEY) === "runes" ? "runes" : "classic"; } catch { return "classic"; }
}
export function saveSkinPref(s: SkinId) {
  try { localStorage.setItem(KEY, s); } catch { /* ignore */ }
}
export const SkinContext = createContext<SkinId>("classic");
export const useSkin = () => useContext(SkinContext);
