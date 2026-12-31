import { useEffect, useRef, useState, type RefObject } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCheck,
  Cloud,
  CloudOff,
  CornerDownLeft,
  Download,
  ListChecks,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  boardText,
  goal,
  maxLabel,
  maxNote,
  maxTasks,
  type Task,
} from "./board";
import {
  useBoard,
  changeTasks,
  changeNote,
  useDeskWarning,
  useSharing,
} from "./state";
import { useSync } from "../sync/client";
import { showTool } from "./tools";
import { downloadText } from "./download";
import { dayKey } from "../listening";
import { toast } from "../store";

type Field = RefObject<HTMLInputElement | null>;
function download() {
  const { note, board } = useBoard.getState();
  const day = dayKey();
  downloadText("devtune-focus-" + day + ".md", boardText(board, note, day));
}

function TaskRow({
  item,
  active,
  pinned,
  index,
  count,
}: {
  item: Task;
  active: boolean;
  pinned: boolean;
  index: number;
  count: number;
}) {
  const [draft, edit] = useState<string | null>(null);
  const cancel = useRef(false);
  const { id, text, done } = item;
  function commit() {
    if (!cancel.current && draft?.trim())
      changeTasks({ type: "rename", id, text: draft });
    edit(null);
  }
  const pin = pinned ? "Bỏ ghim" : "Ghim làm mục tiêu";
  return (
    <li className="dt-task" data-current={active} data-done={done}>
      <button
        className="dt-check"
        role="checkbox"
        aria-checked={done}
        aria-label={text}
        title={done ? "Mở lại" : "Đánh dấu hoàn thành"}
        onClick={() => changeTasks({ type: "check", id })}
      >
        {done && <Check size={14} />}
      </button>
      {draft !== null ? (
        <form
          className="dt-rename"
          onSubmit={(e) => {
            e.preventDefault();
            commit();
          }}
        >
          <input
            autoFocus
            aria-label="Sửa tên công việc"
            value={draft}
            maxLength={maxLabel}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                cancel.current = true;
                edit(null);
              }
            }}
            onBlur={commit}
          />
          <button
            type="submit"
            title="Lưu"
            aria-label="Lưu công việc"
            disabled={!draft.trim()}
            onMouseDown={(e) => e.preventDefault()}
          >
            <Check size={15} />
          </button>
        </form>
      ) : (
        <>
          <button
            className="dt-task-name"
            title={text}
            aria-label={"Chỉnh sửa " + text}
            onClick={() => {
              cancel.current = false;
              edit(text);
            }}
          >
            <span>{text}</span>
            <Pencil size={14} />
          </button>
          <div className="dt-task-tools">
            {count > 1 && (
              <>
                <button
                  title="Đưa lên"
                  aria-label={"Đưa lên " + text}
                  disabled={index === 0}
                  onClick={() => changeTasks({ type: "move", id, delta: -1 })}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  title="Đưa xuống"
                  aria-label={"Đưa xuống " + text}
                  disabled={index === count - 1}
                  onClick={() => changeTasks({ type: "move", id, delta: 1 })}
                >
                  <ArrowDown size={14} />
                </button>
              </>
            )}
            {!done && (
              <button
                title={pin}
                aria-pressed={pinned}
                aria-label={pin + " · " + text}
                onClick={() => changeTasks({ type: "pin", id })}
              >
                <Pin size={14} fill={pinned ? "currentColor" : "none"} />
              </button>
            )}
            <button
              title="Xóa việc"
              aria-label={"Xóa việc " + text}
              onClick={() => changeTasks({ type: "delete", id })}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </>
      )}
    </li>
  );
}

