import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import type { AudioPreferences } from "./sound";

interface Props {
  preferences: AudioPreferences;
  onChange: (preferences: AudioPreferences) => void;
}

export function AudioControls({ preferences, onChange }: Props) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Audio settings"
          title="Audio settings"
          className="border border-gold/40 text-gold hover:bg-secondary hover:text-gold"
        >
          {preferences.master ? <Volume2 /> : <VolumeX />}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 border-gold/50 font-body">
        <h2 className="font-display text-sm font-bold uppercase tracking-widest text-gold">Audio</h2>
        <div className="mt-4 space-y-4">
          <AudioSwitch
            id="master-audio"
            label="Master audio"
            description="All game audio"
            checked={preferences.master}
            onCheckedChange={master => onChange({ ...preferences, master })}
          />
          <AudioSwitch
            id="effects-audio"
            label="Sound effects"
            description="Moves, captures, and victory"
            checked={preferences.effects}
            onCheckedChange={effects => onChange({ ...preferences, effects })}
          />
          <AudioSwitch
            id="ambient-audio"
            label="Ambient audio"
            description="Quiet wind · off by default"
            checked={preferences.ambient}
            onCheckedChange={ambient => onChange({ ...preferences, ambient })}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AudioSwitch({ id, label, description, checked, onCheckedChange }: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="cursor-pointer text-sm">
        <span className="block font-bold text-foreground">{label}</span>
        <span className="block text-xs text-muted-foreground">{description}</span>
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  );
}
