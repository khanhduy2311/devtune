import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  Library,
  Heart,
  History,
  ChartNoAxesColumn,
  ListFilter,
  Tags,
  Orbit,
  Plus,
  Keyboard,
  Settings2,
  Database,
  PawPrint,
  Ellipsis,
  Shuffle,
  Play,
  Pause,
  Clock3,
  Music2,
  Minus,
  ChevronDown,
  Palette,
  PanelLeft,
  ListMusic,
  ArrowDownWideNarrow,
  X,
  Check,
  Trash2,
  Pencil,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Copy,
  ExternalLink,
  AudioLines,
  ListPlus,
  Clipboard,
  Repeat2,
  Terminal,
  RefreshCw,
  FileMusic,
  LoaderCircle,
  Timer,
} from "lucide-react";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/inter";
import {
  useLib,
  usePlayer,
  edit,
  lib,
  patch,
  state,
  toast,
  addLinks,
  insertTracks,
  fillMissingTimes,
  metadata,
  updateTrack,
  like,
} from "./store";
import {
  clock,
  link,
  getIds,
  reorder,
  readVideos,
  playlistTime,
  type Track,
} from "./model";
import { start, toggle, unload, endFocus } from "./playback";
import { saveFile, deleteFile } from "./files";
import { Cover, TrackTitle, trackTime, Modal, Favorite, Equalizer } from "./ui";
import { themeStyle } from "./theme";
import { ThemeStudio } from "./ThemeStudio";
import { account, signInResult, sessionIssue } from "./account/session";
import { useCatalog, refreshCatalog } from "./account/catalog";
import {
  SaveCopy,
  YouTubePanel,
  PrivacyLinks,
  Youtube,
} from "./account/YouTubePanel";
import { playlistId } from "./account/youtubeData";
import { Player, Queue } from "./Player";
import { PixelPet } from "./PixelPet";
import { species } from "./pet";
import { Analytics } from "./Analytics";
import {
  SmartPlaylist,
  SmartBanner,
  TrackLabels,
  makeStatic,
} from "./SmartPlaylist";
import { BackupPanel } from "./backup/BackupPanel";
import { useMini } from "./desk/miniState";
import { hideTool } from "./desk/tools";
import { DeskStatus } from "./desk/DeskStatus";
import { FloatingPlayer } from "./FloatingPlayer";
import { WaveOptions } from "./Waveform";
import { FocusBar, FocusDialog } from "./FocusMode";
import {
  LiveScene,
  RoomInfo,
  RoomButton,
  SceneSettings,
  useRoom,
} from "./Wallpaper";
import {
  MusicTerminal,
  SleepBadge,
  type TerminalHandle,
} from "./MusicTerminal";
import { SyncButton, SyncPanel } from "./sync/SyncPanel";
import { takeInvitation, watchSync } from "./sync/client";
import "./style.css";
import "./responsive.css";
import "./stage.css";
import "./studio.css";
const nav = [
  ["library", "Thư viện", Library],
  ["likes", "Yêu thích", Heart],
  ["history", "Gần đây", History],
] as const;
const sortNames = [
  "Thứ tự playlist",
  "Tên bài hát",
  "Thời lượng",
  "Số lần phát",
];
const shortcuts = [
  ["Tìm kiếm và Music Terminal", "Ctrl K"],
  ["Phát / Tạm dừng", "Space"],
  ["Tua 5 giây", "← →"],
  ["Bài trước / tiếp theo", "Shift ← →"],
  ["Âm lượng", "↑ ↓"],
  ["Bật / tắt tiếng", "M"],
  ["Đổi kiểu sóng âm", "W"],
  ["Toàn màn hình", "F"],
  ["Đóng cửa sổ", "Esc"],
];
const Workspace = lazy(() => import("./desk/Workspace"));
const MiniFocus = lazy(() => import("./desk/MiniFocus"));
const PetUniverse = lazy(() =>
  import("./PetUniverse").then((m) => ({ default: m.PetUniverse })),
);

