import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { clock, waveStyles, type Track, type WaveStyle } from "./model";
import { useLib, edit, lib, toast, state, usePlayer } from "./store";
import { seek } from "./playback";
import { readLevels } from "./meter";
import { buildWave } from "./wave";
import { accentText } from "./theme";
import "./wave.css";

const labels: Record<WaveStyle, string> = {
  bars: "Cột sóng",
  ribbon: "Dải sóng",
  pixel: "Pixel",
};
export function nextWaveStyle() {
  const style =
    waveStyles[(waveStyles.indexOf(lib().waveStyle) + 1) % waveStyles.length];
  edit({ waveStyle: style });
  toast("Sóng âm · " + labels[style]);
}

export function WaveCanvas({
  track,
  mode,
}: {
  track?: Track;
  mode: WaveStyle;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const theme = useLib((l) => l.theme);
  const accent = useLib(accentText);
  const animate = useLib((l) => l.animated);
  const preview = !track;
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: ReturnType<typeof buildWave> | undefined;
    let frame = 0,
      lastFrame = -Infinity;
    let sampledAt = performance.now();
    function request() {
      if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function draw(now: number) {
      frame = 0;
      if (!renderer || document.hidden) return;
      const { time, loading, playing } = state();
      const moving =
        animate && !media.matches && (preview || (playing && !loading));
      if (moving) {
        request();
        // Settings thumbnails are smaller and can use a lower update rate.
        if (now - lastFrame < (preview ? 32 : 15)) return;
      }
      lastFrame = now;
      const elapsed = moving
        ? Math.max(0, Math.min(0.22, (now - sampledAt) / 1000))
        : 0;
      const seconds = preview ? now / 1000 : time + elapsed;
      const local = !!(track?.filename || track?.localFile);
      renderer(
        moving ? seconds : 0,
        track?.duration ? seconds / track.duration : 0,
        moving,
        local && moving ? readLevels() : null,
      );
    }
    function resize() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx!.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      renderer = buildWave(ctx!, w, h, track, mode, theme, accent);
      lastFrame = -Infinity;
      request();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const unsubscribe = preview
      ? undefined
      : usePlayer.subscribe((p, old) => {
          if (
            p.time !== old.time ||
            p.playing !== old.playing ||
            p.loading !== old.loading
          ) {
            sampledAt = performance.now();
            request();
          }
        });
    document.addEventListener("visibilitychange", request);
    media.addEventListener("change", request);
    window.addEventListener("resize", resize);
    resize();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      unsubscribe?.();
      media.removeEventListener("change", request);
      document.removeEventListener("visibilitychange", request);
      window.removeEventListener("resize", resize);
    };
  }, [
    track?.id,
    track?.duration,
    track?.peaks,
    mode,
    animate,
    theme,
    accent,
    preview,
  ]);
  return <canvas ref={ref} aria-hidden="true" data-style={mode} />;
}

export function WaveOptions() {
  const selected = useLib((l) => l.waveStyle);
  return (
    <>
      <h3 className="wave-heading">
        Kiểu sóng âm <kbd title="Phím tắt đổi kiểu sóng">W</kbd>
      </h3>
      <div className="wave-options" role="group" aria-label="Kiểu sóng âm">
        {waveStyles.map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={mode === selected}
            onClick={() => edit({ waveStyle: mode })}
          >
            <WaveCanvas mode={mode} />
            {labels[mode]}
          </button>
        ))}
      </div>
    </>
  );
}

export function Timeline({ track: t }: { track: Track }) {
  const time = usePlayer((s) => s.time);
  const mode = useLib((l) => l.waveStyle);
  const [hover, setHover] = useState<number | null>(null);
  function preview(e: PointerEvent<HTMLInputElement>) {
    if (!t.duration) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    setHover(
      Math.max(0, Math.min(1, (e.clientX - bounds.left) / bounds.width)),
    );
  }
  return (
    <div className="timeline">
      <span>{clock(time)}</span>
      <div className="wave">
        <WaveCanvas track={t} mode={mode} />
        {hover !== null && t.duration > 0 && (
          <span className="seek-preview" style={{ left: hover * 100 + "%" }}>
            {clock(hover * t.duration)}
          </span>
        )}
        <input
          aria-label="Tua bài hát"
          aria-valuetext={clock(time) + " / " + clock(t.duration)}
          type="range"
          step=".1"
          value={Math.min(time, t.duration)}
          disabled={!t.duration}
          max={t.duration || 1}
          onPointerMove={preview}
          onPointerDown={preview}
          onPointerLeave={() => setHover(null)}
          onPointerUp={() => setHover(null)}
          onPointerCancel={() => setHover(null)}
          onChange={(e) => seek(e.target.valueAsNumber)}
        />
      </div>
      <span>{t.duration ? clock(t.duration) : "--:--"}</span>
    </div>
  );
}
