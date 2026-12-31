import { useMemo, useState } from "react";
import {
  Timer,
  Flag,
  Play,
  Pause,
  ChevronRight,
  Square,
  ListMusic,
  Check,
  Repeat2,
} from "lucide-react";
import { clock, type Track } from "./model";
import {
  eligible,
  focusPresets,
  maxMinutes,
  planFocus,
  focusProgress,
  type FocusOptions,
} from "./focus";
import { useLib, usePlayer, lib } from "./store";
import { runFocus, endFocus, toggle } from "./playback";
import { storageKey } from "./account/session";
import { timerAction, useDeskClock } from "./desk/state";
import { Cover, Modal } from "./ui";
import "./focus.css";

function defaults(source: string, items: Track[]): FocusOptions {
  const last = items.at(-1);
  const fallback = {
    minutes: 25,
    twice: true,
    last: last && eligible(last) && last.duration <= 1500 ? last.id : "",
  };
  try {
    const saved = JSON.parse(
      localStorage.getItem(storageKey("devtune-focus-" + source)) ?? "null",
    );
    if (
      saved &&
      Number.isInteger(saved.minutes) &&
      saved.minutes >= 1 &&
      saved.minutes <= maxMinutes
    )
      return {
        minutes: saved.minutes,
        twice: !!saved.twice,
        last: items.some((t) => t.id === saved.last && eligible(t))
          ? saved.last
          : "",
      };
  } catch {
    /* Defaults also work with storage disabled. */
  }
  return fallback;
}
export function FocusDialog({
  source,
  title,
  ids,
  close,
}: {
  source: string;
  title: string;
  ids: string[];
  close: () => void;
}) {
  const tracks = useLib((l) => l.tracks);
  const items = useMemo(
    () => ids.map((id) => tracks[id]).filter(Boolean),
    [ids, tracks],
  );
  const [init] = useState(() => defaults(source, items));
  const timer = useDeskClock((s) => s.timer);
  const [duration, setDuration] = useState(() =>
    String(
      timer.status === "idle"
        ? timer.settings[timer.phase]
        : Math.ceil(useDeskClock.getState().seconds / 60),
    ),
  );
  const [last, setLast] = useState(() =>
    items.some((t) => t.id === init.last && t.duration <= Number(duration) * 60)
      ? init.last
      : "",
  );
  const [withClock, together] = useState(false);
  const [twice, setTwice] = useState(init.twice);
  const minutes = Number(duration);
  const valid =
    Number.isInteger(minutes) && minutes >= 1 && minutes <= maxMinutes;
  const limit = valid ? minutes * 60 : 0;
  const plan = useMemo(
    () => planFocus(items, limit, twice, last),
    [items, limit, twice, last],
  );
  const turns = plan.ids.reduce((sum, id) => sum + plan.plays[id], 0);
  const ok = !!plan.ids.length && valid;
  const session = usePlayer((p) => p.focus);
  function submit() {
    if (!ok || !runFocus(source, title, ids, { minutes, twice, last })) return;
    try {
      localStorage.setItem(
        storageKey("devtune-focus-" + source),
        JSON.stringify({ minutes, twice, last }),
      );
    } catch {
      /* Optional */
    }
    if (
      withClock &&
      timer.status === "idle" &&
      timer.settings[timer.phase] === minutes
    )
      timerAction({ type: "start" });
    close();
  }
  return (
    <Modal title="Xếp nhạc Focus" close={close}>
      <form
        className="focus-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="focus-preview" aria-live="polite">
          <span className="focus-source">
            <Timer size={15} />
            <span>{title}</span>
          </span>
          <div className="focus-total">
            <strong>{clock(plan.total)}</strong>
            {ok &&
              (limit === plan.total ? (
                <span className="exact">
                  <Check size={13} />
                  Vừa đủ
                </span>
              ) : (
                <span>Còn {clock(limit - plan.total)}</span>
              ))}
          </div>
          <span>
            {plan.ids.length} bài · {turns} lượt phát
          </span>
        </div>
        <div className="focus-options">
          <div
            className="focus-durations"
            role="group"
            aria-label="Thời gian tập trung"
          >
            {focusPresets.map((n) => (
              <button
                type="button"
                key={n}
                aria-label={n + " phút"}
                aria-pressed={n === minutes}
                onClick={() => setDuration(String(n))}
              >
                {n}
                <span>p</span>
              </button>
            ))}
            <label>
              <input
                type="number"
                min="1"
                max={maxMinutes}
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                aria-label="Số phút tùy chỉnh"
              />{" "}
              phút
            </label>
          </div>
          <div className="focus-rules">
            <label className="focus-last">
              <Flag size={15} />
              Bài kết
              <select
                value={last}
                aria-label="Bài kết"
                onChange={(e) => setLast(e.target.value)}
              >
                <option value="">Tự chọn</option>
                {items.filter(eligible).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={twice}
                onChange={(e) => setTwice(e.target.checked)}
              />
              Tối đa 2 lượt/bài
            </label>
            {timer.status === "idle" &&
              timer.settings[timer.phase] === minutes && (
                <label>
                  <input
                    type="checkbox"
                    checked={withClock}
                    onChange={(e) => together(e.currentTarget.checked)}
                  />
                  Bắt đầu đồng hồ cùng nhạc
                </label>
              )}
          </div>
        </div>
        {ok ? (
          <div className="focus-plan">
            <div className="focus-strip" aria-hidden="true">
              {plan.ids.map((id, i) => (
                <i
                  key={id}
                  style={{
                    flex: tracks[id].duration * plan.plays[id],
                    backgroundColor: stripColors[i % stripColors.length],
                  }}
                />
              ))}
              {limit > plan.total && <i style={{ flex: limit - plan.total }} />}
            </div>
            <ol>
              {plan.ids.map((id, i) => (
                <li key={id}>
                  <i
                    style={{
                      backgroundColor: stripColors[i % stripColors.length],
                    }}
                  />
                  <Cover track={tracks[id]} />
                  <span title={tracks[id].title}>{tracks[id].title}</span>
                  {id === last && <Flag size={13} aria-label="Bài kết" />}
                  {plan.plays[id] > 1 && (
                    <b>
                      <Repeat2 size={14} />
                      2×
                    </b>
                  )}
                  <time>{clock(tracks[id].duration)}</time>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <p role="alert">
            {!valid
              ? "Chọn thời gian từ 1 đến " + maxMinutes + " phút."
              : plan.invalidEnd
                ? "Bài kết quá dài hoặc chưa có thời lượng. Hãy chọn bài khác."
                : "Chưa có bài nào vừa với phiên này. Hãy tăng thời gian hoặc đổi playlist."}
          </p>
        )}
        <p className="focus-note">
          {plan.skipped > 0 &&
            "Bỏ qua " +
              plan.skipped +
              " bài trực tiếp hoặc chưa rõ thời lượng. "}
          Đồng hồ và nhạc chạy độc lập. Lượt lặp chỉ áp dụng cho lần xếp nhạc
          này.
        </p>
        <button type="submit" className="primary" disabled={!ok}>
          <Play size={16} fill="currentColor" />
          {session ? "Phát danh sách mới" : "Phát nhạc"}
          {ok && " · " + clock(plan.total)}
        </button>
        {session && (
          <button
            type="button"
            className="action"
            onClick={() => {
              endFocus();
              close();
            }}
          >
            <Square size={15} />
            Kết thúc nhạc Focus
          </button>
        )}
      </form>
    </Modal>
  );
}

const stripColors = [
  "#be9dff",
  "#899eff",
  "#60d1cf",
  "#dc8be5",
  "#9191f5",
  "#f0adbc",
];

export function FocusBar({ queue }: { queue: () => void }) {
  const session = usePlayer((p) => p.focus);
  const playing = usePlayer((p) => p.playing);
  const current = usePlayer((p) => p.current);
  const round = usePlayer((p) => p.round);
  const time = usePlayer((p) => Math.floor(p.time));
  if (!session) return null;
  const done = focusProgress(session, lib().tracks, current, round, time);
  const total = session.spent + session.plan.total;
  const remain = clock(Math.max(0, total - done));
  return (
    <div className="focus-bar" role="group" aria-label="Phiên Focus">
      <button
        type="button"
        onClick={queue}
        className="focus-clock"
        title={"Hàng đợi · " + session.label}
      >
        <Timer size={17} />
        <strong>Focus</strong>
        <span>{remain}</span>
        <small>còn lại</small>
        <ChevronRight size={14} />
      </button>
      <progress value={done} max={total} aria-label="Tiến độ phiên" />
      <button
        type="button"
        className="icon"
        onClick={queue}
        title="Hàng đợi Focus"
      >
        <ListMusic size={17} />
      </button>
      <button
        type="button"
        className="icon"
        onClick={toggle}
        title={playing ? "Tạm dừng Focus" : "Tiếp tục Focus"}
      >
        {playing ? <Pause size={15} /> : <Play size={15} />}
      </button>
      <button
        type="button"
        className="icon end-focus"
        aria-label="Kết thúc Focus"
        title="Kết thúc Focus"
        onClick={() => endFocus()}
      >
        <Square size={14} fill="currentColor" />
      </button>
    </div>
  );
}
