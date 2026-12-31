import { stopAmbience } from "./desk/ambience";
import { loadApi, readVideoInfo } from "./youtube";
import { afterEnd, getIds, nextAvailable, shuffle } from "./model";
import {
  edit,
  lib,
  patch,
  state,
  toast,
  updateTrack,
  useLib,
  usePlayer,
} from "./store";
import {
  videoQueue,
  sameVideos,
  acceptedVideos,
  type VideoQueue,
} from "./videoQueue";
import { attachMeter } from "./meter";
import { readFile } from "./files";
import { flushStats, interruptStats, sampleProgress } from "./listenStore";
import {
  replanFocus,
  planFocus,
  type FocusSession,
  type FocusOptions,
} from "./focus";

const audio = new Audio();
let yt: YT.Player | undefined;
let pendingPlay = false;
let timeout: number;
let lastVolume = 70;
let ytReady = false;
const unavailable = new Set<string>();
// Follow actual media progress, independently of the requested loop count.
// Buffering and pause/resume keep the same play; a fresh slot starts another.
const active = (p: ReturnType<typeof state>) =>
  p.playing && !p.loading && !p.waiting && !p.error;
usePlayer.subscribe((p, old) => {
  const changed =
    p.current !== old.current || p.token !== old.token || p.round !== old.round;
  if (changed) interruptStats();
  if (
    !changed &&
    active(p) === active(old) &&
    (!active(p) || p.time === old.time)
  )
    return;
  const t = lib().tracks[p.current];
  if (!t) return;
  const local = !t.video && audio.getAttribute("src");
  sampleProgress(
    {
      id: p.current,
      token: p.token,
      round: p.round,
      playing: active(p),
      now: performance.now(),
      pos: local ? audio.currentTime : p.time,
      duration: t.duration,
      rate: local ? audio.playbackRate : ytReady ? yt?.getPlaybackRate?.() : 1,
    },
    !!t.session,
  );
  if (!active(p)) flushStats();
});
function fail(message: string, skip = false) {
  const { token, current, focus, error } = state();
  // Some embeds report one failure more than once. The next notification
  // must not cancel the transition already scheduled by the first one.
  if (error && !pendingPlay) return;
  const wasPlaying = pendingPlay;
  clearTimeout(timeout);
  pendingPlay = false;
  patch({
    playing: false,
    loading: false,
    waiting: false,
    needsGesture: false,
    error: message,
  });
  if (!skip || !wasPlaying) return;
  unavailable.add(current);
  const next = () =>
    nextAvailable(
      state().queue,
      current,
      state().loop,
      unavailable,
      lib().tracks,
    );
  if (!focus && !next()) return;
  toast("Không phát được bài này. Đang chuyển bài…");
  timeout = window.setTimeout(() => {
    if (token !== state().token || !state().error) return;
    if (focus) {
      advance(1);
      return;
    }
    const id = next();
    if (id) choose(id);
  }, 1800);
}
function started() {
  unavailable.clear();
  clearTimeout(timeout);
  patch({ playing: true, loading: false, needsGesture: false, error: "" });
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
  if (!t?.video) return;
  const data = readVideoInfo(yt, t.video);
  if (!data) return;
  if (data.live && t.timing !== "live")
    updateTrack(id, { duration: 0, timing: "live" });
  else if (
    data.duration &&
    (t.timing || !t.duration || Math.abs(t.duration - data.duration) > 1)
  )
    updateTrack(id, { duration: data.duration, timing: undefined });
  if (
    !t.custom &&
    data.title &&
    (t.title !== data.title || (data.author && data.author !== t.author))
  )
    updateTrack(id, { title: data.title, author: data.author || t.author });
}
// Keep one official player for consecutive videos, including repeat rounds.
// Only changing the display window or switching to a local track remounts it.
let requestVideo: ((restart?: boolean) => void) | undefined;
export function loadCurrentVideo() {
  requestVideo?.();
}
export function mountVideo(container: HTMLElement) {
  // An iframe moved between documents is a new player. The previous
  // playing state is stale until this one reports a successful start.
  patch({
    playing: false,
    loading: pendingPlay,
    waiting: false,
    needsGesture: false,
  });
  const doc = container.ownerDocument;
  const host = doc.defaultView!;
  let active = true,
    ready = false,
    hasPlayed = false,
    waiting = false,
    repeatPending = false;
  let player: YT.Player | undefined;
  let bootTimer: number | undefined;
  let loadedToken = -1;
  let expected = "";
  let playlist: VideoQueue | undefined;
  let orderDirty = false;
  let orderTimer: number | undefined;
  function visible() {
    if (doc.hidden || !container.isConnected) return false;
    const box = container.getBoundingClientRect();
    const w = Math.min(box.right, host.innerWidth) - Math.max(0, box.left);
    const h = Math.min(box.bottom, host.innerHeight) - Math.max(0, box.top);
    return w > 0 && h > 0 && w * h > (box.width * box.height) / 2;
  }
  const valid = () =>
    active &&
    state().token === loadedToken &&
    lib().tracks[state().current]?.video === expected;
  const waitForStart = () => {
    clearTimeout(timeout);
    timeout = window.setTimeout(() => {
      if (valid() && pendingPlay)
        fail(
          "YouTube chưa phản hồi. Hãy kiểm tra kết nối hoặc mở trên YouTube.",
        );
    }, 18000);
  };
  function load(restart = false, replace = false) {
    if (!ready || !player || !active) return;
    const p = state();
    const video = lib().tracks[p.current]?.video;
    if (!video || !p.token) return;
    if (!restart && !replace && !waiting && p.token === loadedToken) return;
    if (p.token !== loadedToken) repeatPending = false;
    repeatPending = repeatPending || restart;
    if (pendingPlay && !visible()) {
      waiting = true;
      clearTimeout(timeout);
      patch({ playing: false, loading: true, waiting: true });
      return;
    }
    waiting = false;
    orderDirty = false;
    const replay = repeatPending;
    repeatPending = false;
    const initial = loadedToken < 0;
    loadedToken = p.token;
    expected = video;
    yt = player;
    ytReady = true;
    hasPlayed = false;
    patch({
      waiting: false,
      needsGesture: false,
      playing: false,
      loading: pendingPlay,
    });
    player.setVolume(lib().volume);
    if (pendingPlay) waitForStart();
    else clearTimeout(timeout);
    // A single user-initiated playlist lets YouTube handle all consecutive
    // videos. No page timer or new play command is needed between songs.
    playlist =
      typeof player.loadPlaylist === "function" &&
      typeof player.getPlaylistIndex === "function"
        ? videoQueue(p, lib().tracks)
        : undefined;
    if (playlist) {
      const ids = playlist.slots.map((s) => s.video);
      const position = replace && p.playing ? player.getCurrentTime() : p.time;
      if (pendingPlay) player.loadPlaylist(ids, playlist.index, position);
      else player.cuePlaylist(ids, playlist.index, position);
      player.setLoop(playlist.loop);
    } else if (replay && pendingPlay) {
      player.seekTo(0, true);
      player.playVideo();
    } else if (initial && player.getVideoData?.()?.video_id === video) {
      refreshVideo();
      if (p.time > 0) player.seekTo(p.time, true);
      if (pendingPlay) player.playVideo();
    } else if (pendingPlay)
      player.loadVideoById({ videoId: video, startSeconds: p.time });
    else player.cueVideoById({ videoId: video, startSeconds: p.time });
  }
  // Rebuild only on an actual change of order or repeat count. Metadata
  // refreshes, clock ticks and native track changes must never restart playback.
  function check() {
    if (!active || !ready || !player) return;
    if (waiting && visible()) return load();
    if (!orderDirty || !valid() || !playlist || state().error) return;
    const next = videoQueue(state(), lib().tracks);
    if (!next) return;
    if (sameVideos(playlist, next)) {
      orderDirty = false;
      if (playlist.loop !== next.loop) {
        player.setLoop(next.loop);
        playlist.loop = next.loop;
      }
    } else if (!pendingPlay || visible()) {
      load(false, true);
    }
  }
  function queueChanged() {
    if (!playlist || !valid()) return;
    orderDirty = true;
    clearTimeout(orderTimer);
    orderTimer = window.setTimeout(check, 120);
  }
  const unsubscribePlayer = usePlayer.subscribe((p, old) => {
    if (p.queue !== old.queue || p.loop !== old.loop || p.focus !== old.focus)
      queueChanged();
  });
  const unsubscribeLibrary = useLib.subscribe((l, old) => {
    if (
      l.tracks !== old.tracks &&
      state().queue.some(
        (id) =>
          l.tracks[id]?.plays !== old.tracks[id]?.plays ||
          l.tracks[id]?.video !== old.tracks[id]?.video,
      )
    )
      queueChanged();
  });

  // Consecutive slots can have the same video ID. Only the native index
  // distinguishes a repeat from a normal PLAYING event after buffering.
  function syncSlot(target: YT.Player, failed = false) {
    const video = target.getVideoData?.()?.video_id;
    if (!playlist) return failed || video === expected;
    const index = target.getPlaylistIndex();
    if (!failed) playlist = acceptedVideos(playlist, target.getPlaylist?.());
    if (index < 0) return failed && (!video || video === expected);
    const slot = playlist.slots[index];
    if (!slot || (video !== slot.video && (!failed || video))) return false;
    if (index === playlist.index) return true;
    if (!hasPlayed && !state().error && playlist.index >= 0) return false;
    if (lib().tracks[slot.id]?.video !== slot.video) return false;
    playlist.index = index;
    expected = slot.video;
    patch({ current: slot.id, round: slot.round, time: 0, error: "" });
    return true;
  }
  requestVideo = load;
  const observer = new host.IntersectionObserver(check, {
    threshold: [0, 0.5, 0.51, 1],
  });
  observer.observe(container);
  doc.addEventListener("visibilitychange", check);
  host.addEventListener("resize", check);
  loadApi(host)
    .then(() => {
      if (!active) return;
      const video = lib().tracks[state().current]?.video;
      if (!video) return;
      const el = doc.createElement("div");
      container.replaceChildren(el);
      bootTimer = window.setTimeout(() => {
        if (active && !ready && pendingPlay)
          fail(
            "Trình phát YouTube chưa sẵn sàng. Hãy kiểm tra kết nối rồi thử lại.",
          );
      }, 18000);
      player = new host.YT.Player(el, {
        width: "100%",
        height: "100%",
        videoId: video,
        playerVars: { origin: location.origin, playsinline: 1, rel: 0 },
        events: {
          onReady: () => {
            if (!active) return;
            clearTimeout(bootTimer);
            ready = true;
            load();
          },
          onStateChange: (e) => {
            if (!valid() || waiting) return;
            const { PLAYING, PAUSED, ENDED, BUFFERING, CUED } =
              host.YT.PlayerState;
            if (e.data === PLAYING) {
              if (!syncSlot(e.target)) return;
              hasPlayed = true;
              pendingPlay = true;
              refreshVideo();
              started();
              return;
            }
            if (e.data === BUFFERING && pendingPlay) {
              patch({ loading: true });
              return;
            }
            if (e.target.getVideoData?.()?.video_id !== expected) return;
            if (playlist && e.target.getPlaylistIndex() !== playlist.index)
              return;
            if (e.data === CUED) refreshVideo();
            if (e.data === PAUSED && hasPlayed) {
              pendingPlay = false;
              patch({ playing: false, loading: false });
            } else if (e.data === ENDED && hasPlayed) {
              // A one-video native loop starts the same slot again. There is
              // no playlist index change to delimit the next listen.
              if (playlist?.loop && playlist.slots.length === 1)
                interruptStats();
              // Only the final slot can hand off to a file or finish a session.
              if (
                playlist &&
                (playlist.loop || playlist.index < playlist.slots.length - 1)
              )
                return;
              hasPlayed = false;
              pendingPlay = false;
              ended();
            }
          },
          onAutoplayBlocked: () => {
            if (!valid() || !pendingPlay || hasPlayed) return;
            clearTimeout(timeout);
            pendingPlay = false;
            patch({ playing: false, loading: false, needsGesture: true });
          },
          onError: (e) => {
            if (!active || (ready && (!valid() || waiting))) return;
            if (ready && playlist && !syncSlot(e.target, true)) return;
            clearTimeout(bootTimer);
            fail(
              [101, 150].includes(e.data)
                ? "Chủ video đã tắt tính năng phát nhúng."
                : e.data === 100
                  ? "Video riêng tư hoặc không còn tồn tại."
                  : "YouTube không phát được video này (" + e.data + ").",
              [2, 5, 100, 101, 150].includes(e.data),
            );
          },
        },
      });
    })
    .catch(() => {
      if (active)
        fail("Không tải được YouTube. Hãy kiểm tra mạng rồi thử lại.");
    });
  return () => {
    active = false;
    clearTimeout(bootTimer);
    clearTimeout(orderTimer);
    unsubscribePlayer();
    unsubscribeLibrary();
    observer.disconnect();
    doc.removeEventListener("visibilitychange", check);
    host.removeEventListener("resize", check);
    if (requestVideo === load) requestVideo = undefined;
    clearTimeout(timeout);
    if (yt === player) {
      yt = undefined;
      ytReady = false;
    }
    try {
      player?.destroy();
    } catch {
      /* The picture-in-picture document may already have closed. */
    }
    container.replaceChildren();
  };
}
const isLocal = () => {
  const t = lib().tracks[state().current];
  return !!(t?.filename || t?.localFile);
};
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
    fail("Không đọc được tệp âm thanh.", true);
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
  if (audio.src.startsWith("blob:")) URL.revokeObjectURL(audio.src);
  audio.removeAttribute("src");
  audio.load();
  if (ytReady) yt?.pauseVideo();
  ytReady = false;
  patch({
    waiting: false,
    needsGesture: false,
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
  const p = state();
  if (p.error && track.video) patch({ videoRetry: (p.videoRetry ?? 0) + 1 });
  unload();
  pendingPlay = play;
  patch({ current: id, loading: play });
  if (track.filename) {
    audio.src = "/" + track.filename;
    if (play) playLocal();
  } else if (track.localFile) {
    const token = state().token;
    const valid = () => state().token === token && state().current === id;
    readFile(id)
      .then((file) => {
        if (!valid()) return;
        if (!file) throw new Error("File unavailable");
        audio.src = URL.createObjectURL(file);
        if (state().time) audio.currentTime = state().time;
        if (pendingPlay) playLocal();
      })
      .catch(() => {
        if (valid())
          fail("Không đọc được tệp trên máy. Hãy thêm lại tệp nhạc.", true);
      });
  }
}
export function start(
  source: string,
  id?: string,
  random = state().random,
  order = getIds(lib(), source),
) {
  if (!order.length) return;
  unavailable.clear();
  const queue = random ? shuffle(order, id) : order.slice();
  patch({ source, queue, random, focus: undefined, loop: lib().loopPlaylist });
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
    if (p.waiting) {
      pendingPlay = false;
      patch({ loading: false, waiting: false });
      requestVideo?.();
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
export function runFocus(
  source: string,
  label: string,
  pool: string[],
  options: FocusOptions,
) {
  const plan = planFocus(
    pool.map((id) => lib().tracks[id]),
    options.minutes * 60,
    options.twice,
    options.last,
  );
  if (plan.invalidEnd || !plan.ids.length) return false;
  unavailable.clear();
  const focus: FocusSession = { label, pool, plan, options, spent: 0 };
  patch({ source, queue: plan.ids, focus, random: false, loop: false });
  choose(plan.ids[0]);
  return true;
}
export function endFocus(finished = false) {
  const p = state();
  if (!p.focus) return;
  unload();
  const source = getIds(lib(), p.source).length ? p.source : lib().view;
  const queue = getIds(lib(), source);
  patch({
    focus: undefined,
    loop: lib().loopPlaylist,
    source,
    queue,
    current: queue.includes(p.current) ? p.current : queue[0] || "",
    token: 0,
  });
  toast(
    finished
      ? "Đã hết nhạc cho phiên Focus. Nghỉ tay một chút nhé!"
      : "Đã kết thúc phiên Focus",
  );
}
export function advance(step: number) {
  const { queue, current, focus, time, round } = state();
  if (focus) {
    if (step < 0) {
      const index = queue.indexOf(current);
      choose(index > 0 ? queue[index - 1] : current);
      return;
    }
    if (current === focus.options.last) {
      endFocus(true);
      return;
    }
    const next = replanFocus(
      { ...focus, pool: focus.pool.filter((id) => !unavailable.has(id)) },
      lib().tracks,
      current,
      round,
      time,
    );
    if (!next.plan.ids.length) {
      endFocus(true);
      return;
    }
    patch({ focus: next, queue: next.plan.ids });
    choose(next.plan.ids[0]);
    toast("Đã xếp lại " + next.plan.ids.length + " bài cho thời gian còn lại");
    return;
  }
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
      patch({ time });
      return;
    }
    yt?.seekTo(time, true);
  } else {
    if (!audio.getAttribute("src") && !p.token) choose(t.id, false);
    if (audio.getAttribute("src")) audio.currentTime = time;
  }
  patch({ time });
}
function ended() {
  const { current, round, loop, queue, focus } = state();
  const t = lib().tracks[current];
  if (!t) return;
  const inQueue = queue.includes(current);
  const action = inQueue
    ? afterEnd(
        round,
        focus?.plan.plays[current] ?? t.plays,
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
    interruptStats();
    patch({ round: action === "again" ? round + 1 : 1, time: 0 });
    if (t.video) {
      pendingPlay = true;
      requestVideo?.(true);
    } else {
      audio.currentTime = 0;
      playLocal();
    }
  } else if (focus) {
    const next = queue
      .slice(queue.indexOf(current) + 1)
      .find((id) => lib().tracks[id]);
    if (next) choose(next);
    else endFocus(true);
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
  if (state().focus) {
    toast("Hàng đợi đang theo phiên Focus.");
    return;
  }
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
  if (state().focus) {
    toast("Lượt phát đang theo phiên Focus.");
    return;
  }
  patch({ loop: !state().loop });
  edit({ loopPlaylist: state().loop });
  toast(state().loop ? "Đã bật lặp cả danh sách" : "Đã tắt lặp cả danh sách");
}
export function closeVideo() {
  if (state().focus) {
    endFocus();
    return;
  }
  unload();
  patch({ token: 0 });
}
let sleepTimer: number | undefined;
function checkSleep() {
  const until = state().sleepUntil;
  if (!until || Date.now() < until) return;
  clearTimeout(sleepTimer);
  patch({ sleepUntil: undefined });
  stopAmbience();
  pendingPlay = false;
  clearTimeout(timeout);
  if (state().waiting) requestVideo?.();
  if (ytReady) yt?.pauseVideo();
  audio.pause();
  patch({ playing: false, loading: false });
  toast("Đã tạm dừng theo hẹn giờ");
}
export function setSleep(seconds: number) {
  clearTimeout(sleepTimer);
  patch({ sleepUntil: seconds > 0 ? Date.now() + seconds * 1000 : undefined });
  if (seconds > 0) sleepTimer = window.setTimeout(checkSleep, seconds * 1000);
  else toast("Đã tắt hẹn giờ");
}
document.addEventListener("visibilitychange", checkSleep);
setInterval(() => {
  checkSleep();
  if (!state().playing) return;
  const time = isLocal()
    ? audio.currentTime
    : ytReady
      ? yt?.getCurrentTime()
      : 0;
  if (typeof time === "number" && Number.isFinite(time)) patch({ time });
}, 200);
