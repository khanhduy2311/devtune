import { useEffect } from "react";
import { CircleCheck, Timer, Pause } from "lucide-react";
import { useDeskClock } from "./state";
import { completedLabel, displayTime, phases } from "./timer";
import "./status.css";

// Keep the per-second subscription off the rest of the music library.
export function DeskStatus({
  open,
  title,
}: {
  open: () => void;
  title: string;
}) {
  const { timer, seconds } = useDeskClock();
  const paused = timer.status === "paused";
  const visible = timer.status !== "idle" || !!timer.completed;
  const time = displayTime(seconds);
  const hint = timer.completed
    ? completedLabel(timer.completed)
    : (paused ? "Tạm dừng · " : "") + time + " · " + phases[timer.phase];
  const Icon = timer.completed ? CircleCheck : paused ? Pause : Timer;
  useEffect(() => {
    document.title = visible ? hint + " · " + title : title;
  }, [visible, hint, title]);
  if (!visible) return null;
  return (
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
  );
}
