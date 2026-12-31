import { useEffect } from "react";
import { useAmbience, stopAmbience } from "./ambience";
import { AudioLines, CircleCheck, Timer, Pause } from "lucide-react";
import { useDeskClock } from "./state";
import { completedLabel, displayTime, clockName } from "./timer";
import "./status.css";

// Keep the per-second subscription off the rest of the music library.
export function DeskStatus({
  open,
  title,
}: {
  open: () => void;
  title: string;
}) {
  const sounds = useAmbience((s) => s.active);
  const { timer, seconds } = useDeskClock();
  const paused = timer.status === "paused";
  const visible = timer.status !== "idle" || !!timer.completed;
  const time = displayTime(seconds);
  const hint = timer.completed
    ? completedLabel(timer.completed)
    : (paused ? "Tạm dừng · " : "") + time + " · " + clockName(timer);
  const Icon = timer.completed ? CircleCheck : paused ? Pause : Timer;
  useEffect(() => {
    document.title = visible ? hint + " · " + title : title;
  }, [visible, hint, title]);
  if (!visible && !sounds) return null;
  return (
    <div className="dt-return">
      {sounds && (
        <button
          className="dt-badge-open dt-sound-stop"
          title="Tắt âm nền"
          aria-label="Tắt âm nền"
          onClick={stopAmbience}
        >
          <AudioLines size={16} />
        </button>
      )}
      {visible && (
        <button
          type="button"
          className="dt-badge-open"
          onClick={open}
          title={hint}
          aria-label={"Quay lại Focus · " + hint}
        >
          <Icon size={15} />
          {timer.completed ? "Xong" : time}
        </button>
      )}
    </div>
  );
}
