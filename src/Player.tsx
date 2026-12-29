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
} from "lucide-react";
import { useLib, usePlayer, lib, state } from "./store";
import { link, type Track } from "./model";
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
import { Timeline, nextWaveStyle } from "./Waveform";
export function Video({ t, token }: { t: Track; token: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const loading = usePlayer((p) => p.loading),
    playing = usePlayer((p) => p.playing);
  const error = usePlayer((p) => p.error);
  useEffect(() => mountVideo(ref.current!, t.video!, token), [t.video, token]);
  return (
    <section className="video" aria-label="Trình phát YouTube">
      <header>
        <span className="window-dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <a
          href={link(t.video!)}
          target="_blank"
          rel="noreferrer"
          title="Mở trên YouTube"
        >
          youtube.com <ExternalLink size={14} />
        </a>
        {loading ? (
          <LoaderCircle className="spin" size={14} />
        ) : playing ? (
          <Equalizer />
        ) : null}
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
    </section>
  );
}
export function Player({ queue }: { queue: () => void }) {
  const { current, random, loop, loading, playing, round, error } =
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
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const dialog = document.querySelector("dialog[open]");
      if (
        !e.repeat &&
        e.key.toLowerCase() === "w" &&
        (!dialog || dialog.querySelector(".wave-options")) &&
        !(e.target instanceof HTMLInputElement && e.target.type === "text") &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        nextWaveStyle();
        return;
      }
      if (
        dialog ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      )
        return;
      if (e.key === "Escape") setBig(false);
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
                title={
                  t.video ? "Đến trình phát YouTube" : "Mở rộng trình phát"
                }
                onClick={() => {
                  if (!t.video) setBig(!big);
                  else if (state().token)
                    document
                      .querySelector(".video")
                      ?.scrollIntoView({ block: "nearest" });
                  else toggle();
                }}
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
    random = usePlayer((s) => s.random),
    loop = usePlayer((s) => s.loop),
    playing = usePlayer((s) => s.playing),
    loading = usePlayer((s) => s.loading),
    round = usePlayer((s) => s.round),
    error = usePlayer((s) => s.error);
  return { current, random, loop, playing, loading, round, error };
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
