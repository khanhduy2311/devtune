import { showTool } from "./tools";
import { useEffect, useState } from "react";
import {
  Infinity as FlowIcon,
  Square,
  Bell,
  Check,
  Coffee,
  Flag,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Timer,
  TreePine,
  X,
  Target,
} from "lucide-react";
import { Modal } from "../ui";
import { durationText } from "./progress";
import { goal } from "./board";
import { useBoard, changeTasks, timerAction, useDeskClock } from "./state";
import { focusPresets } from "../focus";
import {
  cycleLength,
  completedLabel,
  displayTime,
  phases,
  countingUp,
  clockMinutes,
  clockName,
  flowBreak,
  validMinutes,
  defaults,
  maxTime,
  type Phase,
} from "./timer";

const modes = Object.keys(phases) as Phase[];
const icons = { work: Timer, short: Coffee, long: TreePine };
function Settings({ close }: { close: () => void }) {
  const t = useDeskClock((s) => s.timer);
  const [values, set] = useState(() => ({
    work: String(t.settings.work),
    short: String(t.settings.short),
    long: String(t.settings.long),
  }));
  const [auto, automatic] = useState(t.settings.auto);
  const [bell, chime] = useState(t.settings.bell);
  const settings = {
    work: Number(values.work),
    short: Number(values.short),
    long: Number(values.long),
    auto,
    bell,
  };
  const valid = modes.every((m) => validMinutes(settings[m]));
  const reset =
    valid &&
    !t.flow &&
    t.status !== "idle" &&
    settings[t.phase] !== t.settings[t.phase];
  return (
    <Modal title="Cài đặt đồng hồ" className="dt-clock-settings" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!valid) return;
          timerAction({ type: "settings", settings });
          close();
        }}
      >
        {t.flow && (
          <p>Flowtime đếm xuôi. Thời lượng bên dưới áp dụng cho Pomodoro.</p>
        )}
        <div
          className="dt-presets"
          role="group"
          aria-label="Thời gian tập trung"
        >
          {focusPresets.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={settings.work === n}
              onClick={() => set({ ...values, work: String(n) })}
            >
              {n} phút
            </button>
          ))}
        </div>
        <div className="dt-minutes">
          {modes.map((phase) => (
            <label key={phase}>
              {phases[phase]}
              <span>
                <input
                  aria-label={phases[phase] + " (phút)"}
                  type="number"
                  inputMode="numeric"
                  step={1}
                  min={1}
                  max={maxTime}
                  required
                  onFocus={(e) => e.currentTarget.select()}
                  value={values[phase]}
                  onChange={(e) => set({ ...values, [phase]: e.target.value })}
                />
                phút
              </span>
            </label>
          ))}
        </div>
        <label className="dt-toggle-option">
          <RotateCcw size={18} />
          <span>
            <b>Tự chuyển phiên</b>
            <small>
              Luân phiên làm việc và nghỉ. Dừng sau lần nghỉ dài cuối chu kỳ 4
              phiên.
            </small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={auto}
            onChange={(e) => automatic(e.currentTarget.checked)}
            aria-label="Tự chuyển phiên"
          />
        </label>
        <label className="dt-toggle-option">
          <Bell size={18} />
          <span>
            <b>Chuông báo</b>
            <small>Phát một tiếng chuông nhẹ khi hết giờ.</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={bell}
            onChange={(e) => chime(e.currentTarget.checked)}
            aria-label="Chuông báo"
          />
        </label>
        {!valid && <p role="alert">Nhập số phút nguyên từ 1 đến {maxTime}.</p>}
        {reset && (
          <p role="status">Đổi thời lượng sẽ đặt lại phiên hiện tại.</p>
        )}
        <div className="dt-settings-actions">
          <button
            type="button"
            onClick={() => {
              set({
                work: String(defaults.work),
                short: String(defaults.short),
                long: String(defaults.long),
              });
              chime(defaults.bell);
              automatic(defaults.auto);
            }}
          >
            <RotateCcw size={15} />
            Mặc định
          </button>
          <button className="primary" type="submit" disabled={!valid}>
            <Check size={16} />
            {reset ? "Lưu và đặt lại" : "Lưu"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function DayCount() {
  const t = useDeskClock((s) => s.timer);
  return (
    <button
      className="dt-today"
      onClick={() => showTool("analytics")}
      title="Thống kê các phiên tập trung đã hoàn tất"
    >
      <Flag size={14} />
      <span>Hôm nay</span> <b>{t.count} phiên</b>
      <i /> <b>{durationText(t.progress[t.day]?.seconds ?? t.minutes * 60)}</b>
    </button>
  );
}
function Objective({ add }: { add: () => void }) {
  const board = useBoard((s) => s.board);
  const item = goal(board);
  if (!item)
    return (
      <button className="dt-goal dt-no-goal" onClick={add}>
        {board.tasks.length ? (
          <>
            <Check size={16} />
            Đã xong mọi việc
          </>
        ) : (
          <>
            <Target size={16} />
            Đặt mục tiêu cho phiên
          </>
        )}
      </button>
    );
  return (
    <div className="dt-goal">
      <button
        onClick={() => changeTasks({ type: "check", id: item.id })}
        aria-label="Hoàn thành mục tiêu"
        title="Hoàn thành mục tiêu"
      >
        <Check size={14} />
      </button>
      <span title={item.text}>{item.text}</span>
    </div>
  );
}
export function ClockPanel({ add }: { add: () => void }) {
  const { timer: t, seconds } = useDeskClock();
  const [edit, settings] = useState(false);
  const running = t.status === "running";
  const [switchTo, confirm] = useState<Phase | "flow">();
  const up = countingUp(t);
  const progress = up
    ? (seconds % 60) / 60
    : 1 - seconds / (clockMinutes(t) * 60);
  const change = (phase: Phase | "flow") =>
    timerAction(phase === "flow" ? { type: "flow" } : { type: "phase", phase });
  const round = t.phase === "work" ? t.round + 1 : Math.max(1, t.round);
  const label = running
    ? "Tạm dừng"
    : t.status === "paused"
      ? "Tiếp tục"
      : "Bắt đầu";
  useEffect(() => {
    confirm(undefined);
  }, [t.phase, t.status, t.flow]);
  function choose(phase: Phase | "flow") {
    if (phase === (t.flow ? "flow" : t.phase)) {
      confirm(undefined);
      return;
    }
    if (t.status !== "idle") {
      confirm(phase);
      return;
    }
    change(phase);
  }
  return (
    <div className="dt-clock" data-phase={t.phase} data-flow={t.flow}>
      <div className="dt-modes" role="group" aria-label="Chọn chế độ đếm giờ">
        {modes.map((m) => {
          const Icon = icons[m];
          return (
            <button
              key={m}
              type="button"
              aria-pressed={!t.flow && t.phase === m}
              title={phases[m] + " · " + t.settings[m] + " phút"}
              onClick={() => choose(m)}
            >
              <Icon size={15} />
              {phases[m]}
            </button>
          );
        })}
        <button
          type="button"
          aria-pressed={t.flow}
          title="Flowtime · Đếm từ 0 và gợi ý thời gian nghỉ"
          onClick={() => choose("flow")}
        >
          <FlowIcon size={16} />
          Flowtime
        </button>
      </div>
      <div
        className="dt-digits"
        data-long={seconds >= 6000}
        role="timer"
        aria-label={clockName(t)}
        aria-live="off"
      >
        <button
          title={t.flow ? "Cài đặt đồng hồ" : "Đổi thời lượng"}
          aria-label={
            (t.flow ? "Cài đặt đồng hồ · " : "Đổi thời lượng · ") +
            displayTime(seconds)
          }
          onClick={() => settings(true)}
        >
          {displayTime(seconds)}
        </button>
      </div>
      <div className="dt-track" aria-hidden="true">
        <i style={{ width: Math.max(0, progress * 100) + "%" }} />
      </div>
      <div className="dt-controls">
        <button
          className="dt-small"
          title="Đặt lại đồng hồ"
          aria-label="Đặt lại đồng hồ"
          onClick={() => timerAction({ type: "reset" })}
        >
          <RotateCcw size={17} />
        </button>
        <button
          className="dt-start"
          aria-label={label + " đồng hồ"}
          onClick={() => timerAction({ type: running ? "pause" : "start" })}
        >
          {running ? (
            <Pause size={18} fill="currentColor" />
          ) : (
            <Play size={18} fill="currentColor" />
          )}
          {label}
        </button>
        {up ? (
          <button
            className="dt-small dt-finish"
            title="Kết thúc Flowtime"
            aria-label="Kết thúc Flowtime"
            disabled={!seconds}
            onClick={() => timerAction({ type: "finish" })}
          >
            <Square size={14} fill="currentColor" />
            <span>Xong</span>
          </button>
        ) : (
          <button
            className="dt-small"
            title="Bỏ qua phiên"
            aria-label="Bỏ qua phiên"
            onClick={() => timerAction({ type: "skip" })}
          >
            <SkipForward size={17} />
          </button>
        )}
        <button
          className="dt-small dt-config"
          title="Cài đặt đồng hồ"
          aria-label="Cài đặt đồng hồ"
          onClick={() => settings(true)}
        >
          <SlidersHorizontal size={17} />
        </button>
      </div>
      <div className="dt-session" aria-live="polite">
        {switchTo ? (
          <div className="dt-confirm">
            <span>
              Đặt lại và chuyển sang{" "}
              {switchTo === "flow"
                ? "Flowtime"
                : phases[switchTo].toLowerCase()}
              ?
            </span>
            <button onClick={() => confirm(undefined)}>Hủy</button>
            <button
              onClick={() => {
                change(switchTo);
                confirm(undefined);
              }}
            >
              Chuyển
            </button>
          </div>
        ) : t.flow ? (
          <span>
            {up
              ? t.status === "idle"
                ? "Đếm từ 0 · Bấm Xong để ghi nhận phiên"
                : "Đếm xuôi · Gợi ý nghỉ " + flowBreak(seconds) + " phút"
              : "Đã lưu phiên · Nghỉ " + t.flowRest + " phút"}
          </span>
        ) : t.completed ? (
          <div className="dt-ended">
            <Check size={16} />
            {completedLabel(t.completed)}
            <button
              title="Ẩn thông báo"
              aria-label="Ẩn thông báo"
              onClick={() => timerAction({ type: "dismiss" })}
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <>
            <div className="dt-rounds" aria-hidden="true">
              {Array.from({ length: cycleLength }, (_, n) => (
                <i
                  data-done={n < t.round}
                  data-current={t.phase === "work" && n === t.round}
                  key={n}
                />
              ))}
            </div>
            <span>
              Phiên {round}/{cycleLength}
            </span>
            <i />
            <span>
              {t.phase === "work"
                ? "Tiếp theo · " +
                  (round === cycleLength ? t.settings.long : t.settings.short) +
                  " phút nghỉ"
                : "Sau giờ nghỉ · " + t.settings.work + " phút"}
            </span>
          </>
        )}
      </div>
      <Objective add={add} />
      {edit && <Settings close={() => settings(false)} />}
    </div>
  );
}
