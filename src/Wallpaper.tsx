import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CloudRain,
  Image,
  SunMoon,
  Building2,
  Check,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { edit, useLib, lib, usePlayer, state, toast } from "./store";
import { wallpapers, type Wallpaper } from "./model";
import { makeCity, skyAt, roofPosition } from "./city";
import { ActivePet } from "./PixelPet";
import { usePet } from "./petStore";
import { lookOf, sizes } from "./pet";
import { readLevels } from "./meter";
import "./wallpaper.css";

function Rooftop({ open }: { open?: () => void }) {
  const pet = usePet();
  if (!pet.rooftop) return null;
  const scale = sizes.find((s) => s.id === pet.size)!.factor;
  const sprite = <ActivePet pet={pet} />;
  const style = { width: scale * 100 + "%" };
  if (!open) return <div style={style}>{sprite}</div>;
  return (
    <button
      style={style}
      onClick={open}
      aria-label={"Tùy chỉnh " + lookOf(pet).name}
      title="Tùy chỉnh Pixel Pet"
    >
      {sprite}
    </button>
  );
}
export function LiveScene({
  cover,
  room,
  openPet,
  wallpaper,
  hour: fixedHour,
}: {
  cover: number;
  room: boolean;
  openPet?: () => void;
  wallpaper?: Wallpaper;
  hour?: number;
}) {
  const defaultMode = useLib((l) => l.wallpaper),
    mode = wallpaper ?? defaultMode,
    animated = useLib((l) => l.animated);
  const ref = useRef<HTMLCanvasElement>(null);
  const roof = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext("2d", { alpha: false });
    if (!ctx || !el || mode === "still") return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let painter: ReturnType<typeof makeCity> | undefined;
    let lastJump = -1,
      frame = 0,
      visible = true,
      last = 0,
      elapsed = 0;
    function redraw(now = performance.now()) {
      frame = 0;
      if (!visible || document.hidden || !painter) return;
      const animate = animated && !reduced.matches;
      if (animate) frame = requestAnimationFrame(redraw);
      if (last && animate && now - last < 1000 / 28) return;
      elapsed += animate && last ? Math.min(0.12, (now - last) / 1000) : 0;
      last = now;
      const p = state();
      const pet = usePet.getState();
      const playing =
        animate &&
        p.playing &&
        !p.loading &&
        !p.waiting &&
        pet.rooftop &&
        pet.motion === "bounce";
      const levels =
        playing && !lib().tracks[p.current]?.video ? readLevels() : null;
      painter(ctx!, elapsed);
      if (roof.current) {
        const jump = levels ? Math.round(levels[6] * 3) : 0;
        if (jump !== lastJump) {
          roof.current.style.translate = "0 " + -jump + "%";
          lastJump = jump;
        }
      }
    }
    function wake() {
      cancelAnimationFrame(frame);
      last = 0;
      redraw();
    }
    let sky = skyAt(fixedHour ?? new Date().getHours(), mode, cover);
    function resize() {
      const width = el!.clientWidth,
        height = el!.clientHeight;
      if (!width || !height) return;
      // Limit expensive fills on a 4K second display while keeping the pixels crisp.
      const size = Math.max(1.65, width / 780, height / 430);
      el!.width = Math.round(width / size);
      el!.height = Math.round(height / size);
      ctx!.imageSmoothingEnabled = false;
      const hour = fixedHour ?? new Date().getHours();
      sky = skyAt(hour, mode, cover);
      el!.dataset.sky = sky;
      const preset = getComputedStyle(el!)
        .getPropertyValue("--pet-layout")
        .trim();
      const layout =
        preset === "desk" || preset === "stacked"
          ? preset
          : !room && width < 530
            ? "compact"
            : "wide";
      const position = roofPosition(el!.width, el!.height, layout);
      if (roof.current) {
        const { cx, floorY, sprite } = position;
        roof.current.dataset.layout = layout;
        roof.current.style.left = (cx / el!.width) * 100 + "%";
        roof.current.style.top = (floorY / el!.height) * 100 + "%";
        roof.current.style.width =
          Math.round((sprite * width) / el!.width) + "px";
      }
      painter = makeCity(el!.width, el!.height, mode, cover, hour, position);
      wake();
    }
    const ro = new ResizeObserver(resize);
    const io = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      wake();
    });
    ro.observe(el);
    io.observe(el);
    const clockTimer =
      mode === "auto" && fixedHour === undefined
        ? setInterval(() => {
            if (skyAt(new Date().getHours(), mode, cover) !== sky) resize();
          }, 30000)
        : undefined;
    document.addEventListener("visibilitychange", wake);
    reduced.addEventListener("change", wake);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      clearInterval(clockTimer);
      document.removeEventListener("visibilitychange", wake);
      reduced.removeEventListener("change", wake);
    };
  }, [mode, animated, cover, room, fixedHour]);
  return mode === "still" ? null : (
    <>
      <canvas className="city" ref={ref} data-mode={mode} aria-hidden />
      <div className="pet-roof" ref={roof}>
        <Rooftop open={openPet} />
      </div>
    </>
  );
}

