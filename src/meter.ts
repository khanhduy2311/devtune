// The embedded video has its own player. Only our same-origin audio uses Web Audio.
let context: AudioContext | undefined;
let analyser: AnalyserNode | undefined;
let connecting = false;
const bins = new Uint8Array(1024);
const levels = new Float32Array(48);
const edges = new Uint16Array(levels.length + 1);

export function attachMeter(audio: HTMLAudioElement) {
  if (connecting || !window.AudioContext) return;
  try {
    context ??= new AudioContext();
    const ctx = context;
    // Never route playback into a context that couldn't start (e.g. autoplay policy).
    if (analyser) {
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
      return;
    }
    if (
      ctx.state !== "running" &&
      navigator.userActivation &&
      !navigator.userActivation.hasBeenActive
    )
      return;
    connecting = true;
    void ctx
      .resume()
      .then(() => {
        if (ctx.state !== "running" || analyser) return;
        const node = ctx.createAnalyser();
        node.fftSize = bins.length * 2;
        node.smoothingTimeConstant = 0.62;
        node.minDecibels = -82;
        node.maxDecibels = -20;
        const source = ctx.createMediaElementSource(audio);
        source.connect(ctx.destination);
        source.connect(node);
        analyser = node;
        // Logarithmic spacing keeps bass, mids and high notes visible together.
        for (let i = 0; i < edges.length; i++) {
          const hz = 36 * Math.pow(14000 / 36, i / levels.length);
          edges[i] = Math.min(
            bins.length - 1,
            Math.round((hz * node.fftSize) / ctx.sampleRate),
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        connecting = false;
      });
  } catch {
    // The illustration and native audio also work without an audio context.
  }
}

export function readLevels() {
  if (!analyser || context?.state !== "running") return null;
  analyser.getByteFrequencyData(bins);
  for (let i = 0; i < levels.length; i++) {
    let peak = bins[edges[i]];
    for (let j = edges[i] + 1; j < edges[i + 1]; j++)
      peak = Math.max(peak, bins[j]);
    const ratio = peak / 255;
    const target = Math.min(1, ratio * ratio * (1 + i / 45));
    levels[i] += (target - levels[i]) * (target > levels[i] ? 0.62 : 0.16);
  }
  return levels;
}
