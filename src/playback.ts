import { afterEnd, getIds, shuffle } from "./model";
import { edit, lib, patch, state, toast, updateTrack } from "./store";
import { attachMeter } from "./meter";

const audio = new Audio();
let yt: YT.Player | undefined;
let api: Promise<void> | undefined;
let pendingPlay = false;
let timeout: number;
let lastVolume = 70;
let ytReady = false;
function loadApi() {
  if (window.YT?.Player) return Promise.resolve();
  if (!api)
    api = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      const timer = window.setTimeout(() => reject(new Error()), 12000);
      Object.assign(window, {
        onYouTubeIframeAPIReady: () => {
          clearTimeout(timer);
          resolve();
        },
      });
      script.onerror = () => {
        clearTimeout(timer);
        reject(new Error());
      };
      document.head.append(script);
    }).catch((e) => {
      api = undefined;
      throw e;
    });
  return api;
}
function fail(message: string) {
  clearTimeout(timeout);
  pendingPlay = false;
  patch({ playing: false, loading: false, error: message });
}
function started() {
  clearTimeout(timeout);
  patch({ playing: true, loading: false, error: "" });
  const id = state().current;
  if (lib().history[0] !== id)
    edit({
      history: [id, ...lib().history.filter((k) => k !== id)].slice(0, 100),
    });
}
function refreshVideo() {
  if (!ytReady || !yt) return;
  const id = state().current,
    t = lib().tracks[id];
  const duration = Math.floor(yt.getDuration() || 0);
  const data = yt.getVideoData?.();
  if (!t?.video || (data?.video_id && data.video_id !== t.video)) return;
  if (duration && t.duration !== duration) updateTrack(id, { duration });
  if (
    !t.custom &&
    data?.title &&
    (t.title !== data.title || (data.author && data.author !== t.author))
  )
    updateTrack(id, { title: data.title, author: data.author || t.author });
}
export function mountVideo(
  container: HTMLElement,
  video: string,
  token: number,
) {
  let active = true,
    player: YT.Player | undefined;
  const valid = () => active && token === state().token;
  loadApi()
    .then(() => {
      if (!valid()) return;
      const el = document.createElement("div");
      container.replaceChildren(el);
      timeout = window.setTimeout(() => {
        if (valid())
          fail(
            "YouTube chưa phản hồi. Hãy kiểm tra kết nối hoặc mở video trên YouTube.",
          );
      }, 16000);
      player = new YT.Player(el, {
        width: "100%",
        height: "100%",
        videoId: video,
        playerVars: { origin: location.origin, playsinline: 1, rel: 0 },
        events: {
          onReady: (e) => {
            if (!valid()) return;
            yt = e.target;
            ytReady = true;
            yt.setVolume(lib().volume);
            refreshVideo();
            if (pendingPlay) yt.playVideo();
            else {
              clearTimeout(timeout);
              patch({ loading: false });
            }
          },
          onStateChange: (e) => {
            if (!valid()) return;
            refreshVideo();
            if (e.data === YT.PlayerState.PLAYING) {
              pendingPlay = true;
              started();
            }
            if (e.data === YT.PlayerState.PAUSED) {
              pendingPlay = false;
              patch({ playing: false, loading: false });
            }
            if (e.data === YT.PlayerState.ENDED) {
              pendingPlay = false;
              ended();
            }
            if (e.data === YT.PlayerState.BUFFERING) patch({ loading: true });
          },
          onAutoplayBlocked: () => {
            if (valid()) {
              clearTimeout(timeout);
              pendingPlay = false;
              patch({ playing: false, loading: false });
              toast("Nhấn Phát trên video để bắt đầu.");
            }
          },
          onError: (e) => {
            if (valid())
              fail(
                [101, 150].includes(e.data)
                  ? "Chủ video đã tắt tính năng phát nhúng."
                  : e.data === 100
                    ? "Video riêng tư hoặc không còn tồn tại."
                    : "YouTube không phát được video này (" + e.data + ").",
              );
          },
        },
      });
    })
    .catch(() => {
      if (valid())
        fail("Không tải được YouTube. Hãy kiểm tra mạng rồi thử lại.");
    });
  return () => {
    active = false;
    clearTimeout(timeout);
    player?.destroy();
    container.replaceChildren();
    if (yt === player) {
      yt = undefined;
      ytReady = false;
    }
  };
}
const isLocal = () => !!lib().tracks[state().current]?.filename;
audio.onplaying = () => {
  if (isLocal()) started();
};
audio.onpause = () => {
  if (isLocal() && audio.paused) patch({ playing: false });
};
audio.onended = () => {
  if (isLocal() && audio.ended) ended();
};
audio.onerror = () => {
  if (isLocal() && audio.getAttribute("src"))
    fail("Không đọc được tệp âm thanh.");
};
function playLocal() {
  const token = state().token;
  attachMeter(audio);
  audio.volume = lib().volume / 100;
  audio.play().catch((e) => {
    if (token === state().token && e.name !== "AbortError")
      fail("Không thể phát nhạc. Nhấn phát để thử lại.");
  });
}
export function unload() {
  pendingPlay = false;
  clearTimeout(timeout);
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  ytReady = false;
  patch({
    playing: false,
    loading: false,
    time: 0,
    error: "",
    round: 1,
    token: state().token + 1,
  });
}
export function choose(id: string, play = true) {
  const track = lib().tracks[id];
  if (!track) return;
  unload();
  pendingPlay = play;
  patch({ current: id, loading: play });
  if (track.filename) {
    audio.src = "/" + track.filename;
    if (play) playLocal();
  }
}
export function start(
  source: string,
  id?: string,
  random = state().random,
  order = getIds(lib(), source),
) {
  if (!order.length) return;
  const queue = random ? shuffle(order, id) : order.slice();
  patch({ source, queue, random });
  choose(id || queue[0]);
}
export function toggle() {
  const p = state(),
    t = lib().tracks[p.current];
  if (!t) {
    start(lib().view);
    return;
  }
  if (p.error) {
    choose(t.id);
    return;
  }
  if (t.video) {
    if (!p.token) {
      choose(t.id);
      return;
    }
    if (!ytReady) {
      pendingPlay = !pendingPlay;
      patch({ loading: pendingPlay });
      return;
    }
    if (p.playing || p.loading) {
      pendingPlay = false;
      yt?.pauseVideo();
      patch({ loading: false, playing: false });
    } else {
      pendingPlay = true;
      yt?.playVideo();
    }
  } else if (!audio.getAttribute("src")) choose(t.id);
  else if (audio.paused) playLocal();
  else audio.pause();
}
export function advance(step: number) {
  const { queue, current } = state();
  if (!queue.length) return;
  const i = queue.indexOf(current);
  choose(
    queue[((i < 0 && step < 0 ? 0 : i) + step + queue.length) % queue.length],
  );
}
export function seek(seconds: number) {
  const p = state(),
    t = lib().tracks[p.current];
  if (!t?.duration) return;
  const time = Math.max(0, Math.min(seconds, t.duration));
  if (t.video) {
    if (!ytReady) {
      if (!p.token) choose(t.id);
      return;
    }
    yt?.seekTo(time, true);
  } else {
    if (!audio.getAttribute("src")) {
      audio.src = "/" + t.filename;
      audio.volume = lib().volume / 100;
    }
    audio.currentTime = time;
  }
  patch({ time });
}
function ended() {
  const { current, round, loop, queue } = state();
  const t = lib().tracks[current];
  if (!t) return;
  const inQueue = queue.includes(current);
  const action = inQueue
    ? afterEnd(
        round,
        t.plays,
        queue.indexOf(current) === queue.length - 1,
        loop,
      )
    : queue.length
      ? "next"
      : "stop";
  if (
    action === "again" ||
    (action === "next" && queue.length === 1 && inQueue)
  ) {
    patch({ round: action === "again" ? round + 1 : 1, time: 0 });
    if (t.video) {
      pendingPlay = true;
      yt?.seekTo(0, true);
      yt?.playVideo();
    } else {
      audio.currentTime = 0;
      playLocal();
    }
  } else if (action === "next") advance(1);
  else {
    patch({ playing: false, loading: false, round: 1, time: 0 });
    if (!t.video) audio.currentTime = 0;
  }
}
export function volume(value: number) {
  const v = Math.min(100, Math.max(0, Math.round(value)));
  if (v) lastVolume = v;
  edit({ volume: v });
  audio.volume = v / 100;
  if (ytReady) {
    yt?.setVolume(v);
    if (v) yt?.unMute();
  }
}
export function mute() {
  volume(lib().volume ? 0 : lastVolume);
}
export function randomize() {
  const { random, queue, current, source } = state();
  let original = getIds(lib(), source);
  if (!original.includes(current) && current) original = [current, ...original];
  patch({
    random: !random,
    queue: random ? original : shuffle(queue, current || undefined),
  });
  toast(random ? "Đã tắt phát ngẫu nhiên" : "Đã bật phát ngẫu nhiên");
}
export function repeat() {
  patch({ loop: !state().loop });
  toast(state().loop ? "Đã bật lặp cả danh sách" : "Đã tắt lặp cả danh sách");
}
export function closeVideo() {
  unload();
  patch({ token: 0 });
}
setInterval(() => {
  if (!state().playing) return;
  const time = isLocal()
    ? audio.currentTime
    : ytReady
      ? yt?.getCurrentTime()
      : 0;
  if (typeof time === "number" && Number.isFinite(time)) patch({ time });
}, 200);
