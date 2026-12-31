import { useEffect, useRef, useState, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { useMini } from "./miniState";
import {
  Check,
  GripHorizontal,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Timer,
  X,
  Volume2,
} from "lucide-react";
import { copyStyles, pip } from "../FloatingPlayer";
import { ActivePet } from "../PixelPet";
import { usePet } from "../petStore";
import { advance, toggle } from "../playback";
import { toast, useLib, usePlayer } from "../store";
import { themeStyle } from "../theme";
import { goal } from "./board";
import { changeTasks, timerAction, useBoard, useDeskClock } from "./state";
import { clockName, displayTime, countingUp } from "./timer";
import { stopAmbience, useAmbience } from "./ambience";
import "./mini.css";

const set = useMini.setState;
function closeMini() {
  useMini.getState().child?.close();
  set({ open: false, child: null, busy: false });
}
export async function toggleMini() {
  const { open, busy } = useMini.getState();
  if (busy) return;
  if (open) return closeMini();
  set({ busy: true });
  const inside = () => set({ open: true, child: null, busy: false });
  if (!pip) {
    inside();
    return;
  }
  let child: Window | undefined;
  try {
    child = await pip.requestWindow({ width: 355, height: 222 });
    const doc = child.document;
    doc.title = "DevTune · Mini Focus";
    doc.documentElement.lang = "vi";
    doc.body.style.cssText = "margin:0;overflow:auto;background:#11111d";
    copyStyles(doc);
    child.addEventListener(
      "pagehide",
      () => {
        if (useMini.getState().child === child)
          set({ open: false, child: null, busy: false });
      },
      { once: true },
    );
    set({ child, open: true, busy: false });
  } catch {
    child?.close();
    inside();
    toast("Trình duyệt chưa cho phép cửa sổ nổi. Mini Focus đang ở trong tab.");
  }
}
type Point = { x: number; y: number };
function WindowContents({ embedded }: { embedded: boolean }) {
  const { timer, seconds } = useDeskClock();
  const active = timer.status === "running";
  const finish = countingUp(timer);
  const item = useBoard((s) => goal(s.board));
  const pet = usePet();
  const id = usePlayer((s) => s.current),
    playing = usePlayer((s) => s.playing);
  const track = useLib((l) => l.tracks[id]);
  const { theme, accent, glass, animated } = useLib();
  const ambience = useAmbience((s) => s.active);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<Point | null>(null);
  const [pos, place] = useState<Point | null>(null);
  function bound(point: Point) {
    const el = box.current;
    if (!el) return point;
    return {
      x: Math.max(0, Math.min(innerWidth - el.offsetWidth, point.x)),
      y: Math.max(0, Math.min(innerHeight - el.offsetHeight, point.y)),
    };
  }
  useEffect(() => {
    if (!embedded) return;
    const move = () => place((old) => old && bound(old));
    window.addEventListener("resize", move);
    return () => window.removeEventListener("resize", move);
  }, [embedded]);
  function begin(e: PointerEvent<HTMLElement>) {
    if (!embedded || e.button !== 0 || !box.current) return;
    const { left, top } = box.current.getBoundingClientRect();
    drag.current = { x: e.clientX - left, y: e.clientY - top };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  const label = active
    ? "Tạm dừng"
    : timer.status === "paused"
      ? "Tiếp tục"
      : "Bắt đầu";
  return (
    <div
      role="region"
      aria-label="Mini Focus"
      ref={box}
      className={"dt-mini" + (animated ? " motion" : "")}
      data-embedded={embedded}
      style={{
        ...themeStyle({ theme, accent, glass }),
        ...(embedded && pos ? { left: pos.x, top: pos.y, right: "auto" } : {}),
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") closeMini();
      }}
    >
      <div className="dt-mini-head">
        <div
          onPointerDown={begin}
          onPointerMove={(e) => {
            if (drag.current)
              place(
                bound({
                  x: e.clientX - drag.current.x,
                  y: e.clientY - drag.current.y,
                }),
              );
          }}
          onLostPointerCapture={() => (drag.current = null)}
          title={embedded ? "Kéo để di chuyển trong trang" : "Mini Focus"}
        >
          {embedded ? <GripHorizontal size={17} /> : <Timer size={16} />}Mini
          Focus <span> / {clockName(timer)}</span>
        </div>
        {ambience && (
          <button
            aria-label="Tắt âm nền"
            title="Tắt âm nền"
            onClick={stopAmbience}
          >
            <Volume2 size={16} />
          </button>
        )}
        <button aria-label="Đóng Mini Focus" onClick={closeMini}>
          <X size={16} />
        </button>
      </div>
      <div className="dt-mini-time">
        {pet.show && <ActivePet pet={pet} />}
        <strong role="timer" data-long={seconds >= 6000}>
          {displayTime(seconds)}
        </strong>
        <button
          className="dt-mini-run"
          aria-label={label + " đồng hồ"}
          title={label}
          onClick={() => timerAction({ type: active ? "pause" : "start" })}
        >
          {active ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <button
          disabled={finish && !seconds}
          title={finish ? "Kết thúc Flowtime" : "Bỏ qua phiên"}
          aria-label={finish ? "Kết thúc Flowtime" : "Bỏ qua phiên"}
          onClick={() => timerAction({ type: finish ? "finish" : "skip" })}
        >
          {finish ? (
            <Square size={16} fill="currentColor" />
          ) : (
            <SkipForward size={17} />
          )}
        </button>
      </div>
      <div className="dt-mini-task">
        {item ? (
          <button
            aria-label={"Hoàn thành " + item.text}
            title={item.text}
            onClick={() => changeTasks({ type: "check", id: item.id })}
          >
            <Check size={14} />
            <span>{item.text}</span>
          </button>
        ) : (
          <span>
            {timer.count} phiên hôm nay ·{" "}
            {timer.completed ? "Đã xong phiên trước" : "Chưa chọn mục tiêu"}
          </span>
        )}
      </div>
      <div className="dt-mini-track">
        <span title={track?.title}>{track?.title || "Chưa chọn nhạc"}</span>
        <button
          disabled={!track}
          aria-label="Bài trước"
          onClick={() => advance(-1)}
        >
          <SkipBack size={15} fill="currentColor" />
        </button>
        <button
          disabled={!track}
          aria-label={playing ? "Tạm dừng nhạc" : "Phát nhạc"}
          onClick={toggle}
        >
          {playing ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
        </button>
        <button
          disabled={!track}
          aria-label="Bài tiếp theo"
          onClick={() => advance(1)}
        >
          <SkipForward size={15} fill="currentColor" />
        </button>
      </div>
    </div>
  );
}
export default function MiniFocus() {
  const { open, child } = useMini();
  useEffect(() => {
    window.addEventListener("pagehide", closeMini);
    return () => window.removeEventListener("pagehide", closeMini);
  }, []);
  if (!open) return null;
  return child ? (
    createPortal(<WindowContents embedded={false} />, child.document.body)
  ) : (
    <WindowContents embedded />
  );
}
