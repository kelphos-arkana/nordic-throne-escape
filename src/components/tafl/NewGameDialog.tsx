import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { GameOptions } from "@/game/ai";
import { useState } from "react";
import type { SkinId } from "./skin";

interface Props {
  open: boolean;
  options: GameOptions;
  onOpenChange: (open: boolean) => void;
  onStart: (options: GameOptions, skin: SkinId) => void;
  skin?: SkinId;
  skins?: { id: SkinId; name: string }[];
}

export function NewGameDialog({ open, options, onOpenChange, onStart, skin = "classic", skins = [] }: Props) {
  const [draft, setDraft] = useState(options);
  const [skinDraft, setSkinDraft] = useState<SkinId>(skin);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[min(92vw,420px)] rounded-md border-gold/60 font-body" onOpenAutoFocus={() => { setDraft(options); setSkinDraft(skin); }}>
        <DialogTitle className="font-display text-gold">New game</DialogTitle>
        <DialogDescription>Choose your opponent.</DialogDescription>
        <fieldset className="space-y-3">
          <legend className="mb-2 font-display text-xs text-gold">Game mode</legend>
          <RadioGroup aria-label="Game mode" value={draft.mode} onValueChange={value => setDraft({ ...draft, mode: value === "computer" ? "computer" : "two-player" })}>
            <label className="flex cursor-pointer items-center gap-3"><RadioGroupItem value="two-player" />Two Players</label>
            <label className="flex cursor-pointer items-center gap-3"><RadioGroupItem value="computer" />Play Against Computer</label>
          </RadioGroup>
        </fieldset>
        {draft.mode === "computer" && <>
          <fieldset>
            <legend className="mb-2 font-display text-xs text-gold">Your side</legend>
            <RadioGroup aria-label="Your side" value={draft.humanSide} onValueChange={value => setDraft({ ...draft, humanSide: value === "defender" ? "defender" : "attacker" })}>
              <label className="flex cursor-pointer items-center gap-3"><RadioGroupItem value="attacker" />Black Attackers</label>
              <label className="flex cursor-pointer items-center gap-3"><RadioGroupItem value="defender" />White Defenders (including the King)</label>
            </RadioGroup>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-display text-xs text-gold">Difficulty</legend>
            <RadioGroup className="flex flex-wrap gap-5" aria-label="Difficulty" value={draft.difficulty} onValueChange={value => setDraft({ ...draft, difficulty: value === "hard" ? "hard" : value === "easy" ? "easy" : "normal" })}>
              {(["easy", "normal", "hard"] as const).map(level => <label key={level} className="flex cursor-pointer items-center gap-2 capitalize"><RadioGroupItem value={level} />{level}</label>)}
            </RadioGroup>
          </fieldset>
        </>}
        {skins.length > 1 && (
          <fieldset>
            <legend className="mb-2 font-display text-xs text-gold">Board skin</legend>
            <RadioGroup aria-label="Board skin" value={skinDraft} onValueChange={value => setSkinDraft(value === "runes" ? "runes" : "classic")}>
              {skins.map(s => <label key={s.id} className="flex cursor-pointer items-center gap-3"><RadioGroupItem value={s.id} />{s.name}</label>)}
            </RadioGroup>
          </fieldset>
        )}
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="font-display" onClick={() => onStart(draft, skinDraft)}>Start game</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}