import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Headphones,
  Image,
  Maximize2,
  Minimize2,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
import { makeCity, roofPosition } from "../city";
import { LiveScene } from "../Wallpaper";
import { ActivePet } from "../PixelPet";
import { usePet } from "../petStore";
import { lookOf, sizes } from "../pet";
import { Modal } from "../ui";
import { toast, usePlayer } from "../store";
import { DeskBoard } from "./DeskBoard";
import { ClockPanel, DayCount } from "./ClockPanel";
import { scenes, type Scene } from "./board";
import { useBoard, changeScene } from "./state";
import "./workspace.css";

const cityOptions = {
  city: { wallpaper: "neon", hour: 21 },
  rain: { wallpaper: "rain", hour: 23 },
  dawn: { wallpaper: "auto", hour: 6 },
  day: { wallpaper: "auto", hour: 10 },
} as const;

function Thumbnail({ scene }: { scene: Exclude<Scene, "studio"> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext("2d");
    if (!ctx || !el) return;
    const { wallpaper, hour } = cityOptions[scene];
    const paint = makeCity(
      el.width,
      el.height,
      wallpaper,
      0,
      hour,
      roofPosition(el.width, el.height, "wide"),
    );
    paint(ctx, 1);
  }, [scene]);
  return <canvas width={208} height={108} ref={ref} aria-hidden />;
}
function BackgroundPicker({ close }: { close: () => void }) {
  const active = useBoard((s) => s.scene);
  return (
    <Modal className="dt-scenes" title="Không gian tập trung" close={close}>
      <div className="dt-scene-gallery">
        {(Object.keys(scenes) as Scene[]).map((s) => (
          <button
            key={s}
            aria-pressed={active === s}
            onClick={() => {
              changeScene(s);
              close();
            }}
          >
            {s === "studio" ? (
              <img src="/focus-studio.webp" alt="" />
            ) : (
              <Thumbnail scene={s} />
            )}
            <span>
              {scenes[s]}
              {s === active && <Check size={16} />}
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
function WorkBackdrop({ pet }: { pet: () => void }) {
  const scene = useBoard((s) => s.scene);
  const friend = usePet();
  const scale = sizes.find((s) => s.id === friend.size)!.factor;
  return (
    <div className="dt-bg" data-scene={scene}>
      {scene === "studio" ? (
        <div className="dt-studio">
          <div className="dt-sky" aria-hidden>
            {Array.from({ length: 18 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37 + 7) % 100) + "%",
                  top: ((i * i * 3 + 7 * i + 11) % 100) + "%",
                  animationDelay: -i * 0.83 + "s",
                }}
              />
            ))}
          </div>
          {friend.rooftop && (
            <button
              className="dt-friend"
              style={{ width: scale * 5.8 + "%" }}
              title="Pixel Pet"
              aria-label={"Tùy chỉnh " + lookOf(friend).name}
              onClick={pet}
            >
              <ActivePet pet={friend} />
            </button>
          )}
        </div>
      ) : (
        <LiveScene room cover={0} openPet={pet} {...cityOptions[scene]} />
      )}
    </div>
  );
}

type Props = {
  close: () => void;
  openMusic: () => void;
  openPet: () => void;
  title: string;
  hasMusic: boolean;
};
function fullScreen() {
  if (document.fullscreenElement)
    void document.exitFullscreen().catch(() => {});
  else if (document.fullscreenEnabled)
    void document.documentElement
      .requestFullscreen()
      .catch(() => toast("Trình duyệt chưa cho phép toàn màn hình."));
}
export default function Workspace({
  close,
  title,
  hasMusic,
  openMusic,
  openPet,
}: Props) {
  const [show, set] = useState(true);
  const [large, expand] = useState(false);
  const [gallery, pick] = useState(false);
  const [full, updateFull] = useState(!!document.fullscreenElement);
  const scene = useBoard((s) => s.scene);
  const songPlan = usePlayer((p) => p.focus);
  const input = useRef<HTMLInputElement>(null);
  const leave = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    leave.current?.focus({ preventScroll: true });
    const onFull = () => updateFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFull);
    return () => document.removeEventListener("fullscreenchange", onFull);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        e.isComposing ||
        document.querySelector("dialog[open]")
      )
        return;
      const editing =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement;
      if (e.key === "Escape") {
        if (editing) {
          (e.target as HTMLElement).blur();
          return;
        }
        if (document.fullscreenElement) {
          fullScreen();
          return;
        }
        if (large && show) {
          expand(false);
          return;
        }
        close();
      } else if (!editing && e.key.toLowerCase() === "f") {
        e.preventDefault();
        fullScreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, show, large]);
  const toggle = show ? "Ẩn sổ tay" : "Hiện sổ tay";
  const fullscreen = full ? "Thoát toàn màn hình" : "Toàn màn hình";
  function add() {
    set(true);
    expand(false);
    requestAnimationFrame(() => {
      input.current?.focus({ preventScroll: true });
      input.current?.scrollIntoView({ block: "nearest" });
    });
  }
  return (
    <div className="dt-workspace" data-open={show}>
      <WorkBackdrop pet={openPet} />
      <header className="dt-header">
        <div className="dt-left">
          <button
            className="dt-tool dt-back"
            ref={leave}
            onClick={close}
            aria-label="Trở về thư viện"
            title="Trở về thư viện · Esc"
          >
            <ArrowLeft size={19} />
          </button>
          <img src="/logo.svg" alt="DevTune" />
          <h1>Focus</h1>
          <DayCount />
        </div>
        <div className="dt-tools">
          {hasMusic && (
            <button
              className="dt-tool dt-music"
              title={"Xếp nhạc theo thời lượng · " + title}
              aria-label="Xếp nhạc theo thời lượng"
              onClick={openMusic}
              data-active={!!songPlan}
            >
              <Headphones size={17} />
              <span>{songPlan ? "Nhạc Focus" : "Xếp nhạc"}</span>
            </button>
          )}
          <button
            className="dt-tool dt-scene"
            title="Đổi không gian"
            aria-label="Đổi không gian"
            onClick={() => pick(true)}
          >
            <Image size={17} />
            <span>{scenes[scene]}</span>
            <ChevronDown size={14} />
          </button>
          <button
            className="dt-tool"
            title={toggle}
            aria-label={toggle}
            aria-expanded={show}
            onClick={() => set(!show)}
          >
            {show ? (
              <PanelRightClose size={17} />
            ) : (
              <PanelRightOpen size={17} />
            )}
          </button>
          {document.fullscreenEnabled && (
            <button
              className="dt-tool dt-full"
              title={fullscreen + " · F"}
              aria-label={fullscreen}
              onClick={fullScreen}
            >
              {full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>
          )}
        </div>
      </header>
      <ClockPanel add={add} />
      <DeskBoard field={input} large={large} expand={expand} />
      {gallery && <BackgroundPicker close={() => pick(false)} />}
    </div>
  );
}