function App() {
  const mini = useMini((s) => s.open);
  const catalog = useCatalog((c) => c.data);
  useEffect(() => {
    if (account?.youtube) void refreshCatalog();
  }, []);
  const l = useLib(),
    { lists, tracks, view, likes } = l;
  const token = usePlayer((p) => p.token),
    current = usePlayer((p) => p.current),
    playing = usePlayer((p) => p.playing),
    message = usePlayer((p) => p.message),
    source = usePlayer((p) => p.source),
    focusing = usePlayer((p) => !!p.focus);
  const [invitation, setInvitation] = useState(takeInvitation);
  const [text, setText] = useState(""),
    [modal, show] = useState(
      invitation ? "sync" : signInResult || sessionIssue ? "youtube" : "",
    ),
    [target, setTarget] = useState(""),
    [drawer, setDrawer] = useState(false),
    [desk, setDesk] = useState(
      () => new URLSearchParams(location.search).get("focus") === "1",
    ),
    [sort, setSort] = useState(0);
  const search = useRef<TerminalHandle>(null),
    scroll = useRef<HTMLElement>(null);
  const focusButton = useRef<HTMLButtonElement>(null);
  const wasInDesk = useRef(desk);
  const files = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [compact, setCompact] = useState(
    () => window.matchMedia("(max-width:700px)").matches,
  );
  useEffect(() => {
    const size = window.matchMedia("(max-width:700px)");
    const update = () => setCompact(size.matches);
    size.addEventListener("change", update);
    return () => size.removeEventListener("change", update);
  }, []);
  const list = lists.find((p) => p.id === view),
    title = list?.name || nav.find((n) => n[0] === view)?.[1] || "Thư viện";
  useEffect(watchSync, []);
  useEffect(() => {
    const receive = () => {
      const code = takeInvitation();
      if (code) {
        setInvitation(code);
        open("sync");
      }
    };
    window.addEventListener("hashchange", receive);
    return () => window.removeEventListener("hashchange", receive);
  }, []);
  useEffect(() => {
    if (modal !== "sync") setInvitation("");
  }, [modal]);
  const selected = tracks[target];
  const ids = [...getIds(l, view)];
  if (sort)
    ids.sort((a, b) =>
      sort === 1
        ? tracks[a].title.localeCompare(tracks[b].title, "vi")
        : sort === 2
          ? tracks[b].duration - tracks[a].duration
          : tracks[b].plays - tracks[a].plays,
    );
  const timing = playlistTime(ids.map((id) => tracks[id]));
  const showVideo = !!(tracks[current]?.video && token);
  useLayoutEffect(() => {
    if (showVideo && !desk) scroll.current?.scrollTo(0, 0);
  }, [token, showVideo, desk]);
  useEffect(() => {
    fillMissingTimes();
    window.addEventListener("online", fillMissingTimes);
    return () => window.removeEventListener("online", fillMissingTimes);
  }, []);
  const isPlaying =
    playing && source === view && (!!list?.smart || ids.includes(current));
  useEffect(() => {
    const url = new URL(location.href);
    if (desk) url.searchParams.set("focus", "1");
    else url.searchParams.delete("focus");
    const slug = Object.entries(l.installedPlaylists ?? {}).find(
      ([, id]) => id === view,
    )?.[0];
    if (slug) url.searchParams.set("playlist", slug);
    else url.searchParams.delete("playlist");
    if (url.href !== location.href) window.history.replaceState(null, "", url);
  }, [view, l.installedPlaylists, desk]);
  const { room, toggle: toggleRoom } = useRoom();
  useLayoutEffect(() => {
    scroll.current?.scrollTo(0, 0);
    // Restore during the transition. A later animation frame can steal focus
    // from a search the listener has already opened with Ctrl+K.
    if (wasInDesk.current && !desk)
      focusButton.current?.focus({ preventScroll: true });
    wasInDesk.current = desk;
  }, [room, desk]);
  function close() {
    show("");
  }
  function openDesk() {
    close();
    setDrawer(false);
    search.current?.reset();
    setDesk(true);
  }
  function exitDesk() {
    hideTool();
    setDesk(false);
    if (document.fullscreenElement)
      void document.exitFullscreen().catch(() => {});
  }
  function navigate(id: string) {
    if (desk) exitDesk();
    edit({ view: id });
    setDrawer(false);
    setSort(0);
    setText("");
    search.current?.reset();
    close();
    scroll.current?.scrollTo(0, 0);
  }
  function open(key: string, id = "") {
    if (key === "desk") return openDesk();
    setDrawer(false);
    setTarget(id);
    show(key);
  }
  function play(id: string) {
    if (id === current && source === view) toggle();
    else start(view, id, state().random, ids);
  }
  function pasteLinks(value: string) {
    const parsed = readVideos(value);
    if (!parsed.ids.length && playlistId(value)) {
      open("youtube", value.trim());
      setText("");
      return;
    }
    if (parsed.ids.length && !parsed.invalid) enter(value);
    else setText(value);
  }
  async function importFiles(input: HTMLInputElement) {
    const items = Array.from(input.files ?? []);
    input.value = "";
    if (!items.length) return;
    setImporting(true);
    const ready: Track[] = [];
    for (const file of items) {
      try {
        ready.push(await saveFile(file, ready.length));
      } catch {
        /* Keep importing the remaining supported files. */
      }
    }
    insertTracks(ready, view);
    if (ready.length && lib().view === view) {
      setSort(0);
      scroll.current?.scrollTo(0, 0);
    }
    const skipped = items.length - ready.length;
    toast(
      ready.length
        ? "Đã thêm " +
            ready.length +
            " bài từ máy" +
            (skipped ? " · Bỏ qua " + skipped + " tệp" : "")
        : "Không thể lưu nhạc. Hãy kiểm tra định dạng tệp và dung lượng trình duyệt.",
    );
    setImporting(false);
  }
  function enter(value: string) {
    if (!readVideos(value).ids.length && playlistId(value)) {
      open("youtube", value.trim());
      setText("");
      return;
    }
    if (addLinks(value, view)) {
      setText("");
      setSort(0);
      scroll.current?.scrollTo(0, 0);
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector(".app.desk-view")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        close();
        setDrawer(false);
        // Focus before the next keystroke. An open modal keeps the page inert
        // until React has removed it, so defer only in that case.
        if (document.querySelector("dialog[open]"))
          requestAnimationFrame(() => search.current?.activate());
        else search.current?.activate();
      }
      if (e.key === "Escape") {
        search.current?.reset();
        setDrawer(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const pageTitle =
    playing && tracks[current]
      ? tracks[current].title + " · DevTune"
      : "DevTune — " + title;
  const canMove = view !== "history" && !list?.youtube && !list?.smart;
  const [moved, announce] = useState("");
  function move(index: number, delta: -1 | 1, button: HTMLButtonElement) {
    const changes = reorder(l, ids, index, delta);
    if (!changes) return;
    const row = button.closest<HTMLElement>(".song");
    const id = ids[index];
    edit(changes);
    if (!state().focus && source === view && !state().random)
      patch({ queue: getIds(lib(), view) });
    setSort(0);
    announce(
      tracks[id].title +
        " · Vị trí " +
        (index + delta + 1) +
        " trên " +
        ids.length,
    );
    requestAnimationFrame(() => {
      if (!row?.isConnected) return;
      row.scrollIntoView({ block: "nearest" });
      if (
        l.animated &&
        matchMedia("(prefers-reduced-motion: no-preference)").matches
      ) {
        row.animate(
          [
            {
              transform: "translateY(" + -delta * row.offsetHeight + "px)",
              background: "var(--tint)",
            },
            { transform: "none" },
          ],
          { duration: 200, easing: "ease-out" },
        );
      }
    });
  }
  function remove() {
    const without = (a: string[]) => a.filter((id) => id !== target);
    if (view === "likes") like(target);
    else if (view === "history") edit({ history: without(l.history) });
    else if (list)
      edit({
        lists: lists.map((p) =>
          p.id === view ? { ...p, ids: without(p.ids) } : p,
        ),
      });
    else {
      if (state().focus?.plan.ids.includes(target)) endFocus();
      const remaining = { ...tracks };
      if (remaining[target].localFile)
        void deleteFile(target).catch(() =>
          toast("Không xóa được bản lưu cục bộ."),
        );
      delete remaining[target];
      const queue = without(state().queue);
      if (current === target) {
        unload();
        patch({ current: queue[0] || "", token: 0 });
      }
      patch({ queue });
      edit({
        tracks: remaining,
        history: without(l.history),
        likes: without(likes),
        lists: lists.map((p) => ({ ...p, ids: without(p.ids) })),
      });
    }
    if (!state().focus && source === view)
      patch({ queue: without(state().queue) });
    close();
    toast("Đã xóa khỏi " + title);
  }
  const modalBox = (name: string, body: ReactNode) => (
    <Modal title={name} close={close}>
      {body}
    </Modal>
  );
  return (
    <div
      className={
        "app " +
        (room ? "room " : "") +
        (desk ? "desk-view " : "") +
        (l.mono ? "mono " : "") +
        (l.animated ? "motion " : "") +
        (playing ? "playing " : "") +
        (drawer ? "drawer " : "") +
        (tracks[current]?.video && token ? "with-video" : "")
      }
      style={themeStyle(l)}
    >
      <div className="scrim" onClick={() => setDrawer(false)} />
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => navigate(lists[0]?.id || "library")}
        >
          <img src="/logo.svg" alt="" />
          Dev<span>Tune</span>
        </button>
        <nav>
          {nav.map(([key, name, Icon]) => (
            <button
              className={view === key ? "selected" : ""}
              key={key}
              onClick={() => navigate(key)}
            >
              <Icon />
              {name}
            </button>
          ))}
          <button onClick={() => open("queue")}>
            <ListMusic />
            Hàng đợi
          </button>
          <div
            className="feature-nav"
            role="group"
            aria-label="Công cụ cá nhân"
          >
            <button
              onClick={() => open("analytics")}
              className="analytics-nav"
              aria-label="Music Analytics"
            >
              <ChartNoAxesColumn />
              <span>Music Analytics</span>
            </button>
            <button
              onClick={() => open("smart")}
              className="smart-nav"
              aria-label="Smart Playlist"
            >
              <ListFilter />
              <span>Smart Playlist</span>
            </button>
            <button
              onClick={() => open("universe")}
              className="universe-nav"
              aria-label="Pet Universe"
            >
              <Orbit />
              <span>Pet Universe</span>
            </button>
          </div>
          <button className="yt-nav" onClick={() => open("youtube")}>
            <Youtube /> YouTube {account ? <i /> : <small>Đăng nhập</small>}
          </button>
        </nav>
        <div className="side-heading">
          Playlist của tôi
          <button
            title="Tạo playlist"
            aria-label="Tạo playlist"
            className="icon"
            onClick={() => open("create")}
          >
            <Plus size={19} />
          </button>
        </div>
        <div className="lists">
          {lists
            .filter((p) => !p.youtube)
            .map((p) => (
              <button
                key={p.id}
                className={view === p.id ? "selected" : ""}
                onClick={() => navigate(p.id)}
              >
                {p.smart ? (
                  <span className="sm-list-icon" title="Smart Playlist">
                    <Cover n={p.cover} />
                    <ListFilter />
                  </span>
                ) : (
                  <Cover n={p.cover} />
                )}
                <span>{p.name}</span>
                {source === p.id && current && <Equalizer />}
              </button>
            ))}
          <button className="new" onClick={() => open("create")}>
            <span>
              <Plus size={17} />
            </span>
            Tạo playlist
          </button>
          {catalog && (
            <>
              <button className="yt-heading" onClick={() => open("youtube")}>
                YouTube <small>{catalog.albums.length}</small>
              </button>
              {catalog.albums.map((item) => (
                <button
                  key={item.id}
                  className={list?.youtube === item.id ? "selected" : ""}
                  title={item.title}
                  onClick={() => {
                    const p = lists.find((p) => p.youtube === item.id);
                    if (p) navigate(p.id);
                    else open("youtube", "open:" + item.id);
                  }}
                >
                  <span className="yt-cover">
                    {item.id === "LL" ? (
                      <Heart size={17} fill="currentColor" />
                    ) : item.image ? (
                      <img
                        src={item.image}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Youtube size={18} />
                    )}
                  </span>
                  <span>{item.title}</span>
                  {lists.some(
                    (p) => p.youtube === item.id && p.id === source,
                  ) &&
                    current && <Equalizer />}
                </button>
              ))}
            </>
          )}
        </div>
        <div className="side-end">
          <SyncButton open={() => open("sync")} />
          <button onClick={() => open("keys")}>
            <Keyboard />
            Phím tắt
          </button>
          <button onClick={() => open("settings")}>
            <Settings2 />
            Cài đặt
          </button>
          <PrivacyLinks />
        </div>
      </aside>
      <main>
        <header className="top">
          <button
            className="icon hamburger"
            aria-label="Mở thanh bên"
            onClick={() => setDrawer(true)}
          >
            <PanelLeft />
          </button>
          <MusicTerminal
            ref={search}
            open={open}
            navigate={navigate}
            title={title}
            ids={ids}
            room={toggleRoom}
          />
          <SleepBadge />
          <DeskStatus open={openDesk} title={pageTitle} />
          <button
            className="customize"
            aria-label="Theme Studio"
            title="Theme Studio"
            onClick={() => open("studio")}
          >
            <Palette size={18} />
            Theme Studio
          </button>
          <button
            className="profile"
            aria-label="Hồ sơ của bạn"
            onClick={() => open("profile")}
          >
            <Cover n={l.avatar} />
            <span>
              {account && l.username === "DevTune"
                ? catalog?.channel || l.username
                : l.username}
            </span>
            <ChevronDown size={15} />
          </button>
        </header>
        <article ref={scroll}>
          <div className="content">
            <div className="stage">
              {desk && (
                <Suspense
                  fallback={
                    <button className="dt-loading" onClick={exitDesk}>
                      Đang mở Focus…
                    </button>
                  }
                >
                  <Workspace
                    close={exitDesk}
                    title={title}
                    hasMusic={!!ids.length}
                    openMusic={() => open("focus")}
                    openSync={() => open("sync")}
                    openPet={() => open("pet")}
                  />
                </Suspense>
              )}
              <section className={"hero scene" + (list?.cover ?? 0)}>
                <LiveScene
                  room={room}
                  cover={list?.cover ?? 0}
                  openPet={() => open("pet")}
                />
                <RoomButton room={room} toggle={toggleRoom} />
                {room && <RoomInfo />}
                <div className="eyebrow">
                  <Terminal size={17} strokeWidth={2.5} />
                  {list?.smart
                    ? "Smart Playlist"
                    : list?.youtube
                      ? "YouTube"
                      : list
                        ? "Playlist"
                        : "Bộ sưu tập"}
                </div>
                <h1 title={title} className={title.length > 16 ? "long" : ""}>
                  {title}
                  <span>_</span>
                </h1>
                <div className="stats" aria-live="polite">
                  <span>
                    <Music2 size={15} />
                    {ids.length} bài hát
                  </span>
                  <span
                    className="total"
                    title="Tổng thời lượng mỗi bài một lượt"
                  >
                    <Clock3 size={14} />
                    {timing.pending
                      ? "Đang tính…"
                      : (timing.live || timing.missing ? "Đã biết " : "Tổng ") +
                        clock(timing.total)}
                  </span>
                  {!timing.pending && timing.total !== timing.withRepeats && (
                    <span
                      className="with-repeats"
                      title="Tổng thời lượng tính cả các lượt lặp đã đặt"
                    >
                      <Repeat2 size={15} />
                      Gồm lặp {clock(timing.withRepeats)}
                    </span>
                  )}
                  {!!timing.live && <span>{timing.live} trực tiếp</span>}
                  {!!timing.missing && (
                    <button
                      type="button"
                      title="Tải lại thời lượng còn thiếu"
                      onClick={fillMissingTimes}
                    >
                      <RefreshCw size={14} />
                      {timing.missing} bài chưa rõ
                    </button>
                  )}
                </div>
                <div className="hero-actions">
                  <button
                    className="primary"
                    disabled={
                      !ids.length &&
                      !isPlaying &&
                      !(focusing && source === view)
                    }
                    onClick={() =>
                      isPlaying || (focusing && source === view)
                        ? toggle()
                        : start(view, undefined, false, ids)
                    }
                  >
                    {isPlaying ? (
                      <Pause size={16} fill="currentColor" />
                    ) : (
                      <Play size={16} fill="currentColor" />
                    )}
                    {isPlaying
                      ? "Tạm dừng"
                      : focusing && source === view
                        ? "Tiếp tục"
                        : "Phát tất cả"}
                  </button>
                  <button
                    type="button"
                    ref={focusButton}
                    className="circle focus-open"
                    title="Mở phòng tập trung"
                    aria-label="Focus Mode"
                    onClick={openDesk}
                  >
                    <Timer size={17} />
                    <span>Focus</span>
                  </button>
                  <button
                    className="circle"
                    title="Phát trộn playlist"
                    disabled={!ids.length}
                    onClick={() => start(view, undefined, true, ids)}
                  >
                    <Shuffle size={18} />
                  </button>
                  <button
                    className="circle"
                    title="Tùy chọn playlist"
                    onClick={() => open("playlist")}
                  >
                    <Ellipsis />
                  </button>
                </div>
              </section>
              <FloatingPlayer t={tracks[current]} token={token} />
            </div>
            {focusing && <FocusBar queue={() => open("queue")} />}
            {list?.youtube && (
              <div className="yt-source">
                <button onClick={() => open("youtube")}>
                  <Youtube size={18} />
                  Thư viện YouTube
                </button>
                <button onClick={() => open("save-copy")}>
                  <Copy size={16} />
                  Lưu bản sao để sửa
                </button>
              </div>
            )}
            {view === "likes" && catalog && (
              <div className="yt-source">
                <button onClick={() => open("youtube", "open:LL")}>
                  <Heart size={16} />
                  Video đã thích trên YouTube
                </button>
              </div>
            )}
            {list?.smart && (
              <SmartBanner
                rule={list.smart}
                open={() => open("smart", list.id)}
              />
            )}
            {((list && !list.youtube && !list.smart) || view === "library") && (
              <form
                className="add"
                onSubmit={(e) => {
                  e.preventDefault();
                  enter(text);
                }}
              >
                <div className="link-field">
                  <svg viewBox="0 0 24 18" width="22" aria-label="YouTube">
                    <rect
                      x="0"
                      y="1"
                      width="24"
                      height="16"
                      rx="5"
                      fill="#ff424e"
                    />
                    <path d="M10 5.5L16 9 10 12.5Z" fill="white" />
                  </svg>
                  <input
                    type="text"
                    aria-label="Link YouTube"
                    placeholder={
                      compact
                        ? "Dán link YouTube..."
                        : "Dán một hoặc nhiều link YouTube vào đây..."
                    }
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onPaste={(e) => {
                      e.preventDefault();
                      const v = e.clipboardData
                        .getData("text")
                        .replace(/\s+/g, " ");
                      const field = e.currentTarget;
                      const before = text.slice(0, field.selectionStart ?? 0);
                      const after = text.slice(
                        field.selectionEnd ?? text.length,
                      );
                      pasteLinks([before, v, after].filter(Boolean).join(" "));
                    }}
                  />
                  {text ? (
                    <button
                      className="icon"
                      type="button"
                      aria-label="Xóa link"
                      onClick={() => setText("")}
                    >
                      <X size={17} />
                    </button>
                  ) : (
                    <button
                      className="icon paste"
                      title="Dán từ bộ nhớ tạm"
                      type="button"
                      onClick={async () => {
                        try {
                          pasteLinks(
                            (await navigator.clipboard.readText()).replace(
                              /\s+/g,
                              " ",
                            ),
                          );
                        } catch {
                          toast("Dùng Ctrl + V để dán link vào ô nhập.");
                        }
                      }}
                    >
                      <Clipboard size={17} />
                    </button>
                  )}
                </div>
                <button className="add-btn" aria-label="Thêm bài">
                  <Plus size={18} />
                  <span>Thêm bài</span>
                </button>
                <input
                  hidden
                  type="file"
                  ref={files}
                  multiple
                  accept="audio/*,.flac,.m4a,.opus"
                  aria-label="Tệp nhạc trên máy"
                  onChange={(e) => void importFiles(e.currentTarget)}
                />
                <button
                  type="button"
                  className="file-button"
                  title="Thêm tệp nhạc từ máy"
                  aria-label="Thêm tệp nhạc từ máy"
                  disabled={importing}
                  onClick={() => files.current?.click()}
                >
                  {importing ? (
                    <LoaderCircle className="spin" />
                  ) : (
                    <FileMusic />
                  )}
                </button>
              </form>
            )}
            <section className={canMove ? "table" : "table fixed-order"}>
              <span role="status" className="sr-only">
                {moved}
              </span>
              <header className="row labels">
                <span>#</span>
                <span>Bài hát</span>
                <span className="duration">Thời lượng</span>
                <span className="count-label">Số lần phát</span>
                <span className="order-label">
                  {canMove && (
                    <>
                      <span>Thứ tự</span>
                      <ArrowUpDown size={15} aria-label="Thứ tự" />
                    </>
                  )}
                </span>
                <span className="spacer" />
                <button
                  className={"icon " + (sort ? "active" : "")}
                  title="Sắp xếp"
                  onClick={() => open("sort")}
                >
                  <ArrowDownWideNarrow size={18} />
                </button>
              </header>
              {ids.map((id, index) => {
                const t = tracks[id],
                  active = id === current;
                return (
                  <div
                    className={"row song " + (active ? "current" : "")}
                    key={id}
                  >
                    <button
                      className="song-link"
                      onClick={() => play(id)}
                      aria-label={
                        (active && playing ? "Tạm dừng " : "Phát ") + t.title
                      }
                    >
                      <span className="index">
                        {active ? <Equalizer /> : index + 1}
                      </span>
                      <span className="hover-play">
                        {active && playing ? (
                          <Pause fill="currentColor" size={16} />
                        ) : (
                          <Play fill="currentColor" size={16} />
                        )}
                      </span>
                      <Cover track={t} />
                      <TrackTitle track={t} />
                    </button>
                    <span
                      className={
                        "duration " +
                        (!t.duration && !t.timing ? "pending" : "")
                      }
                    >
                      {t.timing === "unavailable" ? (
                        <button
                          title="Tải lại thời lượng"
                          onClick={() => metadata(id)}
                        >
                          <RefreshCw size={14} />
                          {trackTime(t)}
                        </button>
                      ) : (
                        trackTime(t)
                      )}
                    </span>
                    <div
                      className="stepper"
                      title="Tổng số lượt phát trước khi chuyển bài"
                    >
                      <button
                        aria-label={"Giảm số lần phát " + t.title}
                        disabled={t.plays <= 1}
                        onClick={() => updateTrack(id, { plays: t.plays - 1 })}
                      >
                        <Minus size={14} />
                      </button>
                      <button
                        className="amount"
                        aria-label={"Đặt số lần phát " + t.title}
                        onClick={() => open("plays", id)}
                      >
                        {t.plays}
                        <span>×</span>
                      </button>
                      <button
                        aria-label={"Tăng số lần phát " + t.title}
                        disabled={t.plays >= 99}
                        onClick={() => updateTrack(id, { plays: t.plays + 1 })}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="reorder">
                      {canMove && (
                        <>
                          <button
                            title="Di chuyển lên"
                            aria-label={"Di chuyển lên " + t.title}
                            disabled={index === 0}
                            onClick={(e) => move(index, -1, e.currentTarget)}
                          >
                            <ArrowUp size={16} />
                          </button>
                          <button
                            title="Di chuyển xuống"
                            aria-label={"Di chuyển xuống " + t.title}
                            disabled={index === ids.length - 1}
                            onClick={(e) => move(index, 1, e.currentTarget)}
                          >
                            <ArrowDown size={16} />
                          </button>
                        </>
                      )}
                    </div>
                    <Favorite id={id} />
                    <button
                      className="icon more"
                      title={"Tùy chọn " + t.title}
                      onClick={() => open("song", id)}
                    >
                      <Ellipsis size={19} />
                    </button>
                  </div>
                );
              })}
              {!ids.length && (
                <div className="empty">
                  <AudioLines size={32} />
                  <strong>
                    {view === "history"
                      ? "Chưa có lịch sử nghe"
                      : view === "likes"
                        ? "Thả tim để lưu bài hát tại đây"
                        : list?.smart
                          ? "Chưa có bài khớp bộ lọc"
                          : "Danh sách còn trống"}
                  </strong>
                  {view === "library" && (
                    <div className="library-welcome">
                      <button
                        className="primary"
                        onClick={() => open("youtube")}
                      >
                        <Youtube />
                        Mở thư viện YouTube
                      </button>
                      <button onClick={() => open("backup", "restore")}>
                        <Database size={16} />
                        Khôi phục từ SQLite
                      </button>
                    </div>
                  )}
                  {list?.smart && (
                    <button
                      className="primary"
                      onClick={() => open("smart", list.id)}
                    >
                      Sửa bộ lọc
                    </button>
                  )}
                  {list && !list.youtube && !list.smart && (
                    <button className="primary" onClick={() => open("pick")}>
                      Thêm từ thư viện
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>
        </article>
      </main>
      {mini && (
        <Suspense fallback={null}>
          <MiniFocus />
        </Suspense>
      )}
      <Player
        queue={() => open("queue")}
        room={room || desk}
        pet={() => open("pet")}
      />
      {modal === "youtube" && (
        <YouTubePanel close={close} navigate={navigate} target={target} />
      )}
      {modal === "save-copy" && list?.youtube && (
        <SaveCopy close={close} navigate={navigate} list={list} />
      )}
      {modal === "universe" && (
        <Suspense
          fallback={
            <Modal title="Pet Universe" close={close}>
              <p>Đang mở phòng…</p>
            </Modal>
          }
        >
          <PetUniverse
            close={close}
            initial={species.find((s) => s.id === target)?.id}
            wardrobe={(id) => open("wardrobe", id)}
          />
        </Suspense>
      )}
      {(modal === "pet" || modal === "wardrobe") && (
        <PixelPet
          fitting={
            modal === "wardrobe"
              ? species.find((s) => s.id === target)?.id
              : undefined
          }
          close={modal === "wardrobe" ? () => open("universe", target) : close}
          universe={() => open("universe", target)}
        />
      )}
      {modal === "analytics" && <Analytics close={close} navigate={navigate} />}
      {modal === "smart" && (
        <SmartPlaylist
          close={close}
          navigate={navigate}
          list={target && list?.smart && list.id === target ? list : undefined}
        />
      )}
      {modal === "labels" && selected && !selected.session && (
        <TrackLabels close={close} track={selected} />
      )}
      {modal === "backup" && (
        <BackupPanel close={close} restore={target === "restore"} />
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
      {modal === "sync" && (
        <SyncPanel key={invitation} invitation={invitation} close={close} />
      )}
      {modal === "focus" && (
        <FocusDialog source={view} title={title} ids={ids} close={close} />
      )}
      {modal === "queue" &&
        modalBox(
          focusing ? "Hàng đợi Focus" : "Hàng đợi",
          <Queue close={close} />,
        )}
      {modal === "keys" &&
        modalBox(
          "Phím tắt",
          shortcuts.map(([name, key]) => (
            <div key={key} className="option">
              {name}
              <kbd>{key}</kbd>
            </div>
          )),
        )}
      {modal === "studio" && <ThemeStudio close={close} room={toggleRoom} />}
      {modal === "settings" &&
        modalBox(
          "Tùy chỉnh",
          <>
            <button className="option" onClick={() => open("studio")}>
              Theme Studio <Palette />
            </button>
            <button className="option" onClick={() => open("pet")}>
              Pixel Pet <PawPrint />
            </button>
            <button className="option" onClick={() => open("youtube")}>
              {account
                ? "Tài khoản Google và YouTube"
                : "Đăng nhập bằng Google"}
              <Youtube />
            </button>
            <button className="option" onClick={() => open("backup")}>
              Sao lưu SQLite <Database />
            </button>
            <SceneSettings />
            <button
              className="option"
              onClick={() => {
                close();
                toggleRoom();
              }}
            >
              Mở toàn màn hình <kbd>F</kbd>
            </button>
            <WaveOptions />
            <label className="option">
              Phông chữ lập trình
              <input
                type="checkbox"
                checked={l.mono}
                onChange={() => edit({ mono: !l.mono })}
              />
            </label>
            <label className="option">
              Chuyển động sóng âm và hình nền
              <input
                type="checkbox"
                checked={l.animated}
                onChange={() => edit({ animated: !l.animated })}
              />
            </label>
            <button className="option" onClick={() => open("profile")}>
              Tên và ảnh đại diện
              <Cover n={l.avatar} />
            </button>
            <SyncButton settings open={() => open("sync")} />
          </>,
        )}
      {["profile", "create", "edit", "rename", "plays"].includes(modal) &&
        (!["rename", "plays"].includes(modal) || selected) &&
        (modal !== "edit" || list) && (
          <Editor
            mode={modal}
            youtube={() => open("youtube")}
            track={selected}
            close={close}
            navigate={navigate}
          />
        )}
      {modal === "sort" &&
        modalBox(
          "Sắp xếp theo",
          sortNames.map((label, i) => (
            <button
              className="option"
              key={i}
              onClick={() => {
                setSort(i);
                close();
              }}
            >
              {label}
              {sort === i && <Check />}
            </button>
          )),
        )}
      {modal === "playlist" &&
        modalBox(
          title,
          <>
            {ids.some((id) => tracks[id].video) && (
              <button
                className="action"
                onClick={async () => {
                  close();
                  try {
                    await navigator.clipboard.writeText(
                      ids
                        .filter((id) => tracks[id].video)
                        .map((id) => link(tracks[id].video!))
                        .join("\n"),
                    );
                    toast("Đã sao chép các link YouTube");
                  } catch {
                    toast("Trình duyệt chưa cho phép sao chép.");
                  }
                }}
              >
                <Copy />
                Sao chép các link YouTube
              </button>
            )}
            {list?.youtube && (
              <button className="action" onClick={() => open("save-copy")}>
                <Copy />
                Lưu bản sao để sửa
              </button>
            )}
            {list?.smart && (
              <>
                <button
                  className="action"
                  onClick={() => open("smart", list.id)}
                >
                  <ListFilter />
                  Sửa bộ lọc
                </button>
                <button
                  className="action"
                  onClick={() => makeStatic(list, ids, navigate)}
                >
                  <Copy />
                  Lưu thành playlist thường
                </button>
              </>
            )}
            {list && !list.youtube && !list.smart && (
              <>
                <button className="action" onClick={() => open("edit")}>
                  <Pencil />
                  Chỉnh sửa playlist
                </button>
                <button className="action" onClick={() => open("pick")}>
                  <ListPlus />
                  Thêm từ thư viện
                </button>
              </>
            )}
            <button className="action" onClick={() => open("sort")}>
              <ArrowDownWideNarrow />
              Sắp xếp bài hát
            </button>
            <button className="action" onClick={() => open("create")}>
              <Plus />
              Tạo playlist mới
            </button>
            {list && !list.youtube && (
              <button className="action danger" onClick={() => open("delete")}>
                <Trash2 />
                Xóa playlist
              </button>
            )}
          </>,
        )}
      {modal === "delete" &&
        list &&
        modalBox(
          "Xóa playlist?",
          <>
            <p>Các bài trong “{title}” vẫn có trong thư viện.</p>
            <button
              className="primary danger"
              onClick={() => {
                if (state().source === view && state().focus) endFocus();
                if (state().source === view)
                  patch({ source: "library", queue: getIds(l, "library") });
                edit({ lists: lists.filter((p) => p.id !== view) });
                navigate("library");
              }}
            >
              Xóa playlist
            </button>
          </>,
        )}
      {modal === "pick" &&
        list &&
        !list.smart &&
        modalBox(
          "Thêm từ thư viện",
          <>
            {Object.values(tracks)
              .filter((t) => !t.session)
              .map((t) => (
                <button
                  className="result"
                  key={t.id}
                  disabled={ids.includes(t.id)}
                  onClick={() =>
                    edit({
                      lists: lists.map((p) =>
                        p.id === view ? { ...p, ids: [...p.ids, t.id] } : p,
                      ),
                    })
                  }
                >
                  <Cover track={t} />
                  <TrackTitle track={t} />
                  {ids.includes(t.id) ? <Check /> : <Plus />}
                </button>
              ))}
            <button className="primary" onClick={close}>
              Xong
            </button>
          </>,
        )}
      {modal === "song" &&
        selected &&
        modalBox(
          selected.title,
          <>
            <button className="action" onClick={() => open("to-list", target)}>
              <ListPlus />
              Thêm vào playlist
            </button>
            <button className="action" onClick={() => open("plays", target)}>
              <Repeat2 />
              Đặt số lần phát
            </button>
            <button className="action" onClick={() => open("rename", target)}>
              <Pencil />
              Đổi tên bài hát
            </button>
            {!selected.session && (
              <button className="action" onClick={() => open("labels", target)}>
                <Tags />
                Nhãn bài hát
              </button>
            )}
            <button
              className="action"
              onClick={() => {
                like(target);
                close();
              }}
            >
              <Heart />
              {likes.includes(target) ? "Bỏ yêu thích" : "Thêm vào yêu thích"}
            </button>
            {selected.video && (
              <>
                <a
                  className="action"
                  href={link(selected.video)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink />
                  Mở trên YouTube
                </a>
                <button
                  className="action"
                  onClick={async () => {
                    close();
                    try {
                      await navigator.clipboard.writeText(
                        link(selected.video!),
                      );
                      toast("Đã sao chép link");
                    } catch {
                      toast("Không thể sao chép link");
                    }
                  }}
                >
                  <Copy />
                  Sao chép link
                </button>
              </>
            )}
            {view !== "likes" && !list?.youtube && !list?.smart && (
              <button
                className="action danger"
                onClick={() =>
                  view === "library" ? open("remove", target) : remove()
                }
              >
                <Trash2 />
                Xóa khỏi{" "}
                {list
                  ? "playlist"
                  : view === "history"
                    ? "lịch sử"
                    : "thư viện"}
              </button>
            )}
          </>,
        )}
      {modal === "remove" &&
        selected &&
        modalBox(
          "Xóa khỏi thư viện?",
          <>
            <p>“{selected.title}” sẽ bị xóa khỏi tất cả playlist.</p>
            <button className="primary danger" onClick={remove}>
              Xóa bài hát
            </button>
          </>,
        )}
      {modal === "to-list" &&
        selected &&
        modalBox(
          "Thêm vào playlist",
          <>
            {lists
              .filter((p) => !p.youtube && !p.smart)
              .map((p) => (
                <button
                  key={p.id}
                  disabled={p.ids.includes(target)}
                  className="result"
                  onClick={() => {
                    edit({
                      lists: lists.map((x) =>
                        x.id === p.id ? { ...x, ids: [...x.ids, target] } : x,
                      ),
                    });
                    close();
                    toast("Đã thêm vào " + p.name);
                  }}
                >
                  <Cover n={p.cover} />
                  {p.name}
                  {p.ids.includes(target) ? <Check /> : <Plus />}
                </button>
              ))}
            <button className="action" onClick={() => open("create", target)}>
              <Plus />
              Tạo playlist mới
            </button>
          </>,
        )}
    </div>
  );
}
function Editor({
  mode,
  youtube,
  track,
  close,
  navigate,
}: {
  mode: string;
  youtube: () => void;
  track?: Track;
  close: () => void;
  navigate: (id: string) => void;
}) {
  const l = lib(),
    list = l.lists.find((p) => p.id === l.view);
  const profile = mode === "profile",
    plays = mode === "plays",
    rename = mode === "rename",
    create = mode === "create";
  const [value, setValue] = useState(
    plays
      ? String(track!.plays)
      : profile
        ? l.username
        : rename
          ? track!.title
          : create
            ? ""
            : list!.name,
  );
  const [cover, setCover] = useState(
    profile ? l.avatar : create ? 5 : list?.cover || 0,
  );
  const title = plays
    ? "Số lần phát"
    : rename
      ? "Đổi tên bài hát"
      : profile
        ? "Hồ sơ của bạn"
        : create
          ? "Tạo playlist"
          : "Chỉnh sửa playlist";
  return (
    <Modal title={title} close={close}>
      {profile && (
        <button className="action profile-connect" onClick={youtube}>
          <Youtube />
          {account ? "Tài khoản Google và YouTube" : "Đăng nhập bằng Google"}
          <ChevronDown size={16} />
        </button>
      )}
      <form
        className="editor"
        onSubmit={(e) => {
          e.preventDefault();
          const name = value.trim();
          if (!name) return;
          if (plays) updateTrack(track!.id, { plays: Number(name) });
          else if (rename)
            updateTrack(track!.id, { title: name, custom: true });
          else if (profile) edit({ username: name, avatar: cover });
          else if (create) {
            const id = crypto.randomUUID?.() ?? "list-" + Date.now();
            edit({
              lists: [
                ...l.lists,
                { id, name, cover, ids: track ? [track.id] : [] },
              ],
            });
            navigate(id);
          } else
            edit({
              lists: l.lists.map((p) =>
                p === list ? { ...p, name, cover } : p,
              ),
            });
          close();
        }}
      >
        <label>
          {plays
            ? "Tổng số lượt phát trước khi chuyển bài (1–99)"
            : profile
              ? "Tên hiển thị"
              : rename
                ? "Tên bài hát"
                : "Tên playlist"}
          <input
            required
            autoFocus
            value={value}
            type={plays ? "number" : "text"}
            min="1"
            max="99"
            maxLength={profile ? 18 : rename ? 160 : 55}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Nhập tên..."
          />
        </label>
        {!plays && !rename && (
          <>
            <h3>{profile ? "Ảnh đại diện" : "Ảnh bìa"}</h3>
            <div className="choices">
              {Array.from({ length: 9 }, (_, i) => (
                <button
                  type="button"
                  key={i}
                  aria-label={"Ảnh " + (i + 1)}
                  className={i === cover ? "picked" : ""}
                  onClick={() => setCover(i)}
                >
                  <Cover n={i} />
                </button>
              ))}
            </div>
          </>
        )}
        <button className="primary" disabled={!value.trim()}>
          {create ? "Tạo playlist" : "Lưu"}
        </button>
      </form>
    </Modal>
  );
}
export function mount(root: HTMLElement) {
  createRoot(root).render(<App />);
}
