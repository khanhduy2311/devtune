import { showTool } from "./desk/tools";
import {
  applyPreset,
  savePreset,
  findPreset,
  usePresets,
} from "./desk/workspaces";
import { templates } from "./desk/presets";
import { ambientCommand, sounds, channels } from "./desk/mix";
import { resumeAmbience, stopAmbience, setLevel } from "./desk/ambience";
import { timerAction, useDeskClock } from "./desk/state";
import {
  useState,
  useRef,
  useImperativeHandle,
  useEffect,
  type Ref,
} from "react";
import {
  Terminal,
  Search,
  CornerDownLeft,
  ArrowUpLeft,
  X,
  History,
  Trash2,
  Play,
  Timer,
} from "lucide-react";
import { useLib, usePlayer, state, edit, updateTrack, toast } from "./store";
import { waveStyles, wallpapers, clock, norm, getIds } from "./model";
import {
  toggle,
  advance,
  volume,
  runFocus,
  endFocus,
  start,
  setSleep,
} from "./playback";
import {
  cleanName,
  readCommand,
  parseFocus,
  commandHelp,
  durationSeconds,
  findTrack,
  themeNames,
} from "./commands";
import { Cover, TrackTitle } from "./ui";
import "./terminal.css";

import { storageKey } from "./account/session";
const historyKey = storageKey("devtune-command-history");
function previous() {
  try {
    const saved = JSON.parse(localStorage.getItem(historyKey) || "null");
    if (Array.isArray(saved))
      return saved
        .filter((v): v is string => typeof v === "string" && v.length <= 256)
        .slice(0, 12);
  } catch {
    /* Optional, kept only on this device. */
  }
  return [] as string[];
}
function storeHistory(lines: string[]) {
  try {
    localStorage.setItem(historyKey, JSON.stringify(lines));
  } catch {
    /* No storage. */
  }
}
export type TerminalHandle = { activate: () => void; reset: () => void };
type Props = {
  ref: Ref<TerminalHandle>;
  open: (key: string) => void;
  navigate: (id: string) => void;
  ids: string[];
  title: string;
  room: () => void;
};
export function MusicTerminal({
  ref,
  open,
  navigate,
  ids,
  title,
  room,
}: Props) {
  const l = useLib();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(false);
  const [commands, setCommands] = useState(false);
  const [memory, setMemory] = useState(previous);
  const [selected, select] = useState(-1);
  const [warning, warn] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  function reset() {
    setActive(false);
    setCommands(false);
    setQuery("");
    select(-1);
    warn("");
    input.current?.blur();
  }
  function activate() {
    setActive(true);
    setCommands(true);
    warn("");
    select(-1);
    input.current?.focus();
    input.current?.select();
  }
  useImperativeHandle(ref, () => ({ activate, reset }));
  const value = query.trim();
  const { name, arg, known, explicit } = readCommand(query);
  const q = norm(value);
  const tracks = Object.values(l.tracks);
  const byTitle = l.lists.filter((list) => norm(list.name).includes(q));
  const byTrack = tracks.filter((t) =>
    norm(t.title + " " + t.author).includes(q),
  );
  const examples = commandHelp.filter(
    ([cmd]) => !name || name === "help" || cmd.startsWith(name),
  );
  const terminal =
    active &&
    (explicit ||
      known ||
      (commands &&
        (!value || (!!examples.length && !byTitle.length && !byTrack.length))));
  const show = active && (terminal || !!value);
  const suggestions: { text: string; caption: string; history?: boolean }[] =
    [];
  const add = (text: string, caption: string, history = false) => {
    if (!suggestions.some((s) => s.text === text))
      suggestions.push({ text, caption, history });
  };
  if (terminal) {
    if (!value) memory.slice(0, 3).forEach((s) => add(s, "Đã dùng", true));
    if (name === "play" || name === "shuffle") {
      l.lists
        .filter((list) => norm(list.name).includes(cleanName(arg)))
        .forEach((p) => add(name + " " + p.name, "Playlist"));
      if (name === "play")
        tracks
          .filter((t) =>
            norm(t.title + " " + t.author).includes(cleanName(arg)),
          )
          .slice(0, 9)
          .forEach((t) => add("play " + t.title, t.author));
    } else if (name === "theme")
      themeNames
        .filter((s) => s.startsWith(arg.toLowerCase()))
        .forEach((s) => add("theme " + s, "Màu chủ đạo"));
    else if (name === "wave")
      waveStyles.forEach((w) => add("wave " + w, "Kiểu sóng âm"));
    else if (name === "wallpaper")
      wallpapers.forEach((wall, i) =>
        add(
          "wallpaper " + wall,
          ["Thành phố neon", "Mưa đêm", "Theo giờ địa phương", "Ảnh tĩnh"][i],
        ),
      );
    else if (name === "mode") {
      for (const t of templates)
        if (t.mode.startsWith(arg.toLowerCase())) add("mode " + t.mode, t.name);
      for (const p of usePresets.getState().saved)
        if (p.name.toLowerCase().includes(arg.toLowerCase()))
          add("mode " + p.name, "Không gian của bạn");
    } else if (name === "ambient") {
      add("ambient", "Mở bộ trộn âm nền");
      for (const key of sounds)
        if (key.startsWith(arg.split(" ")[0].toLowerCase()))
          add("ambient " + key + " 40", channels[key]);
      add("ambient off", "Tắt âm nền");
      add("ambient on", "Phát lại âm nền");
    } else if (name === "focus") {
      add("focus", "Mở phòng tập trung, việc và ghi chú");
      add("focus 25m", "Xếp nhạc cho 25 phút");
      add("focus 50m --no-repeat", "Mỗi bài tối đa một lượt");
      const t = l.tracks[ids[ids.length - 1]];
      if (t) add('focus 25m --end "' + t.title + '"', "Chọn bài kết");
    }
    examples.forEach(([cmd, hint]) => add(cmd, hint));
  }
  const total = terminal ? suggestions.length : byTitle.length + byTrack.length;
  useEffect(() => {
    if (selected < 0) {
      results.current?.scrollTo(0, 0);
      return;
    }
    results.current
      ?.querySelector(".highlight")
      ?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  function change(s: string) {
    setQuery(s);
    warn("");
    select(-1);
    setActive(true);
  }
  function run(line: string) {
    const { name, arg, known } = readCommand(line);
    const p = state(),
      track = l.tracks[p.current];
    const list = arg
      ? (l.lists.find((t) => norm(t.name) === cleanName(arg)) ??
        l.lists.find((t) => norm(t.name).includes(cleanName(arg))))
      : undefined;
    if (!known) {
      warn("Không có lệnh này. Gõ help để xem danh sách.");
      return;
    }
    if (name === "help") {
      change("> ");
      setCommands(true);
      return;
    }
    const choice = arg.toLowerCase();
    switch (name) {
      case "play": {
        if (!arg) {
          if (!p.playing && !p.loading) toggle();
          break;
        }
        if (!cleanName(arg)) return warn("Nhập tên bài hát hoặc playlist.");
        const song =
          findTrack(
            ids.map((id) => l.tracks[id]),
            arg,
          ) ?? findTrack(tracks, arg);
        if (list && (!song || norm(list.name) === cleanName(arg))) {
          if (!list.ids.length) return warn("Playlist đang trống.");
          navigate(list.id);
          start(list.id, undefined, false);
        } else if (song)
          start(
            ids.includes(song.id) ? l.view : "library",
            song.id,
            false,
            ids.includes(song.id) ? ids : getIds(l, "library"),
          );
        else return warn("Không tìm thấy bài hát hoặc playlist.");
        break;
      }
      case "pause":
        if (p.playing || p.loading) toggle();
        break;
      case "next":
        advance(1);
        break;
      case "prev":
        advance(-1);
        break;
      case "repeat": {
        if (!track) return warn("Hãy chọn một bài trước.");
        if (p.focus)
          return warn("Lượt lặp trong Focus do phiên đang chạy quyết định.");
        if (!/^[1-9]\d?$/.test(arg))
          return warn("Nhập tổng số lượt phát từ 1 đến 99.");
        updateTrack(track.id, { plays: Number(arg) });
        toast("Bài hiện tại · " + arg + " lượt");
        break;
      }
      case "volume":
        if (!/^\d{1,3}$/.test(arg) || Number(arg) > 100)
          return warn("Nhập âm lượng từ 0 đến 100.");
        volume(Number(arg));
        toast("Âm lượng · " + Number(arg) + "%");
        break;
      case "theme": {
        const theme = themeNames.indexOf(choice.replace(/\s+/g, "-"));
        if (theme < 0) return warn("Chọn một màu có trong danh sách.");
        edit({ theme, accent: "" });
        toast("Giao diện · " + choice);
        break;
      }
      case "shuffle": {
        if (arg && !list) return warn("Không thấy playlist này.");
        const source = list?.id || l.view;
        if (!getIds(l, source).length) return warn("Playlist đang trống.");
        if (list) navigate(source);
        start(source, undefined, true);
        break;
      }
      case "sleep": {
        const seconds = durationSeconds(arg);
        if (choice === "off") setSleep(0);
        else if (seconds && seconds <= 24 * 3600) {
          setSleep(seconds);
          toast("Tự dừng sau " + clock(seconds));
        } else
          return warn(
            "Dùng sleep 30m, sleep 1h hoặc sleep off. Tối đa 24 giờ.",
          );
        break;
      }
      case "focus": {
        if (!arg) {
          open("desk");
          break;
        }
        if (choice === "stop") {
          if (!p.focus) return warn("Chưa có phiên Focus nào.");
          endFocus();
          break;
        }
        const options = parseFocus(
          arg,
          ids.map((id) => l.tracks[id]),
        );
        if (typeof options === "string") return warn(options);
        if (!runFocus(l.view, title, ids, options))
          return warn(
            "Không xếp được bài trọn vẹn. Thử thời gian dài hơn hoặc đổi bài kết.",
          );
        break;
      }
      case "wave": {
        const waveStyle = waveStyles.find((s) => s === choice);
        if (!waveStyle) return warn("Chọn bars, ribbon hoặc pixel.");
        edit({ waveStyle });
        break;
      }
      case "wallpaper": {
        const wallpaper = wallpapers.find((s) => s === choice);
        if (!wallpaper) return warn("Chọn neon, rain, auto hoặc still.");
        edit({ wallpaper });
        break;
      }

      case "ambient": {
        const command = ambientCommand(arg);
        if (!command)
          return warn("Thử ambient rain 60, ambient on hoặc ambient off.");
        if (command.type === "open") {
          showTool("ambient");
          open("desk");
        } else if (command.type === "off") stopAmbience();
        else if (command.type === "on") resumeAmbience();
        else setLevel(command.key, command.level);
        break;
      }
      case "workspace":
      case "mode": {
        if (!arg) {
          showTool("presets");
          open("desk");
          break;
        }
        if (name === "workspace" && /^save(?:\s|$)/i.test(arg)) {
          const error = savePreset(arg.slice(4));
          if (error) return warn(error);
          toast("Đã lưu " + arg.slice(4).trim());
          break;
        }
        const preset = findPreset(arg);
        if (!preset) return warn("Chưa có không gian này. Thử mode coding.");
        applyPreset(preset);
        open("desk");
        break;
      }
      case "journal":
      case "garden":
      case "stats":
        showTool(name === "stats" ? "analytics" : name);
        open("desk");
        break;
      case "flowtime": {
        const t = useDeskClock.getState().timer;
        if (!t.flow && t.status !== "idle")
          return warn("Đang có phiên khác. Hãy mở Focus để chuyển chế độ.");
        if (!t.flow) timerAction({ type: "flow" });
        open("desk");
        break;
      }
      case "studio":
      case "analytics":
      case "smart":
      case "universe":
      case "backup":
      case "youtube":
      case "pet":
      case "sync":
        open(name);
        break;
      case "room":
        room();
        break;
    }
    const entry = (name + (arg ? " " + arg : "")).slice(0, 256);
    if (!/https?:|#sync|dt1\./i.test(entry)) {
      const next = [entry, ...memory.filter((v) => v !== entry)].slice(0, 12);
      setMemory(next);
      storeHistory(next);
    }
    reset();
  }
  function chooseResult(index: number) {
    if (terminal) {
      run(index >= 0 && suggestions[index] ? suggestions[index].text : query);
      return;
    }
    const i = index >= 0 ? index : 0;
    if (!value) return;
    if (byTitle[i]) navigate(byTitle[i].id);
    else if (byTrack[i - byTitle.length])
      start("library", byTrack[i - byTitle.length].id);
    else return;
    reset();
  }
  const displayed = active && terminal;
  return (
    <div
      className={"search" + (displayed ? " command-search" : "")}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setActive(false);
          setCommands(false);
          setQuery("");
          select(-1);
          warn("");
        }
      }}
    >
      <button
        className="prompt-key"
        type="button"
        onClick={activate}
        title="Music Terminal · Ctrl K"
        aria-label="Mở Music Terminal"
      >
        <Terminal size={18} />
      </button>
      <input
        ref={input}
        placeholder={
          displayed
            ? "Gõ lệnh hoặc tìm bài hát…"
            : "Tìm bài hát, playlist, lệnh…"
        }
        aria-label="Tìm kiếm"
        value={query}
        autoComplete="off"
        spellCheck={false}
        aria-expanded={show}
        aria-controls="music-results"
        role="combobox"
        aria-autocomplete="list"
        aria-activedescendant={selected >= 0 ? "cmd-" + selected : undefined}
        onFocus={() => setActive(true)}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Enter") {
            e.preventDefault();
            if (value || selected >= 0) chooseResult(selected);
          }
          if (e.key === "Escape") {
            e.preventDefault();
            reset();
          }
          if (show && total && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            select((i) =>
              i < 0
                ? e.key === "ArrowDown"
                  ? 0
                  : total - 1
                : (i + (e.key === "ArrowDown" ? 1 : -1) + total) % total,
            );
          }
          if (
            terminal &&
            e.key === "Tab" &&
            !e.shiftKey &&
            total &&
            suggestions[Math.max(0, selected)].text !== query
          ) {
            e.preventDefault();
            change(suggestions[Math.max(0, selected)].text);
          }
        }}
      />
      {value ? (
        <button
          className="icon execute"
          aria-label="Chạy lệnh hoặc tìm"
          onClick={() => chooseResult(selected)}
        >
          <CornerDownLeft size={15} />
        </button>
      ) : null}
      {active && (value || displayed) ? (
        <button
          className="icon clear-term"
          aria-label="Đóng tìm kiếm"
          onClick={reset}
        >
          <X size={15} />
        </button>
      ) : (
        <kbd onClick={activate}>Ctrl K</kbd>
      )}
      {show && (
        <div
          className="results"
          ref={results}
          id="music-results"
          role="listbox"
          aria-label={terminal ? "Music Terminal" : "Kết quả tìm kiếm"}
          onMouseDown={(e) => e.preventDefault()}
        >
          {terminal ? (
            <>
              <div className="terminal-head">
                <Terminal size={16} /> Music Terminal
                <span>↑ ↓ · Tab · Enter</span>
                {memory.length > 0 && (
                  <button
                    type="button"
                    className="icon"
                    aria-label="Xóa lịch sử lệnh"
                    title="Xóa lịch sử lệnh"
                    onClick={() => {
                      setMemory([]);
                      storeHistory([]);
                      select(-1);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              {warning && (
                <p className="command-error" role="alert">
                  {warning}
                </p>
              )}
              {suggestions.map((item, i) => (
                <div
                  key={item.text}
                  className={"term-line" + (i === selected ? " highlight" : "")}
                  id={"cmd-" + i}
                  role="option"
                  aria-selected={i === selected}
                >
                  <button
                    className="command-execute"
                    onClick={() => run(item.text)}
                    title={item.text}
                  >
                    {item.history ? <History size={15} /> : <Chevron />}
                    <span>{item.text}</span>
                    <small>{item.caption}</small>
                  </button>
                  <button
                    className="icon"
                    type="button"
                    aria-label={"Điền " + item.text}
                    title="Điền lệnh · Tab"
                    onClick={() => {
                      change(item.text);
                      input.current?.focus();
                    }}
                  >
                    <ArrowUpLeft size={15} />
                  </button>
                </div>
              ))}
              {!suggestions.length && !warning && (
                <p>Gõ help để xem các lệnh.</p>
              )}
            </>
          ) : (
            <>
              {byTitle.map((p, i) => (
                <button
                  role="option"
                  aria-selected={i === selected}
                  className={"result" + (selected === i ? " highlight" : "")}
                  id={"cmd-" + i}
                  key={p.id}
                  onClick={() => chooseResult(i)}
                >
                  <Cover n={p.cover} />
                  <span>{p.name}</span>
                  <small>Playlist</small>
                </button>
              ))}
              {byTrack.map((t, i) => (
                <button
                  role="option"
                  aria-selected={i + byTitle.length === selected}
                  className={
                    "result" +
                    (selected === i + byTitle.length ? " highlight" : "")
                  }
                  id={"cmd-" + (i + byTitle.length)}
                  key={t.id}
                  onClick={() => chooseResult(i + byTitle.length)}
                >
                  <Cover track={t} />
                  <TrackTitle track={t} />
                  <Play size={15} />
                </button>
              ))}
              {!total && (
                <p>
                  <Search size={14} /> Không tìm thấy kết quả.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
function Chevron() {
  return (
    <span aria-hidden="true" className="cmd-arrow">
      ›
    </span>
  );
}
export function SleepBadge() {
  const until = usePlayer((p) => p.sleepUntil);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!until) return;
    const tick = () =>
      setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until]);
  if (!until) return null;
  return (
    <button
      className="sleep-badge"
      title="Hủy hẹn giờ"
      aria-label="Hủy hẹn giờ"
      onClick={() => setSleep(0)}
    >
      <Timer size={15} />
      {clock(left)}
      <X size={13} />
    </button>
  );
}
