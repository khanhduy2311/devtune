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
  PictureInPicture2,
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
  loadCurrentVideo,
  closeVideo,
  choose,
} from "./playback";
import { Cover, Favorite, TrackTitle, styleVar, Equalizer } from "./ui";
import { Timeline, nextWaveStyle } from "./Waveform";
import { PetButton } from "./PixelPet";
export function Video({
  t,
  token,
  float,
  floating,
}: {
  t: Track;
  token: number;
  float?: () => void;
  floating?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const loading = usePlayer((p) => p.loading),
    playing = usePlayer((p) => p.playing);
  const error = usePlayer((p) => p.error);
  const waiting = usePlayer((p) => p.waiting);
  const needsGesture = usePlayer((p) => p.needsGesture);
  const retry = usePlayer((p) => p.videoRetry);
  useEffect(() => mountVideo(ref.current!), [retry]);
  useEffect(() => loadCurrentVideo(), [t.video, token]);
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
        {needsGesture ? (
          <button type="button" className="gesture" onClick={toggle}>
            <Play size={14} fill="currentColor" />
            Nhấn Phát
          </button>
        ) : loading ? (
          <LoaderCircle className="spin" size={14} />
        ) : playing ? (
          <Equalizer />
        ) : null}
        {!floating && (
          <button
            className="icon close-video"
            title="Đóng và dừng video"
            onClick={closeVideo}
          >
            <X />
          </button>
        )}
        {float && (
          <button
            className="pip-toggle"
            onClick={float}
            title="Mở trình phát nổi để xem khi chuyển tab"
            aria-label="Mở trình phát nổi"
          >
            <PictureInPicture2 size={14} />
            Nổi
          </button>
        )}
      </header>
      <div ref={ref} className="embed" />
      {waiting && (
        <div className="error">Đưa video vào tầm nhìn để tiếp tục phát.</div>
      )}
      {error && (
        <div className="error">
          {error} <button onClick={toggle}>Thử lại</button>
        </div>
      )}
    </section>
  );
}
export function Player({
  queue,
  room,
  pet,
}: {
  queue: () => void;
  room: boolean;
  pet: () => void;
}) {
  const { current, random, loop, loading, playing, round, error } =
    usePlayerWithoutTime();
  const t = useLib((l) => l.tracks[current]);
  const v = useLib((l) => l.volume);
  const focus = usePlayer((p) => p.focus);
  const plays = focus?.plan.plays[current] ?? t?.plays ?? 1;
  const [big, setBig] = useState(false);
  const expanded = big && !room && !!t && !t.video;
  useEffect(() => {
    if (!t || t.video || room) setBig(false);
  }, [t?.id, room]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target instanceof Element &&
          e.target.closest(".dt-workspace, .dt-badge-open"))
      )
        return;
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
                  if (room && !t.video) return;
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
              {plays > 1 && (
                <small className="round" title="Lượt phát hiện tại">
                  {round}/{plays}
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
              disabled={!!focus}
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
              disabled={!!focus}
              onClick={repeat}
            >
              <Repeat2 size={20} />
            </button>
          </div>
          {t && <Timeline track={t} />}
        </div>
        <div className="tools">
          <PetButton open={pet} />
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
  const focus = usePlayer((p) => p.focus);
  const random = usePlayer((p) => p.random),
    loop = usePlayer((p) => p.loop);
  return (
    <>
      {focus ? (
        <p>
          {focus.label} · {focus.options.minutes} phút · Thứ tự riêng cho phiên
          này
        </p>
      ) : (
        <div className="queue-tools">
          <button onClick={randomize} className={random ? "active" : ""}>
            <Shuffle />
            Ngẫu nhiên
          </button>
          <button onClick={repeat} className={loop ? "active" : ""}>
            <Repeat2 />
            Lặp danh sách
          </button>
        </div>
      )}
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
              {focus && focus.plan.plays[id] > 1 && <small>2×</small>}
              {id === current ? <Equalizer /> : <Play size={15} />}
            </button>
          ),
      )}
    </>
  );
}
