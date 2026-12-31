import { useState, useEffect, useRef } from "react";
import { create } from "zustand";
import {
  ChevronLeft,
  ChevronRight,
  CheckCheck,
  Download,
  NotebookPen,
  Trash2,
  CalendarDays,
  Check,
  X,
} from "lucide-react";
import { shiftDay } from "../listening";
import { useDeskClock, useBoard } from "./state";
import { durationText, isDay, emptyLog } from "./progress";
import {
  recordedDays,
  journalLimit,
  addDoneTasks,
  exportJournal,
  type Entries,
} from "./logbook";
import { loadDesk, saveDesk, deskKey } from "./storage";
import { downloadText } from "./download";

const key = (day: string) => "journal-" + day;
function load() {
  const entries: Entries = {};
  try {
    for (const k of Object.keys(localStorage)) {
      const match = /^devtune-desk-journal-(\d{4}-\d\d-\d\d)-v1/.exec(k);
      if (!match || !isDay(match[1]) || k !== deskKey(key(match[1]))) continue;
      const text = loadDesk(key(match[1]));
      if (typeof text === "string") entries[match[1]] = text;
    }
  } catch {
    /* The editor and download still work without persistent storage. */
  }
  return entries;
}
// Hold unsaved drafts through dialog close if the disk is full. One key per
// date keeps keystrokes independent from the size of the journal.
const useEntries = create(() => ({
  entries: load(),
  failed: new Set<string>(),
}));
function reload() {
  const { failed, entries } = useEntries.getState();
  const fresh = load();
  for (const day of failed) fresh[day] = entries[day];
  useEntries.setState({ entries: fresh });
}
window.addEventListener("storage", (e) => {
  if (!e.key || e.key.startsWith("devtune-desk-journal-")) reload();
});
function write(day: string, value: string) {
  const state = useEntries.getState();
  const entries = { ...state.entries, [day]: value };
  const failed = new Set(state.failed);
  let ok = false;
  if (value) ok = saveDesk(key(day), value);
  else
    try {
      localStorage.removeItem(deskKey(key(day)));
      ok = true;
    } catch {
      /* Report below. */
    }
  if (ok) failed.delete(day);
  else failed.add(day);
  useEntries.setState({ entries, failed });
}
function dateLabel(day: string) {
  return new Date(day + "T12:00:00").toLocaleDateString("vi", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
export function Journal() {
  const today = useDeskClock((s) => s.timer.day);
  const progress = useDeskClock((s) => s.timer.progress);
  const { entries, failed } = useEntries();
  const { board, note } = useBoard();
  const [day, setDay] = useState(today);
  const [confirm, ask] = useState(false);
  const [error, report] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const entry = entries[day] || "";
  const log = progress[day] ?? emptyLog;
  const days = recordedDays(entries);
  const added = addDoneTasks(entry, board.tasks);
  useEffect(() => {
    ask(false);
    report("");
  }, [day]);
  function change(value: string) {
    ask(false);
    if (value.length > journalLimit) {
      report("Mục này quá dài. Hãy rút gọn hoặc chọn ngày khác.");
      return;
    }
    write(day, value);
    report("");
  }
  function append(value: string) {
    change(value);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      el.scrollTop = el.scrollHeight;
    });
  }
  function select(value: string) {
    if (isDay(value) && value <= today) setDay(value);
  }
  return (
    <div className="dt-stack">
      <div className="ds-split dt-journal-nav">
        <div className="ds-row">
          <button
            className="ds-btn ds-icon"
            aria-label="Ngày trước"
            onClick={() => select(shiftDay(day, -1))}
          >
            <ChevronLeft size={17} />
          </button>
          <input
            className="ds-input"
            type="date"
            aria-label="Ngày viết"
            max={today}
            value={day}
            onChange={(e) => select(e.target.value)}
          />
          <button
            className="ds-btn ds-icon"
            aria-label="Ngày sau"
            disabled={day >= today}
            onClick={() => select(shiftDay(day, 1))}
          >
            <ChevronRight size={17} />
          </button>
        </div>
        <button
          className="ds-btn"
          disabled={day === today}
          onClick={() => setDay(today)}
        >
          <CalendarDays size={15} />
          Hôm nay
        </button>
      </div>
      <div className="dt-journal-page">
        <div className="ds-split ds-wrap">
          <b>{dateLabel(day)}</b>
          <small>
            {log.count} phiên · {durationText(log.seconds)}
          </small>
        </div>
        <div className="ds-row ds-wrap">
          <button
            className="ds-btn"
            disabled={entry === added}
            onClick={() => append(added)}
            title="Chép các việc đã hoàn thành trong sổ tay"
          >
            <CheckCheck size={15} />
            Thêm việc đã xong
          </button>
          <button
            className="ds-btn"
            disabled={!note.trim() || entry.includes(note.trim())}
            onClick={() =>
              append(
                [entry.trimEnd(), note.trim()].filter(Boolean).join("\n\n"),
              )
            }
          >
            <NotebookPen size={15} />
            Chép ghi chú
          </button>
        </div>
        <textarea
          ref={ref}
          aria-label="Nội dung nhật ký"
          value={entry}
          maxLength={journalLimit}
          spellCheck={false}
          placeholder={
            "Mình đã làm được gì?\n\nĐiều gì còn vướng?\n\nViệc đầu tiên cho ngày mai…"
          }
          onChange={(e) => change(e.target.value)}
        />
        <div className="ds-split">
          <small aria-live="polite">
            {failed.has(day)
              ? "Chưa lưu được trên máy"
              : entry
                ? "Đã lưu trên máy"
                : "Tự lưu trên máy"}{" "}
            · {entry.length.toLocaleString("vi")} ký tự
          </small>
          {!confirm ? (
            <button
              className="ds-btn ds-icon"
              aria-label="Xóa mục nhật ký"
              title="Xóa mục nhật ký"
              disabled={!entry}
              onClick={() => ask(true)}
            >
              <Trash2 size={15} />
            </button>
          ) : (
            <div className="ds-row">
              <small>Xóa?</small>
              <button
                className="ds-btn ds-icon"
                aria-label="Hủy"
                onClick={() => ask(false)}
              >
                <X size={15} />
              </button>
              <button
                className="ds-btn ds-icon ds-danger"
                aria-label="Xác nhận xóa"
                onClick={() => change("")}
              >
                <Check size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
      {(error || failed.size > 0) && (
        <p role="alert" className="ds-alert">
          {error ||
            "Có mục chưa lưu được. Hãy tải nhật ký trước khi rời trang."}
        </p>
      )}
      <div className="ds-split dt-journal-nav">
        <select
          className="ds-input"
          aria-label="Nhật ký đã lưu"
          value={days.includes(day) ? day : ""}
          onChange={(e) => select(e.target.value)}
          disabled={!days.length}
        >
          <option value="" disabled>
            {days.length ? "Mở một ngày…" : "Chưa có mục nào"}
          </option>
          {days.map((d) => (
            <option key={d} value={d}>
              {d} · {entries[d].trim().split("\n")[0].slice(0, 40)}
            </option>
          ))}
        </select>
        <button
          className="ds-btn"
          disabled={!days.length}
          onClick={() =>
            downloadText(
              "devtune-nhat-ky-" + today + ".md",
              exportJournal(entries, progress),
            )
          }
        >
          <Download size={15} />
          Tải tất cả
        </button>
      </div>
      <p className="ds-note">
        Nhật ký chỉ lưu trên trình duyệt này, kể cả khi bạn bật đồng bộ sổ tay.
      </p>
    </div>
  );
}
