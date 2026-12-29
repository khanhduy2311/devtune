import type { Track } from "../model.ts";

export const youtubeScope = "https://www.googleapis.com/auth/youtube.readonly";
export const validVideo = (v: string) => /^[-\w]{11}$/.test(v);
const validList = (v: string) => /^[-\w]{10,100}$/.test(v);
export function playlistId(text: string) {
  const input = text.trim();
  if (!input || /\s/.test(input)) return;
  try {
    const url = new URL(
      /^https?:\/\//i.test(input) ? input : "https://" + input,
    );
    const host = url.hostname.replace(/^(www\.|music\.|m\.)/, "");
    if (
      !["youtube.com", "youtube-nocookie.com", "youtu.be"].includes(host) ||
      url.username ||
      url.password
    )
      return;
    const id = url.searchParams.get("list") ?? "";
    if (validList(id) || id === "WL" || id === "LL") return id;
  } catch {
    /* Not a playlist URL. */
  }
}
export function secondsOf(value: string) {
  const parts =
    /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(
      value,
    );
  if (!parts) return 0;
  const [days, hours, minutes, seconds] = parts
    .slice(1)
    .map((n) => Number(n || 0));
  const result = Math.round(
    86400 * days + 3600 * hours + 60 * minutes + seconds,
  );
  return result > 0 && result <= 31536000 ? result : 0;
}

type Snippet = {
  title?: string;
  channelTitle?: string;
  liveBroadcastContent?: string;
  thumbnails?: { default?: { url?: string }; medium?: { url?: string } };
};
type Item = {
  id: string;
  snippet?: Snippet;
  status?: {
    privacyStatus?: string;
    embeddable?: boolean;
    uploadStatus?: string;
  };
  contentDetails?: { videoId?: string; itemCount?: number; duration?: string };
};
type Page = {
  items?: Item[];
  nextPageToken?: string;
  error?: { errors?: { reason?: string }[]; status?: string };
};
export type Album = {
  id: string;
  title: string;
  count?: number;
  image?: string;
  privacy?: string;
};
export type Catalog = { channel: string; picture?: string; albums: Album[] };
export type Batch = { tracks: Track[]; skipped: number };
export const liked: Album = {
  id: "LL",
  title: "Video đã thích",
  privacy: "private",
};
export const expired = "Phiên Google đã hết hạn. Hãy đăng nhập lại.";
export const unsupported =
  "YouTube không cho ứng dụng đọc danh sách Xem sau hoặc nhật ký xem.";
function fail(status: number, page: Page) {
  const reason = page.error?.errors?.[0]?.reason;
  if (status === 401 || reason === "authError") return expired;
  if (
    reason === "quotaExceeded" ||
    reason === "dailyLimitExceeded" ||
    status === 429
  )
    return "Đã hết hạn mức YouTube. Hãy thử lại sau.";
  if (reason === "accessNotConfigured" || reason === "serviceDisabled")
    return "Hãy bật YouTube Data API v3 trong dự án Google Cloud của DevTune.";
  if (reason === "youtubeSignupRequired")
    return "Tài khoản Google này chưa có kênh YouTube. Hãy tạo kênh rồi đăng nhập lại.";
  if (reason === "insufficientPermissions")
    return "Hãy đăng nhập lại và cho phép DevTune đọc thư viện YouTube.";
  if (status === 403 || status === 404)
    return "Không đọc được playlist này. Kiểm tra quyền truy cập hoặc đổi tài khoản YouTube.";
  return "Không lấy được dữ liệu YouTube. Hãy thử lại.";
}

function thumbnail(s?: Snippet) {
  const src = s?.thumbnails?.medium?.url || s?.thumbnails?.default?.url;
  if (
    src &&
    /^https:\/\/([\w-]+\.)*(ytimg\.com|ggpht\.com|googleusercontent\.com)\//.test(
      src,
    )
  )
    return src;
}
function album(a: Item): Album {
  return {
    id: a.id,
    title: a.snippet?.title?.trim() || "Playlist YouTube",
    count: a.contentDetails?.itemCount,
    image: thumbnail(a.snippet),
    privacy: a.status?.privacyStatus,
  };
}
function playable(row: Item): Track[] {
  const video = row.id,
    s = row.snippet;
  if (
    !validVideo(video) ||
    !s?.title ||
    row.status?.embeddable === false ||
    row.status?.privacyStatus === "private" ||
    s.liveBroadcastContent === "upcoming" ||
    (row.status?.uploadStatus &&
      row.status.uploadStatus !== "processed" &&
      s.liveBroadcastContent !== "live")
  )
    return [];
  const live = s.liveBroadcastContent === "live";
  const duration = live ? 0 : secondsOf(row.contentDetails?.duration || "");
  return [
    {
      id: "yt-" + video,
      video,
      title: s.title.slice(0, 512),
      author: s.channelTitle?.slice(0, 512) || "YouTube",
      cover: 7,
      plays: 1,
      duration,
      ...(live
        ? { timing: "live" as const }
        : !duration
          ? { timing: "unavailable" as const }
          : {}),
    },
  ];
}