function Tasks({ field }: { field: Field }) {
  const board = useBoard((s) => s.board);
  const undo = useBoard((s) => s.undo);
  const { tasks, selected } = board;
  const [draft, set] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const done = tasks.filter((t) => t.done).length;
  const active = goal(board);
  const full = tasks.length >= maxTasks;
  function add() {
    if (!draft.trim() || full) return;
    const id = crypto.randomUUID?.() ?? String(Date.now());
    if (!changeTasks({ type: "add", id, text: draft })) return;
    set("");
    field.current?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollTop = list.current.scrollHeight;
    });
  }
  return (
    <section className="dt-sheet dt-jobs" aria-label="Việc cần làm">
      <div className="dt-sheet-head">
        <ListChecks size={19} />
        <h2>Việc cần làm</h2>
        <span className="dt-badge" aria-live="polite">
          {done}/{tasks.length}
        </span>
        <div className="dt-sheet-tools">
          {undo.length > 0 && (
            <button
              title="Khôi phục việc vừa xóa"
              aria-label="Hoàn tác xóa việc"
              onClick={() => {
                if (full) {
                  toast(
                    "Danh sách đã đầy. Hãy để trống một chỗ trước khi hoàn tác.",
                  );
                  return;
                }
                changeTasks({ type: "restore", removed: undo });
              }}
            >
              <Undo2 size={16} />
            </button>
          )}
          {done > 0 && (
            <button
              className="dt-clear"
              onClick={() => changeTasks({ type: "clear" })}
              title="Dọn việc đã xong"
              aria-label="Dọn việc đã xong"
            >
              <CheckCheck size={15} />
              Dọn
            </button>
          )}
        </div>
      </div>
      <form
        className="dt-add-task"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Plus size={17} />
        <input
          ref={field}
          type="text"
          value={draft}
          onChange={(e) => set(e.target.value)}
          placeholder={full ? "Danh sách đã đầy" : "Thêm việc cần làm…"}
          aria-label="Việc mới"
          disabled={full}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing && e.key === "Enter")
              e.preventDefault();
          }}
          maxLength={maxLabel}
          autoComplete="off"
        />
        <button
          type="submit"
          title="Thêm việc"
          aria-label="Thêm việc"
          disabled={!draft.trim() || full}
        >
          <CornerDownLeft size={16} />
        </button>
      </form>
      {tasks.length === 0 ? (
        <div className="dt-zero">Nhấn Enter để thêm việc đầu tiên.</div>
      ) : (
        <ol ref={list} className="dt-tasks">
          {tasks.map((item, i) => (
            <TaskRow
              key={item.id}
              index={i}
              count={tasks.length}
              item={item}
              pinned={selected === item.id}
              active={active?.id === item.id}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

function Note({ large, expand }: { large: boolean; expand: () => void }) {
  const note = useBoard((s) => s.note);
  const tasks = useBoard((s) => s.board.tasks.length);
  const [typing, write] = useState(false);
  const failed = useDeskWarning((s) => s.failed);
  const shared = useSharing((s) => s.enabled);
  const { linked, busy, dirty, error } = useSync();
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => write(false), 600);
    return () => clearTimeout(t);
  }, [note, typing]);
  const label = large ? "Thu gọn ghi chú" : "Mở rộng ghi chú";
  return (
    <section className="dt-sheet dt-note" aria-label="Ghi chú">
      <div className="dt-sheet-head">
        <NotebookPen size={18} />
        <h2>Ghi chú</h2>
        <div className="dt-sheet-tools">
          <button
            aria-label="Tải việc và ghi chú"
            title="Tải việc và ghi chú (.md)"
            onClick={download}
            disabled={!note && !tasks}
          >
            <Download size={16} />
          </button>
          <button
            className="dt-zoom"
            aria-label={label}
            title={label}
            aria-expanded={large}
            onClick={() => {
              expand();
              requestAnimationFrame(() =>
                ref.current?.focus({ preventScroll: true }),
              );
            }}
          >
            {large ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>
      <textarea
        ref={ref}
        spellCheck={false}
        aria-label="Nội dung ghi chú"
        maxLength={maxNote}
        value={note}
        placeholder="Ghi lại ý tưởng, đường dẫn hoặc điều cần nhớ…"
        onChange={(e) => {
          changeNote(e.target.value);
          write(true);
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            e.preventDefault();
            write(false);
            if (failed) download();
          }
        }}
      />
      <div className="dt-saved" data-error={failed}>
        {failed ? (
          <span role="alert">
            <CloudOff size={14} />
            Chỉ lưu trong tab này. Hãy tải bản sao.
          </span>
        ) : linked && shared ? (
          <button
            onClick={() => showTool("sync")}
            className="dt-book-state"
            title={error || "Đồng bộ sổ tay"}
          >
            {error ? <CloudOff size={14} /> : <Cloud size={14} />}
            {busy
              ? "Đang đồng bộ…"
              : error
                ? "Chưa đồng bộ được"
                : dirty
                  ? "Chờ đồng bộ"
                  : "Đã đồng bộ"}
          </button>
        ) : (
          <span title="Dữ liệu riêng theo tài khoản trên trình duyệt này.">
            <Check size={14} />
            {typing
              ? "Đã lưu"
              : note || tasks
                ? "Đã lưu trên máy"
                : "Tự lưu trên máy"}
          </span>
        )}
        <small>
          {note.length === maxNote
            ? "Đã đạt giới hạn"
            : note.length.toLocaleString("vi") + " ký tự"}
        </small>
      </div>
    </section>
  );
}

export function DeskBoard({
  field,
  large,
  expand,
}: {
  field: Field;
  large: boolean;
  expand: (on: boolean) => void;
}) {
  const tasks = useBoard((s) => s.board.tasks);
  const done = tasks.filter((t) => t.done).length;
  return (
    <aside className="dt-board" aria-label="Sổ tay" data-large={large}>
      <div className="dt-tabs" role="group" aria-label="Chọn trang sổ tay">
        <button aria-pressed={!large} onClick={() => expand(false)}>
          <ListChecks size={16} />
          Việc{" "}
          <span>
            {done}/{tasks.length}
          </span>
        </button>
        <button aria-pressed={large} onClick={() => expand(true)}>
          <NotebookPen size={16} />
          Ghi chú
        </button>
      </div>
      <Tasks field={field} />
      <Note large={large} expand={() => expand(!large)} />
    </aside>
  );
}
