import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  Database,
  Download,
  FileUp,
  LockKeyhole,
  LoaderCircle,
  Heart,
  ListMusic,
  Music2,
} from "lucide-react";
import { Modal } from "../ui";
import {
  lib,
  edit,
  state,
  patch,
  toast,
  queueMetadata,
  useLib,
} from "../store";
import { getIds, clock, playlistTime } from "../model";
import { restorePet, usePet } from "../petStore";
import { useSync } from "../sync/client";
import { account } from "../account/session";
import { snapshot, type Snapshot } from "../sync/snapshot";
import { isLocked } from "./lock";
import { database } from "./database";
import { fileLimit, restoredLibrary, type Backup } from "./sqlite";
import "./backup.css";

function summary() {
  try {
    return snapshot(lib());
  } catch {
    return undefined;
  }
}

function Counts({ data }: { data: Snapshot }) {
  const time = playlistTime(data.tracks);
  const items = [
    [ListMusic, data.lists.length, "Playlist"],
    [Music2, data.tracks.length, "Bài hát"],
    [Heart, data.likes.length, "Yêu thích"],
  ] as const;
  return (
    <div className="db-stats">
      {items.map(([Icon, n, name]) => (
        <div key={name}>
          <Icon size={16} />
          <strong>{n}</strong>
          <span>{name}</span>
        </div>
      ))}
      <small>
        <Database size={14} />
        SQLite 3 <i /> {time.total ? clock(time.total) + " · " : ""}
        {data.tracks.filter((t) => t.video).length} link YouTube
      </small>
    </div>
  );
}

