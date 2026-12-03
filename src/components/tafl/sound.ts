// Synthesized Web Audio effects: no assets, independent of visual skins.
const KEY = "tafl-sound";
let ctx: AudioContext | null = null;
let lastCapture = 0;

export function loadSoundPref(): boolean {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function saveSoundPref(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ }
}
/** Call from a user gesture to satisfy autoplay rules. */
export function unlockAudio() {
  if (typeof window === "undefined") return;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx ??= new AC();
  if (ctx.state === "suspended") void ctx.resume();
}

function knock(freq: number, dur: number, gain: number) {
  if (!ctx || ctx.state !== "running") return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = ctx.createBufferSource();
  src.buffer = buf;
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

export const sounds = {
  move: () => knock(1800, 0.09, 0.5),
  capture: () => {
    const now = Date.now();
    if (now - lastCapture < 250) return; // one sound for simultaneous captures
    lastCapture = now;
    knock(600, 0.22, 0.6);
  },
  victory: () => {
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    [293.66, 392, 440, 587.33].forEach((f, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = "triangle"; o.frequency.value = f;
      const s = t + i * 0.18;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.12, s + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, s + (i === 3 ? 1.2 : 0.4));
      o.connect(g).connect(ctx!.destination);
      o.start(s); o.stop(s + 1.3);
    });
  },
};
