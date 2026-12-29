const apis = new WeakMap<Window, Promise<void>>();
export function loadApi(host: Window & typeof globalThis = window) {
  if (host.YT?.Player) return Promise.resolve();
  const known = apis.get(host);
  if (known) return known;
  const api = new Promise<void>((resolve, reject) => {
    const script = host.document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    const timer = window.setTimeout(
      () => reject(new Error("YouTube timeout")),
      12000,
    );
    Object.assign(host, {
      onYouTubeIframeAPIReady: () => {
        clearTimeout(timer);
        resolve();
      },
    });
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("YouTube unavailable"));
    };
    host.document.head.append(script);
  }).catch((e) => {
    apis.delete(host);
    throw e;
  });
  apis.set(host, api);
  return api;
}

export function readVideoInfo(player: YT.Player, video: string) {
  const data = player.getVideoData?.() as
    (YT.VideoData & { isLive?: boolean }) | undefined;
  if (!data || data.video_id !== video) return;
  const seconds = player.getDuration();
  const live = data.isLive === true || seconds === Infinity;
  return {
    title: data.title,
    author: data.author,
    duration:
      live || !Number.isFinite(seconds) ? 0 : Math.max(0, Math.round(seconds)),
    live,
  };
}

type Info = ReturnType<typeof readVideoInfo>;
type Lookup = { video: string; done: (data: Info) => void };
const backlog: Lookup[] = [];
let running = false;

export function lookupVideo(video: string) {
  return new Promise<Info>((done) => {
    backlog.push({ video, done });
    if (!running) void drain();
  });
}

// This short-lived, non-interactive cue reads metadata only. It never starts
// playback, touches the user's video or adds anything to their listening history.
async function drain() {
  running = true;
  const container = document.createElement("div");
  container.hidden = true;
  container.inert = true;
  let reader: YT.Player | undefined;
  let check = () => {};
  let failed = () => {};
  try {
    await loadApi();
    document.body.append(container);
    while (backlog.length) {
      const { video, done } = backlog[0];
      const info = await new Promise<Info>((finish, reject) => {
        let last: Info;
        const end = () => {
          clearTimeout(timeout);
          clearInterval(poll);
          check = failed = () => {};
          finish(last);
        };
        check = () => {
          if (!reader?.getVideoData) return;
          const data = readVideoInfo(reader, video);
          if (!data) return;
          last = data;
          if (data.live || data.duration) end();
        };
        failed = end;
        const timeout = window.setTimeout(end, reader ? 3500 : 8500);
        const poll = window.setInterval(check, 150);
        try {
          if (reader?.cueVideoById) reader.cueVideoById(video);
          else {
            const element = document.createElement("div");
            container.replaceChildren(element);
            reader = new YT.Player(element, {
              height: 270,
              width: 480,
              videoId: video,
              playerVars: {
                autoplay: 0,
                origin: location.origin,
                playsinline: 1,
                disablekb: 1,
              },
              events: {
                onReady: () => check(),
                onStateChange: (e) => {
                  if (e.data === YT.PlayerState.CUED) check();
                },
                onError: () => failed(),
              },
            });
          }
        } catch (error) {
          clearInterval(poll);
          clearTimeout(timeout);
          reject(error);
        }
      });
      backlog.shift();
      done(info);
      if (!info?.duration && !info?.live) {
        reader?.destroy();
        reader = undefined;
      }
    }
  } catch {
    for (const item of backlog.splice(0)) item.done(undefined);
  } finally {
    running = false;
    reader?.destroy();
    container.remove();
  }
}