function download(data: Uint8Array<ArrayBuffer>, encrypted: boolean) {
  const a = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([data], {
      type: encrypted ? "application/octet-stream" : "application/vnd.sqlite3",
    }),
  );
  a.href = url;
  const date = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");
  a.download = "devtune-" + date + ".sqlite" + (encrypted ? ".enc" : "");
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export function BackupPanel({
  close,
  restore = false,
}: {
  close: () => void;
  restore?: boolean;
}) {
  const [reading, read] = useState(restore);
  const [preview, setPreview] = useState<Backup>();
  const [encrypted, encrypt] = useState(false);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [selected, select] = useState<File>();
  const [appearance, applyAppearance] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState("");
  const [done, setDone] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | undefined>(undefined);
  const linked = useSync((s) => s.linked);
  const profile = useLib((l) => l.username);
  useEffect(() => () => active.current?.abort(), []);
  function reset() {
    setIssue("");
    setDone(false);
    setPassword("");
    setRepeat("");
    setPreview(undefined);
    encrypt(false);
    select(undefined);
    applyAppearance(false);
  }
  async function work(run: (signal: AbortSignal) => Promise<void>) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setIssue("");
    setDone(false);
    try {
      await run(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted)
        setIssue(
          e instanceof Error ? e.message : "Không thể đọc tệp. Hãy thử lại.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  function choose(f: File) {
    reset();
    if (f.size > fileLimit || f.size < 100) {
      setIssue("Hãy chọn bản sao DevTune hợp lệ, tối đa 16 MB.");
      return;
    }
    select(f);
    void work(async (signal) => {
      const head = new Uint8Array(await f.slice(0, 16).arrayBuffer());
      signal.throwIfAborted();
      if (isLocked(head)) {
        encrypt(true);
        return;
      }
      const value = await database(
        { file: new Uint8Array(await f.arrayBuffer()) },
        signal,
      );
      setPreview(value);
    });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (reading && preview) {
      try {
        const next = restoredLibrary(lib(), preview.library, appearance);
        const added = Object.keys(next.tracks).filter(
          (id) => !lib().tracks[id],
        );
        edit(next);
        const petSaved = !appearance || restorePet(preview.pet);
        const player = state();
        if (!player.current && !player.focus) {
          const queue = getIds(next, "library");
          patch({
            current: queue[0] || "",
            queue,
            round: 1,
            source: "library",
            random: false,
            token: 0,
          });
        }
        queueMetadata(added);
        close();
        toast(
          petSaved
            ? "Đã gộp bản sao SQLite vào thư viện."
            : "Đã gộp thư viện. Trình duyệt chỉ giữ Pixel Pet trong tab này.",
        );
      } catch {
        setIssue("Không thể gộp bản sao. Thư viện hiện tại vẫn được giữ.");
      }
      return;
    }
    void work(async (signal) => {
      if (reading) {
        if (!selected) return;
        const file = new Uint8Array(await selected.arrayBuffer());
        const value = await database({ file, password }, signal);
        setPreview(value);
        setPassword("");
      } else {
        const file = await database(
          {
            library: snapshot(lib()),
            pet: usePet.getState(),
            password: encrypted ? password : undefined,
          },
          signal,
        );
        download(file, encrypted);
        setDone(true);
        setPassword("");
        setRepeat("");
      }
    });
  }
  const data = reading ? preview?.library : summary();
  const askPassword = encrypted && !preview;
  const mismatch =
    !reading && askPassword && repeat.length > 0 && repeat !== password;
  const blocked =
    busy ||
    (reading ? !preview && (!encrypted || !selected) : !data) ||
    (askPassword &&
      (!password ||
        (!reading && (password.length < 8 || password !== repeat))));
  return (
    <Modal title="Sao lưu SQLite" close={close} className="db-panel">
      <div className="db-tabs" role="group" aria-label="Thao tác với bản sao">
        {(["Tải xuống", "Khôi phục"] as const).map((label, i) => (
          <button
            key={label}
            disabled={busy}
            aria-pressed={reading === !!i}
            onClick={() => {
              if (reading !== !!i) {
                reset();
                read(!!i);
              }
            }}
          >
            {i ? <FileUp size={16} /> : <Download size={16} />}
            {label}
          </button>
        ))}
      </div>
      <form onSubmit={submit}>
        {reading && (
          <>
            <input
              hidden
              ref={input}
              type="file"
              aria-label="Chọn bản sao SQLite"
              accept=".sqlite,.enc,.sqlite3,application/vnd.sqlite3"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (f) choose(f);
              }}
            />
            <button
              className="db-choose"
              type="button"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              <FileUp size={18} />
              <span>
                {selected?.name || "Chọn tệp .sqlite hoặc .sqlite.enc"}
              </span>
            </button>
          </>
        )}
        {data && <Counts data={data} />}
        {!reading ? (
          <>
            <p>
              Gồm tên bài, thời lượng, lượt lặp, thứ tự, nhãn, bộ lọc Smart
              Playlist, giao diện, Pixel Pet và phòng trong Pet Universe. Video,
              tệp nhạc, lịch sử, thống kê nghe và thông tin đăng nhập đều được
              loại khỏi bản sao.
            </p>
            <p>
              Với playlist đang xem trên YouTube, hãy chọn{" "}
              <b>Lưu bản sao để sửa</b> trước.
            </p>
            <label className="option">
              <span>
                <LockKeyhole size={16} />
                Đặt mật khẩu cho tệp
              </span>
              <input
                type="checkbox"
                checked={encrypted}
                disabled={busy}
                onChange={() => {
                  setPassword("");
                  setRepeat("");
                  setDone(false);
                  encrypt(!encrypted);
                }}
              />
            </label>
          </>
        ) : preview ? (
          <>
            <p>
              Gộp vào <b>{profile}</b>. Giữ các bài và playlist hiện tại. Nếu
              một playlist đã thay đổi, bạn sẽ có cả hai phiên bản.{" "}
              {(account || linked) &&
                "Thay đổi sẽ được đồng bộ với các thiết bị đã kết nối."}
            </p>
            <label className="option">
              Dùng tên, giao diện, Pixel Pet và Pet Universe trong tệp
              <input
                type="checkbox"
                checked={appearance}
                onChange={() => applyAppearance(!appearance)}
              />
            </label>
          </>
        ) : (
          <p>
            Chọn bản sao DevTune tối đa 16 MB. Bạn sẽ xem được số bài và
            playlist trước khi gộp. Tệp được đọc ngay trên máy.
          </p>
        )}
        {askPassword && (
          <div className="db-password">
            <input
              type="password"
              disabled={busy}
              autoComplete={reading ? "current-password" : "new-password"}
              placeholder={reading ? "Mật khẩu bản sao" : "Mật khẩu từ 8 ký tự"}
              aria-label="Mật khẩu bản sao"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setIssue("");
              }}
            />
            {!reading && (
              <>
                <input
                  type="password"
                  disabled={busy}
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu"
                  aria-label="Nhập lại mật khẩu"
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value)}
                />
                <small>
                  {mismatch
                    ? "Hai mật khẩu chưa khớp."
                    : "Nếu quên mật khẩu, bạn sẽ không thể mở lại tệp này."}
                </small>
              </>
            )}
          </div>
        )}
        {!encrypted && !reading && (
          <small>
            Ai có tệp cũng đọc được thư viện. Chỉ lưu ở nơi riêng tư.
          </small>
        )}
        {!data && !reading && (
          <p role="alert">Thư viện có dữ liệu chưa hợp lệ.</p>
        )}
        {issue && <p role="alert">{issue}</p>}
        {done && (
          <p role="status">
            <Check size={16} />
            Đã tạo bản sao. Hãy kiểm tra thư mục tải xuống.
          </p>
        )}
        {(!reading || preview || encrypted || busy) && (
          <button type="submit" disabled={blocked} className="primary">
            {busy ? (
              <>
                <LoaderCircle className="spin" size={16} />
                Đang xử lý…
              </>
            ) : reading ? (
              preview ? (
                <>
                  <Check size={16} />
                  Gộp vào thư viện
                </>
              ) : (
                <>
                  <LockKeyhole size={16} />
                  Mở bản sao
                </>
              )
            ) : (
              <>
                <Download size={16} />
                {encrypted ? "Tải bản sao mã hóa" : "Tải tệp SQLite"}
              </>
            )}
          </button>
        )}
      </form>
    </Modal>
  );
}
