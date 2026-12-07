import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

class FakeParam {
  value = 0;
  setValueAtTime = vi.fn((value: number) => { this.value = value; });
  exponentialRampToValueAtTime = vi.fn((value: number) => { this.value = value; });
}

class FakeNode {
  connect = vi.fn((target: unknown) => target);
  disconnect = vi.fn();
}

class FakeSource extends FakeNode {
  buffer: unknown = null;
  loop = false;
  start = vi.fn();
  stop = vi.fn();
}

class FakeOscillator extends FakeSource {
  frequency = new FakeParam();
  type = "sine";
}

class FakeFilter extends FakeNode {
  frequency = new FakeParam();
  Q = new FakeParam();
  type = "lowpass";
}

class FakeGain extends FakeNode {
  gain = new FakeParam();
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  state = "running";
  currentTime = 0;
  sampleRate = 100;
  destination = new FakeNode();
  sources: FakeSource[] = [];
  oscillators: FakeOscillator[] = [];

  constructor() { FakeAudioContext.instances.push(this); }
  createBuffer(_channels: number, length: number, _sampleRate: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  createBufferSource() {
    const source = new FakeSource();
    this.sources.push(source);
    return source;
  }
  createOscillator() {
    const oscillator = new FakeOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }
  createBiquadFilter() { return new FakeFilter(); }
  createGain() { return new FakeGain(); }
  resume = vi.fn(() => { this.state = "running"; return Promise.resolve(); });
}

async function audioModule() {
  return import("@/components/tafl/sound");
}

describe("audio preferences", () => {
  beforeEach(() => { vi.resetModules(); localStorage.clear(); });
  afterEach(() => vi.unstubAllGlobals());

  it("defaults master and effects on but ambient off without creating audio", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const audio = await audioModule();
    expect(audio.loadAudioPreferences()).toEqual({ master: true, effects: true, ambient: false });
    expect(FakeAudioContext.instances).toHaveLength(0);
  });

  it("persists all three independent settings across reloads", async () => {
    const audio = await audioModule();
    const preferences = { master: false, effects: false, ambient: true };
    audio.saveAudioPreferences(preferences);
    expect(audio.loadAudioPreferences()).toEqual(preferences);
  });

  it("migrates the previous mute preference without enabling ambient", async () => {
    localStorage.setItem("tafl-sound", "off");
    const audio = await audioModule();
    expect(audio.loadAudioPreferences()).toEqual({ master: false, effects: true, ambient: false });
  });

  it("rejects malformed saved values instead of enabling unexpected audio", async () => {
    localStorage.setItem("tafl-audio-v1", JSON.stringify({ master: true, effects: "yes", ambient: true }));
    const audio = await audioModule();
    expect(audio.loadAudioPreferences()).toEqual({ master: true, effects: true, ambient: false });
  });
});

describe("synthesized audio lifecycle", () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    FakeAudioContext.instances = [];
    vi.stubGlobal("AudioContext", FakeAudioContext);
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("initializes movement audio only after a user-gesture unlock", async () => {
    const audio = await audioModule();
    audio.sounds.move();
    expect(FakeAudioContext.instances).toHaveLength(0);
    audio.unlockAudio(audio.DEFAULT_AUDIO_PREFERENCES);
    audio.sounds.move();
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(FakeAudioContext.instances[0]?.sources).toHaveLength(1);
  });

  it("uses one normal metallic impact per capture event and a deeper king impact", async () => {
    const audio = await audioModule();
    audio.unlockAudio(audio.DEFAULT_AUDIO_PREFERENCES);
    const context = FakeAudioContext.instances[0];
    if (!context) throw new Error("Missing fake audio context");

    audio.sounds.capture(false);
    expect(context.sources).toHaveLength(1);
    expect(context.oscillators).toHaveLength(3);
    const normalFrequency = context.oscillators[0]?.frequency.setValueAtTime.mock.calls[0]?.[0];
    audio.sounds.capture(false);
    expect(context.sources).toHaveLength(1);
    expect(context.oscillators).toHaveLength(3);

    vi.setSystemTime(10_300);
    audio.sounds.capture(true);
    expect(context.sources).toHaveLength(2);
    expect(context.oscillators).toHaveLength(6);
    const kingFrequency = context.oscillators[3]?.frequency.setValueAtTime.mock.calls[0]?.[0];
    expect(normalFrequency).toBeDefined();
    expect(kingFrequency).toBeDefined();
    if (kingFrequency === undefined || normalFrequency === undefined) throw new Error("Missing impact frequency");
    expect(kingFrequency).toBeLessThan(normalFrequency);
  });

  it("starts one quiet ambient loop only when requested and stops it with master audio", async () => {
    const audio = await audioModule();
    audio.unlockAudio(audio.DEFAULT_AUDIO_PREFERENCES);
    const context = FakeAudioContext.instances[0];
    if (!context) throw new Error("Missing fake audio context");
    expect(context.sources).toHaveLength(0);

    audio.unlockAudio({ master: true, effects: true, ambient: true });
    audio.unlockAudio({ master: true, effects: false, ambient: true });
    expect(context.sources).toHaveLength(1);
    expect(context.sources[0]?.loop).toBe(true);
    expect(context.sources[0]?.start).toHaveBeenCalledOnce();

    audio.unlockAudio({ master: false, effects: false, ambient: true });
    expect(context.sources[0]?.stop).toHaveBeenCalledOnce();
    audio.stopAmbientAudio();
    expect(context.sources[0]?.stop).toHaveBeenCalledOnce();
  });
});
