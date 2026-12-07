// Lightweight synthesized Web Audio: no assets, libraries, or visual-skin coupling.
const KEY = "tafl-audio-v1";
const LEGACY_KEY = "tafl-sound";

export interface AudioPreferences {
  master: boolean;
  effects: boolean;
  ambient: boolean;
}

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = { master: true, effects: true, ambient: false };

let ctx: AudioContext | null = null;
let lastCapture = Number.NEGATIVE_INFINITY;
let wantsAmbient = false;
let ambient: { source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode } | null = null;

export function loadAudioPreferences(): AudioPreferences {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const value: unknown = JSON.parse(raw);
      if (value && typeof value === "object") {
        const p = value as Record<string, unknown>;
        if (typeof p["master"] === "boolean" && typeof p["effects"] === "boolean" && typeof p["ambient"] === "boolean") {
          return { master: p["master"], effects: p["effects"], ambient: p["ambient"] };
        }
      }
    }
    // Preserve the previous single mute setting when upgrading its storage format.
    if (localStorage.getItem(LEGACY_KEY) === "off") return { ...DEFAULT_AUDIO_PREFERENCES, master: false };
  } catch { /* storage can be unavailable */ }
  return { ...DEFAULT_AUDIO_PREFERENCES };
}

export function saveAudioPreferences(preferences: AudioPreferences) {
  try { localStorage.setItem(KEY, JSON.stringify(preferences)); } catch { /* ignore */ }
}

function stopAmbient() {
  if (!ambient) return;
  try { ambient.source.stop(); } catch { /* it may already have ended */ }
  ambient.source.disconnect();
  ambient.filter.disconnect();
  ambient.gain.disconnect();
  ambient = null;
}

export function stopAmbientAudio() {
  wantsAmbient = false;
  stopAmbient();
}

function syncAmbient() {
  if (!ctx || ctx.state !== "running") return;
  if (!wantsAmbient) { stopAmbient(); return; }
  if (ambient) return;
  // A looping, heavily smoothed noise bed makes quiet wind without an audio file.
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let smoothed = 0;
  for (let i = 0; i < length; i++) {
    smoothed = smoothed * 0.985 + (Math.random() * 2 - 1) * 0.015;
    data[i] = smoothed * 2.4;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  filter.Q.value = 0.35;
  const gain = ctx.createGain();
  gain.gain.value = 0.025;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  ambient = { source, filter, gain };
}

/** Call from a user gesture. Preference changes also pass here to start/stop ambient safely. */
export function unlockAudio(preferences?: AudioPreferences) {
  if (typeof window === "undefined") return;
  if (preferences) wantsAmbient = preferences.master && preferences.ambient;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume().then(syncAmbient).catch(() => { /* autoplay remains locked */ });
  else syncAmbient();
}

function noiseBuffer(duration: number) {
  if (!ctx) return null;
  const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 4);
  return buffer;
}

function knock(freq: number, dur: number, gain: number) {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = 6;
  const tone = ctx.createOscillator();
  tone.frequency.setValueAtTime(freq / 2, t);
  tone.frequency.exponentialRampToValueAtTime(freq / 4, t + dur);
  const tg = ctx.createGain();
  tg.gain.setValueAtTime(gain * 0.5, t);
  tg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(bp).connect(g).connect(ctx.destination);
  tone.connect(tg).connect(ctx.destination);
  src.start(t); tone.start(t); tone.stop(t + dur);
}

function metallicImpact(king: boolean) {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const duration = king ? 0.34 : 0.2;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(duration);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = king ? 850 : 2400;
  filter.Q.value = king ? 1.2 : 2.8;
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(king ? 0.2 : 0.16, t);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter).connect(noiseGain).connect(ctx.destination);
  src.start(t);

  // Inharmonic partials suggest metal; the king variant is lower and longer, not louder.
  const partials = king ? [220, 331, 477] : [1244, 1867, 2537];
  const context = ctx;
  partials.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = king ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(frequency, t);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.92, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(king ? 0.085 : 0.055, t + 0.006 + index * 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(t);
    oscillator.stop(t + duration);
  });
}

export const sounds = {
  move: () => knock(1800, 0.09, 0.5),
  capture: (king = false) => {
    const now = Date.now();
    if (now - lastCapture < 250) return; // one impact for a simultaneous capture event
    lastCapture = now;
    metallicImpact(king);
  },
  victory: () => {
    if (!ctx || ctx.state !== "running") return;
    const context = ctx;
    const t = context.currentTime;
    [293.66, 392, 440, 587.33].forEach((f, i) => {
      const o = context.createOscillator();
      const g = context.createGain();
      o.type = "triangle"; o.frequency.value = f;
      const s = t + i * 0.18;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.12, s + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, s + (i === 3 ? 1.2 : 0.4));
      o.connect(g).connect(context.destination);
      o.start(s); o.stop(s + 1.3);
    });
  },
};