type Resource = "channels" | "playlists" | "playlistItems" | "videos";
type Query = Record<string, string>;

export type DataCall = (
  resource: Resource,
  query: Query,
  signal: AbortSignal,
) => Promise<Response>;
export function youtubeData(call: DataCall, signal: AbortSignal) {
  async function get(resource: Resource, query: Query): Promise<Page> {
    signal.throwIfAborted();
    const response = await call(resource, query, signal);
    if (response.status === 401) throw new Error(expired);
    const page: Page = await response.json();
    if (!response.ok || page.error)
      throw new Error(fail(response.status, page));
    return page;
  }
  async function* pages(resource: Resource, query: Query) {
    let pageToken = "";
    const seen = new Set<string>();
    do {
      if (seen.has(pageToken))
        throw new Error("YouTube trả về trang trùng lặp. Hãy thử lại.");
      seen.add(pageToken);
      const page = await get(resource, {
        ...query,
        ...(pageToken ? { pageToken } : {}),
      });
      yield page.items || [];
      pageToken = page.nextPageToken || "";
    } while (pageToken);
  }
  async function details(batch: Track[]): Promise<Batch> {
    const result: Track[] = [];
    for (let i = 0; i < batch.length; i += 50) {
      const slice = batch.slice(i, i + 50);
      const data = await get("videos", {
        id: slice.map((t) => t.video).join(","),
      });
      const videos = new Map(data.items?.map((r) => [r.id, r]));
      for (const t of slice) {
        const row = videos.get(t.video!);
        if (row) result.push(...playable(row));
      }
    }
    return { tracks: result, skipped: batch.length - result.length };
  }
  async function catalog(): Promise<Catalog> {
    const info = await get("channels", { mine: "true" });
    const channel = info.items?.[0]?.snippet;
    const albums = [liked];
    for await (const rows of pages("playlists", { mine: "true" })) {
      albums.push(...rows.filter((r) => validList(r.id)).map(album));
    }
    return {
      channel: channel?.title || "Tài khoản Google",
      picture: thumbnail(channel),
      albums,
    };
  }
  async function byId(id: string) {
    if (id === "LL") return liked;
    if (!validList(id)) throw new Error(unsupported);
    const page = await get("playlists", { id });
    const found = page.items?.find((r) => r.id === id);
    if (!found)
      throw new Error(
        "Playlist không tồn tại hoặc tài khoản này không có quyền xem.",
      );
    return album(found);
  }
  async function loadContents(
    id: string,
    progress: (count: number) => void,
    likes = false,
  ): Promise<Batch> {
    if (id !== "LL" && !validList(id)) throw new Error(unsupported);
    const tracks: Track[] = [];
    const seen = new Set<string>();
    let total = 0;
    const feed = likes
      ? pages("videos", { myRating: "like" })
      : pages("playlistItems", { playlistId: id });
    for await (const rows of feed) {
      total += rows.length;
      const ids = rows
        .map((r) => (likes ? r.id : r.contentDetails?.videoId || ""))
        .filter((v) => {
          if (!validVideo(v) || seen.has(v)) return false;
          seen.add(v);
          return true;
        });
      if (ids.length) {
        const items = likes
          ? rows
          : (await get("videos", { id: ids.join(",") })).items || [];
        const videos = new Map(items.map((r) => [r.id, r]));
        for (const v of ids) {
          const row = videos.get(v);
          if (row) tracks.push(...playable(row));
        }
      }
      progress(total);
    }
    return { tracks, skipped: total - tracks.length };
  }
  async function contents(
    id: string,
    progress: (count: number) => void = () => {},
  ): Promise<Batch> {
    // The channel's LL playlist supports normal playlist pagination. Some
    // accounts expose only the rated-videos endpoint, limited by YouTube.
    try {
      const result = await loadContents(id, progress);
      if (id !== "LL" || result.tracks.length || result.skipped) return result;
    } catch (err) {
      if (
        id !== "LL" ||
        !(err instanceof Error) ||
        !err.message.startsWith("Không đọc được playlist")
      )
        throw err;
    }
    return loadContents(id, progress, true);
  }
  return { catalog, byId, contents, details };
}
