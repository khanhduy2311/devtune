import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Timer, Flag, Flame, Trash2 } from "lucide-react";
import { styleVar } from "../ui";
import { shiftDay } from "../listening";
import { showTool } from "./tools";
import { downloadText } from "./download";
import { useDeskClock, timerAction } from "./state";
import {
  emptyLog,
  focusStats,
  durationText,
  lastDays,
  statsCSV,
  type Progress,
} from "./progress";

const ranges = [7, 30, 365];
const grade = (seconds: number) =>
  !seconds
    ? 0
    : seconds < 15 * 60
      ? 1
      : seconds < 45 * 60
        ? 2
        : seconds < 90 * 60
          ? 3
          : 4;
const date = (day: string) => day.split("-").reverse().join("/");
function Calendar({ today, progress }: { today: string; progress: Progress }) {
  const [day, pick] = useState(today);
  const scroll = useRef<HTMLDivElement>(null);
  const { series, months, pad } = useMemo(() => {
    const series = lastDays(365, today);
    const pad = (new Date(series[0] + "T12:00:00").getDay() + 6) % 7;
    const months = series
      .map((d, i) => ({ day: d, col: Math.floor((pad + i) / 7) + 1 }))
      .filter(({ day, col }) => day.endsWith("-01") && col <= 51);
    return { series, months, pad };
  }, [today]);
  useEffect(() => {
    const el = scroll.current;
    // The parent dialog isn't visible until its effect runs.
    const frame = requestAnimationFrame(() => {
      if (el) el.scrollLeft = el.scrollWidth;
    });
    return () => cancelAnimationFrame(frame);
  }, [today]);
  const active = series.includes(day) ? day : today;
  const log = progress[active] ?? emptyLog;
  return (
    <div className="dt-year">
      <div className="ds-split">
        <b>365 ngày qua</b>
        <div
          className="dt-map-key"
          aria-label="Màu đậm dần theo thời gian tập trung"
        >
          <small>Ít</small>
          {[0, 1, 2, 3, 4].map((level) => (
            <i key={level} data-grade={level} />
          ))}
          <small>Nhiều</small>
        </div>
      </div>
      <div ref={scroll} className="dt-map-scroll">
        <div
          className="dt-map"
          role="group"
          aria-label="Số phút tập trung từng ngày"
        >
          {months.map(({ day, col }) => (
            <small
              key={day}
              style={{ gridColumn: col + 1 + " / span 3", gridRow: 1 }}
            >
              T{Number(day.slice(5, 7))}
            </small>
          ))}
          {["T2", "T4", "T6", "CN"].map((name, i) => (
            <small key={name} style={{ gridColumn: 1, gridRow: 2 + i * 2 }}>
              {name}
            </small>
          ))}
          {series.map((d, i) => {
            const log = progress[d] ?? emptyLog;
            const label =
              date(d) +
              " · " +
              log.count +
              " phiên · " +
              durationText(log.seconds);
            return (
              <button
                key={d}
                style={{
                  gridRow: 2 + ((pad + i) % 7),
                  gridColumn: 2 + Math.floor((pad + i) / 7),
                }}
                data-day={d}
                data-grade={grade(log.seconds)}
                aria-pressed={d === active}
                aria-label={label}
                title={label}
                tabIndex={d === active ? 0 : -1}
                onClick={() => pick(d)}
                onFocus={() => pick(d)}
                onKeyDown={(event) => {
                  const delta = (
                    {
                      ArrowDown: 1,
                      ArrowUp: -1,
                      ArrowLeft: -7,
                      ArrowRight: 7,
                    } as Record<string, number>
                  )[event.key];
                  if (!delta) return;
                  event.preventDefault();
                  const next = shiftDay(d, delta);
                  scroll.current
                    ?.querySelector<HTMLButtonElement>(
                      '[data-day="' + next + '"]',
                    )
                    ?.focus();
                }}
              />
            );
          })}
        </div>
      </div>
      <div className="ds-split dt-map-detail">
        <small>
          {date(active)} · {log.count} phiên · {durationText(log.seconds)}
        </small>
        <button onClick={() => showTool("garden")}>Xem vườn ↗</button>
      </div>
    </div>
  );
}
export function FocusAnalytics() {
  const { progress, day } = useDeskClock((s) => s.timer);
  const [days, period] = useState(7);
  const [clearing, requestClear] = useState(false);
  const { total, best, activeDays, streak, longest } = useMemo(
    () => focusStats(progress, days, day),
    [progress, days, day],
  );
  const flow = total.seconds ? (total.flowSeconds * 100) / total.seconds : 0;
  const hasHistory = !!Object.keys(progress).length;
  return (
    <div className="dt-stack">
      <div className="ds-split">
        <div className="ds-switch" role="group" aria-label="Khoảng thời gian">
          {ranges.map((n) => (
            <button aria-pressed={days === n} key={n} onClick={() => period(n)}>
              {n} ngày
            </button>
          ))}
        </div>
        <button
          className="ds-btn"
          title="Tải toàn bộ dữ liệu Focus"
          disabled={!hasHistory}
          onClick={() =>
            downloadText(
              "devtune-focus-" + day + ".csv",
              "\uFEFF" + statsCSV(progress),
              "text/csv",
            )
          }
        >
          <Download size={16} />
          CSV
        </button>
      </div>
      <div className="dt-metrics">
        <div>
          <span>
            <Timer size={16} />
            Thời gian
          </span>
          <b>{durationText(total.seconds)}</b>
          <small>{activeDays} ngày hoạt động</small>
        </div>
        <div>
          <span>
            <Flag size={16} />
            Số phiên
          </span>
          <b>{total.count}</b>
          <small>
            {total.count
              ? "TB " + durationText(Math.round(total.seconds / total.count))
              : "Chưa có phiên"}
          </small>
        </div>
        <div>
          <span>
            <Flame size={16} />
            Chuỗi hiện tại
          </span>
          <b>{streak} ngày</b>
          <small>Kỷ lục {longest} ngày</small>
        </div>
      </div>
      <div className="dt-breakdown">
        <div className="ds-split">
          <span>
            Pomodoro <small>· {total.count - total.flows} phiên</small>
            <b>{durationText(total.seconds - total.flowSeconds)}</b>
          </span>
          <span>
            Flowtime <small>· {total.flows} phiên</small>
            <b>{durationText(total.flowSeconds)}</b>
          </span>
        </div>
        <div
          className="dt-split-track"
          data-empty={!total.seconds}
          style={styleVar("flow", flow + "%")}
        />
        <p>
          {total.count
            ? "Ngày tập trung nhất · " +
              date(best.day) +
              " · " +
              durationText(best.seconds)
            : "Hoàn thành một Pomodoro hoặc bấm Xong trong Flowtime để ghi nhận thời gian."}
        </p>
      </div>
      <Calendar today={day} progress={progress} />
      {clearing ? (
        <div className="ds-stack-sm" role="alert">
          <p>
            Xóa toàn bộ lịch sử Focus và chuỗi ngày trên máy này? Cây vẫn giữ
            mức tăng trưởng. Thao tác này không thể hoàn tác.
          </p>
          <div className="ds-row">
            <button className="ds-btn" onClick={() => requestClear(false)}>
              Hủy
            </button>
            <button
              className="ds-btn ds-danger"
              onClick={() => {
                timerAction({ type: "clearHistory" });
                requestClear(false);
              }}
            >
              Xóa lịch sử Focus
            </button>
          </div>
        </div>
      ) : (
        <div className="ds-split">
          <p className="ds-note">
            Tính theo ngày kết thúc phiên trên máy này. Chuỗi và kỷ lục được
            tính trên toàn bộ lịch sử. Mỗi ô đậm dần ở mốc 15, 45 và 90 phút.
          </p>
          {hasHistory && (
            <button
              className="ds-btn ds-icon"
              aria-label="Xóa thống kê Focus"
              title="Xóa thống kê Focus"
              onClick={() => requestClear(true)}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
