import { useEffect, useRef } from "react";
import {
  CloudRain,
  Keyboard,
  Coffee,
  Waves,
  Flame,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  LoaderCircle,
} from "lucide-react";
import { useLib } from "../store";
import { styleVar } from "../ui";
import { channels, sounds, silent, type Channel } from "./mix";
import {
  useAmbience,
  setMix,
  setLevel,
  stopAmbience,
  resumeAmbience,
  readSpectrum,
} from "./ambience";

const icons = {
  rain: CloudRain,
  keyboard: Keyboard,
  cafe: Coffee,
  ocean: Waves,
  fire: Flame,
};
const colors = {
  rain: "#9ebeff",
  keyboard: "#d4b6ff",
  cafe: "#ffcf91",
  ocean: "#5fdcce",
  fire: "#ff947a",
};
function Spectrum({ running }: { running: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const animated = useLib((s) => s.animated);
  useEffect(() => {
    const el = canvas.current,
      ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const { width: w, height: h } = el;
    const bins = new Uint8Array(512);
    const gradient = ctx.createLinearGradient(0, 0, w, 0);
    gradient.addColorStop(0, "#84eddd");
    gradient.addColorStop(0.5, "#98acff");
    gradient.addColorStop(1, "#e895fa");
    const motion =
      animated && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let request = 0;
    function draw() {
      if (!ctx) return;
      if (running) readSpectrum(bins);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = gradient;
      for (let i = 0; i < 64; i++) {
        const low = Math.floor(512 ** (i / 64)) - 1,
          high = Math.max(low + 1, Math.floor(512 ** ((i + 1) / 64)) - 1);
        let value = 0;
        for (let j = low; j < high; j++) value = Math.max(value, bins[j]);
        const height = 5 + Math.min(1, value / 205) * (h - 6);
        ctx.beginPath();
        ctx.roundRect(i * 10, (h - height) * 0.5, 6, height, 3);
        ctx.fill();
      }
      if (running && motion) request = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(request);
  }, [running, animated]);
  return <canvas ref={canvas} width={640} height={125} aria-hidden />;
}
function Level({ id, value }: { id: Channel | "master"; value: number }) {
  const label = id === "master" ? "Tổng âm nền" : channels[id];
  return (
    <>
      <input
        className="dt-fader"
        style={styleVar("level", value + "%")}
        type="range"
        min="0"
        max="100"
        step="1"
        value={value}
        onChange={(event) => setLevel(id, event.target.valueAsNumber)}
        aria-label={"Âm lượng " + label.toLowerCase()}
        aria-valuetext={value + "%"}
      />
      <output>{value}%</output>
    </>
  );
}
export function Mixer() {
  const { mix, active, loading, errors } = useAmbience();
  const previous = useRef<Partial<Record<Channel, number>>>({});
  const count = sounds.filter((key) => mix[key] > 0).length;
  function toggle(key: Channel) {
    if (mix[key] && active) {
      previous.current[key] = mix[key];
      setLevel(key, 0);
    } else setLevel(key, mix[key] || previous.current[key] || 40);
  }
  const play = active ? "Tạm dừng âm nền" : "Phát âm nền";
  return (
    <div className="dt-stack">
      <div className="dt-mix-master">
        <div className="dt-mix-state">
          <button
            className="ds-btn ds-main"
            title={play}
            aria-label={play}
            onClick={active ? stopAmbience : resumeAmbience}
          >
            {active ? (
              <Pause size={19} fill="currentColor" />
            ) : (
              <Play size={19} fill="currentColor" />
            )}
          </button>
          <div>
            <b>
              {active
                ? mix.master
                  ? count + " kênh đang bật"
                  : "Đã tắt tiếng"
                : "Âm nền đang dừng"}
            </b>
            <small>Âm lượng tổng</small>
          </div>
          <Spectrum running={active} />
        </div>
        <div className="dt-mix-volume">
          <Volume2 size={16} />
          <Level id="master" value={mix.master} />
        </div>
      </div>
      <div className="dt-mix-layers">
        {sounds.map((key) => {
          const Icon = icons[key],
            on = active && mix[key] > 0;
          const label = (on ? "Tắt " : "Bật ") + channels[key].toLowerCase();
          return (
            <div
              key={key}
              className="dt-mix-layer"
              data-on={on}
              style={styleVar("channel", colors[key])}
            >
              <button
                onClick={() => toggle(key)}
                title={label}
                aria-label={label}
                aria-pressed={on}
              >
                <i>
                  {loading.includes(key) ? (
                    <LoaderCircle size={18} />
                  ) : (
                    <Icon size={18} />
                  )}
                </i>
                <span>{channels[key]}</span>
              </button>
              <Level id={key} value={mix[key]} />
            </div>
          );
        })}
      </div>
      {errors.length > 0 && (
        <div className="ds-split">
          <p role="alert" className="ds-alert">
            Chưa tải được {errors.map((k) => channels[k]).join(", ")}
          </p>
          <button className="ds-btn" onClick={resumeAmbience}>
            <RotateCcw size={15} />
            Thử lại
          </button>
        </div>
      )}
      <div className="ds-split">
        <p className="ds-note">
          Âm nền phát cùng nhạc và dừng theo hẹn giờ ngủ.
        </p>
        <button
          className="ds-btn"
          disabled={!count}
          onClick={() => {
            for (const key of sounds)
              if (mix[key]) previous.current[key] = mix[key];
            setMix({ ...silent, master: mix.master }, false);
          }}
        >
          <VolumeX size={15} />
          Tắt hết
        </button>
      </div>
    </div>
  );
}