const scenes = [
  ["Thành phố neon", Building2],
  ["Mưa đêm", CloudRain],
  ["Theo giờ", SunMoon],
  ["Ảnh tĩnh", Image],
] as const;
export function SceneSettings() {
  const selected = useLib((l) => l.wallpaper);
  return (
    <>
      <h3>
        Hình nền <kbd>F</kbd>
      </h3>
      <div className="scene-options" role="group" aria-label="Hình nền">
        {wallpapers.map((mode, i) => {
          const [name, Icon] = scenes[i];
          return (
            <button
              type="button"
              key={mode}
              aria-pressed={mode === selected}
              onClick={() => edit({ wallpaper: mode })}
            >
              <Icon size={17} />
              {name}
              {mode === selected && <Check size={14} />}
            </button>
          );
        })}
      </div>
    </>
  );
}
export function useRoom() {
  const [room, set] = useState(false);
  function toggle() {
    if (room) {
      set(false);
      if (document.fullscreenElement)
        void document.exitFullscreen().catch(() => {});
    } else {
      set(true);
      if (!document.fullscreenElement && document.fullscreenEnabled)
        void document.documentElement
          .requestFullscreen()
          .catch(() => toast("Đã mở toàn màn hình trong tab."));
    }
  }
  useEffect(() => {
    const change = () => {
      if (!document.fullscreenElement) set(false);
    };
    const press = (e: KeyboardEvent) => {
      if (
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("dialog[open],.app.desk-view") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key.toLowerCase() === "f" || (e.key === "Escape" && room)) {
        e.preventDefault();
        toggle();
      }
    };
    document.addEventListener("fullscreenchange", change);
    window.addEventListener("keydown", press);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      window.removeEventListener("keydown", press);
    };
  }, [room]);
  return { room, toggle };
}
export function RoomButton({
  room,
  toggle,
}: {
  room: boolean;
  toggle: () => void;
}) {
  const label = room ? "Thoát toàn màn hình" : "Toàn màn hình";
  return (
    <button
      type="button"
      className="room-toggle"
      title={label + " · F"}
      aria-label={label}
      aria-pressed={room}
      onClick={toggle}
    >
      {room ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
    </button>
  );
}
export function RoomInfo() {
  const [now, set] = useState(() => new Date());
  const current = usePlayer((p) => p.current),
    session = usePlayer((p) => p.focus),
    playing = usePlayer((p) => p.playing);
  const track = useLib((l) => l.tracks[current]);
  useEffect(() => {
    const timer = setInterval(() => set(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const clock = now.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return (
    <div className="room-info">
      <div>
        <span>&gt;_</span>{" "}
        {session ? "Focus" : playing ? "Đang phát" : "DevTune"}
      </div>
      <time>{clock}</time>
      <strong>{track?.title ?? "Chưa chọn bài hát"}</strong>
      <small>{track?.author}</small>
    </div>
  );
}
