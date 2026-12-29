import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Volume1,
  Shuffle,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Repeat2,
  ListMusic,
  LoaderCircle,
  X,
  ExternalLink,
  ArrowLeftRight,
} from "lucide-react";
import { useLib, usePlayer, lib, state } from "./store";
import { clock, link, type Track } from "./model";
import {
  advance,
  seek,
  toggle,
  mute,
  volume,
  randomize,
  repeat,
  mountVideo,
  closeVideo,
  choose,
} from "./playback";
import { Cover, Favorite, TrackTitle, styleVar, Equalizer } from "./ui";
const pattern = Array.from(
  { length: 180 },
  (_, i) => 25 + Math.sin(i * 2.9) ** 2 * 55 + 20 * Math.cos(i * 0.3),
);
function Timeline({ track: t }: { track: Track }) {
  const time = usePlayer((s) => s.time);
  const pct = (time / (t.duration || 1)) * 100;
  return (
    <div className="timeline">
      <span>{clock(time)}</span>
      <div className="wave" style={styleVar("pct", pct + "%")}>
        <div className="bars">
          {(t.peaks || pattern).map((x, i) => {
            const f =
              0.48 +
              0.27 * Math.sin(i * 0.25) +
              0.2 * Math.sin(i * 0.67) +
              0.1 * Math.sin(i * 4.3);
            return (
              <i
                className={i / 1.8 < pct ? "past" : ""}
                key={i}
                style={{
                  height: Math.max(9, Math.min(100, (20 + x) * f)) + "%",
                  animationDelay: -i * 0.079 + "s",
                }}
              />
            );
          })}
        </div>
        <input
          aria-label="Tua bài hát"
          title="Tua bài hát"
          type="range"
          step=".1"
          value={Math.min(time, t.duration)}
          disabled={!t.duration}
          max={t.duration || 1}
          onChange={(e) => seek(e.target.valueAsNumber)}
        />
      </div>
      <span>{t.duration ? clock(t.duration) : "--:--"}</span>
    </div>
  );
}
function Video({ t, token }: { t: Track; token: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState(false);
  const error = usePlayer((p) => p.error);
  useEffect(() => mountVideo(ref.current!, t.video!, token), [t.video, token]);
  return (
    <aside className={"video " + (left ? "left" : "")}>
      <header>
        <a href={link(t.video!)} target="_blank" rel="noreferrer">
          YouTube <ExternalLink size={14} />
        </a>
        <button
          className="icon move"
          title="Chuyển vị trí video"
          onClick={() => setLeft(!left)}
        >
          <ArrowLeftRight />
        </button>
        <button
          className="icon"
          title="Đóng và dừng video"
          onClick={closeVideo}
        >
          <X />
        </button>
      </header>
      <div ref={ref} className="embed" />
      {error && (
        <div className="error">
          {error} <button onClick={toggle}>Thử lại</button>
        </div>
      )}
    </aside>
  );
}
export function Player({ queue }: { queue: () => void }) {
  const { current, token, random, loop, loading, playing, round, error } =
    usePlayerWithoutTime();
  const t = useLib((l) => l.tracks[current]);
  const v = useLib((l) => l.volume);
  const [big, setBig] = useState(false);
  const expanded = big && !!t && !t.video;
  useEffect(() => {
    if (!t || t.video) setBig(false);
  }, [t?.id]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        document.querySelector("dialog[open]") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (e.key === "Escape") setBig(false);
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      }
      if (e.key.toLowerCase() === "m") mute();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const sign = e.key === "ArrowRight" ? 1 : -1;
        if (e.shiftKey) advance(sign);
        else seek(state().time + 5 * sign);
      }
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        volume(lib().volume + (e.key === "ArrowUp" ? 5 : -5));
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      {t?.video && token > 0 && <Video t={t} token={token} />}
      {!!error && !t?.video && <div className="toast">{error}</div>}
      <footer className={"player " + (expanded ? "expanded" : "")}>
        {expanded && (
          <button
            className="icon minimize"
            title="Thu nhỏ"
            onClick={() => setBig(false)}
          >
            <Minimize2 />
          </button>
        )}
        <div className="now">
          {t ? (
            <>
              <button
                className="now-title"
                title={t.video ? "Phát hoặc tạm dừng" : "Mở rộng trình phát"}
                onClick={() => (t.video ? toggle() : setBig(!big))}
              >
                <Cover track={t} />
                <TrackTitle track={t} />
              </button>
              <Favorite id={current} />
              {t.plays > 1 && (
                <small className="round" title="Lượt phát hiện tại">
                  {round}/{t.plays}
                </small>
              )}
            </>
          ) : (
            <span>Chưa chọn bài hát</span>
          )}
        </div>
        <div className="center">
          <div className="controls">
            <button
              className={"icon extra " + (random ? "active" : "")}
              title="Phát ngẫu nhiên"
              aria-pressed={random}
              onClick={randomize}
            >
              <Shuffle size={18} />
            </button>
            <button
              className="icon prev"
              title="Bài trước"
              onClick={() => advance(-1)}
            >
              <SkipBack fill="currentColor" />
            </button>
            <button
              className="main-play"
              title={playing ? "Tạm dừng" : "Phát"}
              aria-label={playing ? "Tạm dừng" : "Phát"}
              onClick={toggle}
            >
              {loading ? (
                <LoaderCircle className="spin" />
              ) : playing ? (
                <Pause size={21} fill="currentColor" />
              ) : (
                <Play size={21} fill="currentColor" />
              )}
            </button>
            <button
              className="icon"
              title="Bài tiếp theo"
              onClick={() => advance(1)}
            >
              <SkipForward fill="currentColor" />
            </button>
            <button
              className={"icon extra " + (loop ? "active" : "")}
              title="Lặp cả danh sách"
              aria-pressed={loop}
              onClick={repeat}
            >
              <Repeat2 size={20} />
            </button>
          </div>
          {t && <Timeline track={t} />}
        </div>
        <div className="tools">
          <button className="icon" title="Hàng đợi" onClick={queue}>
            <ListMusic />
          </button>
          <div className="volume">
            <button
              className="icon"
              title={v ? "Tắt tiếng" : "Bật tiếng"}
              onClick={mute}
            >
              {v > 50 ? <Volume2 /> : v ? <Volume1 /> : <VolumeX />}
            </button>
            <input
              aria-label="Âm lượng"
              title={v + "%"}
              type="range"
              value={v}
              max="100"
              style={styleVar("v", v + "%")}
              onChange={(e) => volume(e.target.valueAsNumber)}
            />
          </div>
          {t && !t.video && (
            <button
              className="icon expand"
              title={expanded ? "Thu nhỏ" : "Mở rộng"}
              onClick={() => setBig(!big)}
            >
              {expanded ? <Minimize2 /> : <Maximize2 size={18} />}
            </button>
          )}
        </div>
      </footer>
    </>
  );
}
function usePlayerWithoutTime() {
  const current = usePlayer((s) => s.current),
    token = usePlayer((s) => s.token),
    random = usePlayer((s) => s.random),
    loop = usePlayer((s) => s.loop),
    playing = usePlayer((s) => s.playing),
    loading = usePlayer((s) => s.loading),
    round = usePlayer((s) => s.round),
    error = usePlayer((s) => s.error);
  return { current, token, random, loop, playing, loading, round, error };
}
export function Queue({ close }: { close: () => void }) {
  const queue = usePlayer((s) => s.queue),
    current = usePlayer((s) => s.current);
  const tracks = useLib((l) => l.tracks);
  return (
    <>
      <div className="queue-tools">
        <button
          onClick={randomize}
          className={usePlayer((p) => p.random) ? "active" : ""}
        >
          <Shuffle />
          Ngẫu nhiên
        </button>
        <button
          onClick={repeat}
          className={usePlayer((p) => p.loop) ? "active" : ""}
        >
          <Repeat2 />
          Lặp danh sách
        </button>
      </div>
      {queue.length === 0 && <p>Hàng đợi đang trống.</p>}
      {queue.map(
        (id) =>
          tracks[id] && (
            <button
              className={"result " + (id === current ? "active" : "")}
              key={id}
              onClick={() => {
                choose(id);
                close();
              }}
            >
              <Cover track={tracks[id]} />
              <TrackTitle track={tracks[id]} />
              {id === current ? <Equalizer /> : <Play size={15} />}
            </button>
          ),
      )}
    </>
  );
}
