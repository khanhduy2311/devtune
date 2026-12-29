import { loadApi } from "../youtube";
import { unsupported, validVideo } from "./youtubeData";

// Cue only. The IFrame API supplies ordered IDs without requesting playback,
// a Google account or access to a private YouTube library.
export async function publicPlaylist(id: string, signal: AbortSignal) {
  if (id === "WL" || id === "LL")
    throw new Error(
      id === "WL" ? unsupported : "Hãy liên kết YouTube để mở Video đã thích.",
    );
  await loadApi();
  signal.throwIfAborted();
  return new Promise<string[]>((resolve, reject) => {
    const host = document.createElement("div");
    const mount = document.createElement("div");
    host.hidden = true;
    host.inert = true;
    host.append(mount);
    document.body.append(host);
    let player: YT.Player | undefined;
    const timeout = window.setTimeout(() => finish(), 16000);
    const cancel = () => finish();
    let finished = false;
    function finish(ids?: string[]) {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      signal.removeEventListener("abort", cancel);
      try {
        player?.destroy();
      } catch {
        /* The frame may have been detached. */
      }
      host.remove();
      if (signal.aborted) reject(signal.reason);
      else if (ids?.length) resolve(ids);
      else
        reject(
          new Error(
            "Không đọc được playlist. Hãy kiểm tra quyền chia sẻ hoặc dùng tệp CSV.",
          ),
        );
    }
    signal.addEventListener("abort", cancel, { once: true });
    try {
      player = new YT.Player(mount, {
        height: 270,
        width: 480,
        playerVars: { autoplay: 0, origin: location.origin, playsinline: 1 },
        events: {
          onReady: (e) =>
            e.target.cuePlaylist({ listType: "playlist", list: id, index: 0 }),
          onStateChange: (e) => {
            if (e.data === YT.PlayerState.CUED)
              finish(e.target.getPlaylist()?.filter(validVideo));
          },
          onError: () => finish(),
        },
      });
    } catch {
      finish();
    }
  });
}
