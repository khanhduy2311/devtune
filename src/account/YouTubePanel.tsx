import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  FileSpreadsheet,
  Heart,
  LibraryBig,
  Link2,
  ListMusic,
  LoaderCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import { clock, norm, playlistTime, type List, type Track } from "../model";
import { Modal } from "../ui";
import { lib } from "../store";
import {
  account,
  available,
  checkGoogle,
  sessionIssue,
  signInResult,
} from "./session";
import { GoogleButton } from "./GoogleButton";
import { ConnectedAccount } from "./ConnectedAccount";
import { api, readable, refreshCatalog, useCatalog } from "./catalog";
import { playlistId, unsupported, expired, type Album } from "./youtubeData";
import { publicPlaylist } from "./publicPlaylist";
import { csvTracks, placeholders } from "./takeout";
import { saveList, viewList } from "./import";
import "./youtube.css";

type Panel = { close: () => void; navigate: (id: string) => void };
export function Youtube({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <rect x="1" y="4" width="22" height="16" rx="5" fill="#ff1936" />
      <path d="M10 8.5L16 12L10 15.5Z" fill="white" />
    </svg>
  );
}
type Draft = {
  name: string;
  tracks: Track[];
  skipped: number;
  likes?: boolean;
};
const messages: Record<string, string> = {
  mismatch:
    "Hãy chọn đúng tài khoản Google đang đăng nhập vào DevTune để liên kết YouTube.",
  failed: "Google chưa thể hoàn tất đăng nhập. Hãy thử lại.",
  state: "Yêu cầu đăng nhập đã hết hạn. Hãy thử lại từ DevTune.",
  scope:
    "Cần quyền đọc để hiển thị thư viện YouTube. Bạn vẫn có thể dùng playlist riêng của DevTune.",
  denied: "Bạn đã hủy đăng nhập hoặc Google chưa cấp quyền.",
  setup: "Máy chủ chưa bật đăng nhập Google.",
  revoke:
    "Đã đăng xuất. Hãy gỡ quyền DevTune trong phần kết nối tài khoản Google.",
};
export function PrivacyLinks() {
  return (
    <span className="privacy-links">
      <a href="/privacy.html" target="_blank" rel="noopener">
        Quyền riêng tư
      </a>
      <span>·</span>
      <a href="/terms.html" target="_blank" rel="noopener">
        Điều khoản
      </a>
    </span>
  );
}
function SignIn() {
  const [ready, setReady] = useState(available);
  const [issue, setIssue] = useState("");
  useEffect(() => {
    void checkGoogle()
      .then(setReady)
      .catch(() => setIssue("Chưa kiểm tra được máy chủ đăng nhập."));
  }, []);
  return (
    <div className="google-intro">
      <div className="google-intro-art">
        <Youtube size={26} />
      </div>
      <strong>Thư viện riêng của bạn</strong>
      <p>
        Đồng bộ playlist, bài yêu thích và giao diện DevTune trên các thiết bị
        của bạn.
      </p>
      {issue ? (
        <p role="alert">{issue}</p>
      ) : ready === false ? (
        <p>
          Đăng nhập chưa được cấu hình trên máy chủ này. Bạn vẫn có thể nhập
          playlist bằng link hoặc CSV.
        </p>
      ) : (
        <>
          <GoogleButton disabled={!ready} />
          <div className="yt-optional">
            <form method="post" action="/api/google?op=youtube">
              <button disabled={!ready} className="yt-connect" type="submit">
                <Youtube size={18} />
                Đăng nhập và liên kết YouTube
              </button>
            </form>
            <small>
              Tùy chọn này xin thêm quyền chỉ đọc để hiện playlist của kênh và
              Video đã thích.
            </small>
          </div>
        </>
      )}
      <small>
        Khi tiếp tục, bạn đồng ý với điều khoản và chính sách quyền riêng tư bên
        dưới.
      </small>
    </div>
  );
}
export function SaveCopy({ list, navigate, close }: Panel & { list: List }) {
  const tracks = list.ids.map((id) => lib().tracks[id]).filter(Boolean);
  return (
    <Modal title="Lưu bản sao" close={close}>
      <SaveDraft
        draft={{
          name: list.name,
          tracks,
          skipped: 0,
          likes: list.youtube === "LL",
        }}
        navigate={navigate}
      />
    </Modal>
  );
}
function SaveDraft({
  draft,
  navigate,
}: {
  draft: Draft;
  navigate: Panel["navigate"];
}) {
  const [name, setName] = useState(draft.name.slice(0, 100));
  const [likes, setLikes] = useState(false);
  const time = playlistTime(draft.tracks);
  return (
    <form
      className="editor yt-save"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim() && draft.tracks.length)
          saveList(name, draft.tracks, navigate, likes);
      }}
    >
      <label>
        Tên playlist
        <input
          value={name}
          maxLength={100}
          required
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <p>
        {draft.tracks.length} bài{time.total ? " · " + clock(time.total) : ""}
        {time.pending ? " · Cập nhật thời lượng sau khi lưu" : ""}
        {draft.skipped ? " · Đã bỏ qua " + draft.skipped + " mục" : ""}
      </p>
      <p>
        Bản sao gồm tên playlist và các liên kết video. Bạn có thể sắp xếp, thêm
        hoặc xóa bài ở đây mà không thay đổi YouTube.
      </p>
      {draft.likes && (
        <label className="option">
          Thêm vào Yêu thích trên DevTune
          <input
            type="checkbox"
            checked={likes}
            onChange={() => setLikes(!likes)}
          />
        </label>
      )}
      <button
        type="submit"
        className="primary"
        disabled={!name.trim() || !draft.tracks.length}
      >
        <Check size={16} />
        Lưu vào DevTune
      </button>
    </form>
  );
}
function AlbumCard({ item, open }: { item: Album; open: () => void }) {
  const privacy =
    item.privacy === "private"
      ? "Riêng tư"
      : item.privacy === "unlisted"
        ? "Không công khai"
        : "Công khai";
  return (
    <button className="yt-row" onClick={open}>
      <span className={"yt-cover" + (item.id === "LL" ? " yt-liked" : "")}>
        {item.id === "LL" ? (
          <Heart fill="currentColor" size={20} />
        ) : item.image ? (
          <img
            loading="lazy"
            alt=""
            referrerPolicy="no-referrer"
            src={item.image}
          />
        ) : (
          <ListMusic />
        )}
      </span>
      <span>
        <strong>{item.title}</strong>
        <small>
          {item.count != null ? item.count + " video · " : ""}
          {privacy}
        </small>
      </span>
      <ChevronRight size={17} />
    </button>
  );
}
export function YouTubePanel({
  close,
  navigate,
  target = "",
}: Panel & { target?: string }) {
  const { data, busy, error } = useCatalog();
  const [imports, setImports] = useState(!!playlistId(target));
  const [address, setAddress] = useState(imports ? target : "");
  const [query, setQuery] = useState("");
  const [issue, setIssue] = useState(
    sessionIssue ||
      (signInResult && Object.hasOwn(messages, signInResult)
        ? messages[signInResult]
        : ""),
  );
  const [progress, setProgress] = useState("");
  const [draft, setDraft] = useState<Draft>();
  const request = useRef<AbortController | undefined>(undefined);

  function cancel() {
    request.current?.abort();
    request.current = undefined;
    setProgress("");
  }
  async function read(task: (signal: AbortSignal) => Promise<void>) {
    cancel();
    const controller = new AbortController();
    request.current = controller;
    setProgress("Đang đọc playlist…");
    setIssue("");
    try {
      await task(controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) setIssue(readable(err));
    } finally {
      if (request.current === controller) cancel();
    }
  }
  function openItem(item: Album) {
    void read(async (signal) => {
      const batch = await api(signal).contents(item.id, (n) =>
        setProgress("Đã kiểm tra " + n + " video…"),
      );
      signal.throwIfAborted();
      if (!batch.tracks.length)
        throw new Error(
          batch.skipped
            ? "Playlist này không có video cho phép nhúng."
            : "Playlist này đang trống.",
        );
      viewList(item.id, item.title, batch.tracks, navigate, batch.skipped);
    });
  }
  useEffect(() => {
    if (target.startsWith("open:") && account?.youtube) {
      const item = data?.albums.find((a) => a.id === target.slice(5));
      if (item) openItem(item);
    }
    return () => request.current?.abort();
  }, [target]);
  const filtered =
    data?.albums.filter((p) => norm(p.title).includes(norm(query.trim()))) ||
    [];
  function viaLink() {
    const id = playlistId(address);
    if (!id) {
      setIssue("Hãy dán link YouTube có tham số list.");
      return;
    }
    if (id === "WL") {
      setIssue(unsupported + " Bạn có thể nhập tệp CSV.");
      return;
    }
    void read(async (signal) => {
      if (account?.youtube) {
        const client = api(signal);
        const source = await client.byId(id);
        const result = await client.contents(id, (n) =>
          setProgress("Đã kiểm tra " + n + " video…"),
        );
        signal.throwIfAborted();
        if (!result.tracks.length)
          throw new Error("Không có video có thể nhúng trong playlist này.");
        setDraft({ name: source.title, ...result, likes: id === "LL" });
      } else {
        const videos = await publicPlaylist(id, signal);
        signal.throwIfAborted();
        const tracks = placeholders(videos);
        setDraft({
          name: "Playlist YouTube",
          tracks,
          skipped: videos.length - tracks.length,
        });
      }
    });
  }
  function viaCsv(file: File) {
    void read(async (signal) => {
      if (file.size > 5242880)
        throw new Error("Hãy chọn tệp CSV nhỏ hơn 5 MB.");
      const rows = csvTracks(await file.text());
      if (!rows.length)
        throw new Error(
          "Không tìm thấy ID video trong CSV. Hãy chọn tệp cho từng playlist.",
        );
      const tracks = placeholders(rows);
      const result = account?.youtube
        ? await api(signal).details(tracks)
        : { tracks, skipped: 0 };
      signal.throwIfAborted();
      if (!result.tracks.length)
        throw new Error("Không tìm được video cho phép nhúng trong CSV.");
      const name = file.name.replace(/\.csv$/i, "");
      setDraft({
        name,
        ...result,
        likes: /liked|da thich|yeu thich/i.test(norm(name)),
      });
    });
  }
  return (
    <Modal className="yt-dialog" title="Thư viện YouTube" close={close}>
      {account && <ConnectedAccount />}
      <div className="yt-tabs" role="group" aria-label="Cách mở playlist">
        <button
          aria-pressed={!imports}
          onClick={() => {
            cancel();
            setImports(false);
            setDraft(undefined);
            setIssue("");
          }}
        >
          <LibraryBig size={16} />
          {account?.youtube ? "Kênh của tôi" : "Tài khoản"}
        </button>
        <button
          aria-pressed={imports}
          onClick={() => {
            cancel();
            setImports(true);
            setDraft(undefined);
            setIssue("");
          }}
        >
          <Link2 size={16} />
          Nhập playlist
        </button>
      </div>
      {issue && (
        <p role="alert" className="yt-alert">
          <CircleAlert size={17} />
          {issue}
        </p>
      )}
      {progress ? (
        <div className="yt-loading" role="status">
          <LoaderCircle className="spin" />
          {progress}
          <button onClick={cancel}>Hủy</button>
        </div>
      ) : draft ? (
        <SaveDraft draft={draft} navigate={navigate} />
      ) : imports ? (
        <div className="yt-import">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              viaLink();
            }}
          >
            <label>
              Liên kết playlist YouTube
              <input
                type="url"
                placeholder="https://youtube.com/playlist?list=…"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                autoFocus
              />
            </label>
            <button className="primary" disabled={!address.trim()}>
              Đọc playlist
            </button>
          </form>
          <p>
            Dùng đường dẫn chia sẻ cho playlist công khai hoặc không công khai
            mà bạn đã lưu từ kênh khác.
          </p>
          <label className="yt-csv">
            <FileSpreadsheet size={18} />
            Chọn một tệp CSV từ Google Takeout
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                const f = e.currentTarget.files?.[0];
                e.currentTarget.value = "";
                if (f) viaCsv(f);
              }}
            />
          </label>
          <p>
            Chọn tệp của từng playlist đã giải nén, kể cả Xem sau nếu có.
            DevTune đọc CSV trên máy.{" "}
            {account?.youtube &&
              "ID video được gửi đến YouTube để lấy thông tin."}{" "}
            <a
              href="https://takeout.google.com/"
              target="_blank"
              rel="noreferrer"
            >
              Google Takeout <ArrowUpRight size={13} />
            </a>
          </p>
        </div>
      ) : !account ? (
        <SignIn />
      ) : !account.youtube ? (
        <div className="google-intro">
          <div className="google-intro-art">
            <Youtube size={26} />
          </div>
          <strong>Đã đăng nhập DevTune</strong>
          <p>
            Bạn có thể dùng playlist cá nhân ngay. Để mở thêm playlist của kênh
            và Video đã thích, hãy cho phép DevTune đọc YouTube bằng cùng tài
            khoản Google.
          </p>
          <GoogleButton youtube text="Liên kết YouTube" />
          <button className="yt-skip" onClick={close}>
            Tiếp tục dùng DevTune
          </button>
        </div>
      ) : (
        <>
          <div className="yt-controls">
            <label>
              <Search size={16} />
              <input
                type="search"
                aria-label="Tìm playlist YouTube"
                placeholder="Tìm playlist YouTube"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <button
              className="icon"
              title="Tải lại playlist YouTube"
              aria-label="Tải lại playlist YouTube"
              disabled={busy}
              onClick={() => void refreshCatalog()}
            >
              <RefreshCw className={busy ? "spin" : ""} size={17} />
            </button>
          </div>
          {error && (
            <p role="alert" className="yt-alert">
              {error}
            </p>
          )}
          {(error === expired || issue === expired) && (
            <GoogleButton youtube text="Liên kết lại YouTube" />
          )}
          {busy && !data && (
            <div className="yt-loading" role="status">
              <LoaderCircle className="spin" />
              Đang lấy playlist của bạn…
            </div>
          )}
          <div className="yt-collection">
            {filtered.map((item) => (
              <AlbumCard
                key={item.id}
                item={item}
                open={() => openItem(item)}
              />
            ))}
            {data && !filtered.length && (
              <p>Không tìm thấy playlist phù hợp.</p>
            )}
          </div>
          <p className="yt-note">
            YouTube cho phép đọc playlist bạn sở hữu và Video đã thích. Dùng{" "}
            <button onClick={() => setImports(true)}>Nhập playlist</button> cho
            các danh sách khác đã lưu.
          </p>
        </>
      )}
      <PrivacyLinks />
    </Modal>
  );
}
