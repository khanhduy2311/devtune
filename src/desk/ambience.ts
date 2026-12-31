import { create } from "zustand";
import { toast } from "../store";
import { loadDesk, saveDesk } from "./storage";
import {
  channels,
  hasSound,
  initialMix,
  readMix,
  sounds,
  type Channel,
  type Mix,
} from "./mix";

export const useAmbience = create(() => ({
  mix: readMix(loadDesk("mix")),
  active: false,
  loading: [] as Channel[],
  errors: [] as Channel[],
}));
const get = useAmbience.getState;
const set = useAmbience.setState;
const voices = new Map<
  Channel,
  { source: AudioBufferSourceNode; gain: GainNode }
>();
const cache = new Map<Channel, Promise<AudioBuffer>>();
let engine: ReturnType<typeof makeEngine> | undefined;
let suspend: number | undefined;
function makeEngine() {
  const ctx = new AudioContext();
  const master = ctx.createGain(),
    limiter = ctx.createDynamicsCompressor();
  master.gain.value = 0;
  limiter.threshold.value = -10;
  limiter.knee.value = 9;
  limiter.ratio.value = 8;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.78;
  master.connect(limiter).connect(analyser).connect(ctx.destination);
  return { ctx, master, analyser };
}
export function readSpectrum(bins: Uint8Array<ArrayBuffer>) {
  engine?.analyser.getByteFrequencyData(bins);
}
function sample(ctx: AudioContext, key: Channel) {
  let pending = cache.get(key);
  if (!pending) {
    pending = fetch("/ambience/" + key + ".mp3").then(async (response) => {
      if (!response.ok) throw new Error(key);
      return ctx.decodeAudioData(await response.arrayBuffer());
    });
    cache.set(key, pending);
  }
  return pending;
}
function fade(gain: GainNode, value: number) {
  const now = gain.context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(value, now, 0.028);
}
function release(key: Channel) {
  const player = voices.get(key);
  if (!player) return;
  voices.delete(key);
  fade(player.gain, 0);
  player.source.onended = () => {
    player.source.disconnect();
    player.gain.disconnect();
  };
  player.source.stop(player.source.context.currentTime + 0.18);
}
async function start(key: Channel, audio: NonNullable<typeof engine>) {
  set({ loading: [...get().loading, key] });
  try {
    const buffer = await sample(audio.ctx, key);
    // Sliders, pause or another preset can change while the clip decodes.
    const { active, mix } = get();
    if (!active || !mix[key] || audio !== engine || voices.has(key)) return;
    const source = audio.ctx.createBufferSource(),
      gain = audio.ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(audio.master);
    source.start();
    fade(gain, mix[key] / 100);
    voices.set(key, { source, gain });
  } catch {
    cache.delete(key);
    if (get().active && get().mix[key]) {
      set({ errors: [...get().errors, key] });
      toast("Chưa tải được âm nền " + channels[key].toLowerCase() + ".");
    }
  } finally {
    set({ loading: get().loading.filter((x) => x !== key) });
  }
}
function unavailable() {
  stopAmbience();
  toast("Trình duyệt chưa cho phép phát âm nền. Thử nhấn Phát lại.");
}
export function stopAmbience() {
  for (const key of sounds) release(key);
  if (get().active || get().errors.length) set({ active: false, errors: [] });
  // Allow the release ramps to complete, then stop idle audio processing.
  clearTimeout(suspend);
  if (engine)
    suspend = window.setTimeout(() => {
      if (!get().active) void engine?.ctx.suspend().catch(() => {});
    }, 240);
}
export function setMix(value: Mix, play: boolean) {
  const mix = readMix(value);
  if (JSON.stringify(mix) !== JSON.stringify(get().mix)) {
    saveDesk("mix", mix);
    set({ mix });
  }
  if (!play || !hasSound(mix)) {
    stopAmbience();
    return;
  }
  try {
    clearTimeout(suspend);
    engine ??= makeEngine();
    if (engine.ctx.state !== "running")
      void engine.ctx.resume().catch(unavailable);
    set({ active: true, errors: get().errors.filter((key) => !!mix[key]) });
    fade(engine.master, mix.master / 100);
    for (const key of sounds) {
      const voice = voices.get(key);
      if (!mix[key]) release(key);
      else if (voice) fade(voice.gain, mix[key] / 100);
      else if (!get().loading.includes(key) && !get().errors.includes(key))
        void start(key, engine);
    }
  } catch {
    unavailable();
  }
}
export function resumeAmbience() {
  const { mix } = get();
  set({ errors: [] });
  setMix(
    {
      ...(hasSound(mix) ? mix : initialMix),
      master: mix.master || initialMix.master,
    },
    true,
  );
}
export function setLevel(key: keyof Mix, value: number) {
  const { mix, active } = get();
  setMix({ ...mix, [key]: value }, active || (key !== "master" && value > 0));
}
window.addEventListener("pagehide", stopAmbience);
