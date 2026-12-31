import { norm, type Track, type Library } from "./model.ts";
import { activityIndex, dayKey, shiftDay, type Journal } from "./listening.ts";

export const genres = [
  "Lo-fi",
  "Pop",
  "Ballad",
  "Rap",
  "Indie",
  "EDM",
  "Rock",
  "R&B",
  "Jazz",
  "Ambient",
  "Acoustic",
  "Cổ điển",
  "Nhạc phim",
  "Khác",
] as const;
export const moods = [
  "Tập trung",
  "Thư giãn",
  "Năng lượng",
  "Vui vẻ",
  "Trầm lắng",
  "Lãng mạn",
  "Đêm khuya",
  "Dễ ngủ",
] as const;
export const sources = {
  all: "Mọi nguồn",
  youtube: "YouTube",
  local: "Tệp trên máy",
  demo: "Nhạc mẫu",
};
export const recency = {
  all: "Mọi bài",
  recent: "Trong mục Gần đây",
  fresh: "Ngoài mục Gần đây",
  week: "Đã nghe 7 ngày qua",
  month: "Đã nghe 30 ngày qua",
  year: "Đã nghe 365 ngày qua",
  quiet: "Chưa nghe 7 ngày qua",
  often: "Đã nghe ít nhất 3 lượt",
};
export const orders = {
  new: "Thứ tự thư viện",
  name: "Tên bài A–Z",
  short: "Ngắn trước",
  long: "Dài trước",
  most: "Nghe nhiều nhất",
  least: "Ít nghe nhất",
  latest: "Nghe gần nhất",
};
export type Rule = {
  query: string;
  liked: boolean;
  genre: (typeof genres)[number] | "";
  mood: (typeof moods)[number] | "";
  source: keyof typeof sources;
  history: keyof typeof recency;
  sort: keyof typeof orders;
  min: number;
  max: number;
  limit: number;
};
export const defaultRule: Rule = {
  query: "",
  liked: false,
  genre: "",
  mood: "",
  source: "all",
  history: "all",
  sort: "new",
  min: 0,
  max: 0,
  limit: 0,
};
export function readRule(v: unknown): Rule | undefined {
  if (!v || typeof v !== "object" || Array.isArray(v)) return;
  const r = v as Rule;
  const valid = (n: number, max: number) =>
    Number.isInteger(n) && n >= 0 && n <= max;
  if (
    typeof r.query !== "string" ||
    r.query.length > 100 ||
    typeof r.liked !== "boolean" ||
    (r.genre !== "" && !genres.includes(r.genre)) ||
    (r.mood !== "" && !moods.includes(r.mood)) ||
    typeof r.source !== "string" ||
    !Object.hasOwn(sources, r.source) ||
    typeof r.history !== "string" ||
    !Object.hasOwn(recency, r.history) ||
    typeof r.sort !== "string" ||
    !Object.hasOwn(orders, r.sort) ||
    !valid(r.min, 86400) ||
    !valid(r.max, 86400) ||
    (r.max > 0 && r.max < r.min) ||
    !valid(r.limit, 500)
  )
    return;
  return {
    query: r.query.trim(),
    liked: r.liked,
    genre: r.genre,
    mood: r.mood,
    source: r.source,
    history: r.history,
    sort: r.sort,
    min: r.min,
    max: r.max,
    limit: r.limit,
  };
}
const genreHints: [RegExp, Rule["genre"]][] = [
  [/\bambient\b/, "Ambient"],
  [/\blo[\s-]?fi\b|chillhop/, "Lo-fi"],
  [/\bpop\b|vpop|kpop/, "Pop"],
  [/ballad/, "Ballad"],
  [/\brap\b|hip[\s-]?hop/, "Rap"],
  [/indie/, "Indie"],
  [/\bedm\b|remix|house mix|dubstep/, "EDM"],
  [/\brock\b|metal/, "Rock"],
  [/r&b|rnb/, "R&B"],
  [/jazz/, "Jazz"],
  [/acoustic/, "Acoustic"],
  [/classical|co dien|symphony/, "Cổ điển"],
  [/soundtrack|\bost\b|nhac phim/, "Nhạc phim"],
];
const moodHints: [RegExp, Rule["mood"]][] = [
  [/focus|tap trung|study|coding|deep work/, "Tập trung"],
  [/sleep|ngu ngon|de ngu|lullaby/, "Dễ ngủ"],
  [/late night|midnight|dem khuya/, "Đêm khuya"],
  [/morning|happy|vui ve|upbeat/, "Vui vẻ"],
  [/workout|nang luong|energy|dance|edm|remix/, "Năng lượng"],
  [/sad|buon|tram lang|slowed|melancholy/, "Trầm lắng"],
  [/romantic|lang man|love song/, "Lãng mạn"],
  [/chill|ambient|rain|thu gian|relax|lo[\s-]?fi/, "Thư giãn"],
];
// These are text hints only. User labels always take priority.
export function hints(t: Track) {
  const text = norm(t.title + " " + t.author);
  return {
    genre: genreHints.find(([pattern]) => pattern.test(text))?.[1] ?? "",
    mood: moodHints.find(([pattern]) => pattern.test(text))?.[1] ?? "",
  };
}
export function labels(t: Track) {
  const guess = hints(t);
  return { genre: t.genre || guess.genre, mood: t.mood || guess.mood };
}
export function describeRule(r: Rule) {
  const s = [
    r.liked ? "Yêu thích" : "",
    r.genre,
    r.mood,
    r.query ? "“" + r.query + "”" : "",
    r.source !== "all" ? sources[r.source] : "",
    r.history !== "all" ? recency[r.history] : "",
    r.min ? "≥ " + timeField(r.min) : "",
    r.max ? "≤ " + timeField(r.max) : "",
    r.sort !== "new" ? orders[r.sort] : "",
    r.limit ? "Tối đa " + r.limit + " bài" : "",
  ].filter(Boolean);
  return s.join(" · ") || "Toàn bộ thư viện";
}
export function timeField(s: number) {
  return !s ? "" : Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
export function parseTime(raw: string) {
  const v = raw.trim().replace(",", ".");
  if (!v) return 0;
  const hit = /^(\d{1,4}):([0-5]\d)$/.exec(v);
  if (hit) return Number(hit[1]) * 60 + Number(hit[2]);
  return /^\d{1,4}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 60) : NaN;
}
function period(r: Rule) {
  switch (r.history) {
    case "week":
      return 7;
    case "month":
      return 30;
    case "year":
      return 365;
  }
}
export function usesStats(r: Rule) {
  return (
    !!period(r) ||
    ["quiet", "often"].includes(r.history) ||
    ["most", "least", "latest"].includes(r.sort)
  );
}
export function topMix(days: number, liked: boolean) {
  const smart: Rule = {
    ...defaultRule,
    liked,
    history: days === 7 ? "week" : days === 30 ? "month" : "year",
    sort: "most",
    limit: 25,
  };
  return {
    name: (liked ? "Yêu thích" : "Top 25") + " · " + days + " ngày",
    cover: liked ? 7 : 3,
    smart,
  };
}
export function matcher(l: Library, journal: Journal, today = dayKey()) {
  const recent = new Map(l.history.map((id, i) => [id, i]));
  const liked = new Set(l.likes);
  const pool = Object.values(l.tracks)
    .reverse()
    .filter((t) => !t.session);
  const indices = new Map<number, ReturnType<typeof activityIndex>>();
  const week = shiftDay(today, -6);
  return (r: Rule) => {
    const span = period(r);
    const scope = span ?? 365;
    let stats = indices.get(scope);
    if (usesStats(r) && !stats) {
      stats = activityIndex(journal, shiftDay(today, 1 - scope), today);
      indices.set(scope, stats);
    }
    const words = norm(r.query.trim()).split(/\s+/).filter(Boolean);
    const entries = pool.filter((t) => {
      if (r.liked && !liked.has(t.id)) return false;
      if (
        (r.min || r.max) &&
        (!t.duration ||
          t.timing === "live" ||
          t.duration < r.min ||
          (r.max && t.duration > r.max))
      )
        return false;
      if (
        (r.source === "youtube" && !t.video) ||
        (r.source === "local" && !t.localFile) ||
        (r.source === "demo" && !t.filename)
      )
        return false;
      if (
        (r.history === "recent" && !recent.has(t.id)) ||
        (r.history === "fresh" && recent.has(t.id))
      )
        return false;
      const score = stats?.get(t.id);
      const thisWeek = !!score && score.last >= week;
      if (
        (span && !score?.ms) ||
        (r.history === "quiet" && thisWeek) ||
        (r.history === "often" && (score?.listens ?? 0) < 3)
      )
        return false;
      if (words.length) {
        const hay = norm(t.title + " " + t.author);
        if (!words.every((q) => hay.includes(q))) return false;
      }
      if (r.genre || r.mood) {
        const tag = labels(t);
        if (
          (r.genre && tag.genre !== r.genre) ||
          (r.mood && tag.mood !== r.mood)
        )
          return false;
      }
      return true;
    });
    if (r.sort !== "new")
      entries.sort((a, b) => {
        if (r.sort === "name") return a.title.localeCompare(b.title, "vi");
        if (r.sort === "short" || r.sort === "long") {
          const unknownA = !a.duration || a.timing === "live",
            unknownB = !b.duration || b.timing === "live";
          if (unknownA || unknownB) return Number(unknownA) - Number(unknownB);
          return (a.duration - b.duration) * (r.sort === "short" ? 1 : -1);
        }
        const x = stats?.get(a.id),
          y = stats?.get(b.id);
        if (r.sort === "latest")
          return (
            (y?.last ?? "").localeCompare(x?.last ?? "") ||
            (recent.get(a.id) ?? recent.size) -
              (recent.get(b.id) ?? recent.size)
          );
        const rank =
          (y?.ms ?? 0) - (x?.ms ?? 0) || (y?.listens ?? 0) - (x?.listens ?? 0);
        return (
          rank * (r.sort === "least" ? -1 : 1) ||
          (span ? a.title.localeCompare(b.title, "vi") : 0)
        );
      });
    return entries.slice(0, r.limit || entries.length).map((t) => t.id);
  };
}
// Keep a live view for the UI and terminal. Only the rules cross devices.
export function refreshLists(
  l: Library,
  data: Journal,
  today = dayKey(),
  activityOnly = false,
): Library {
  if (!l.lists.some((p) => p.smart)) return l;
  const match = matcher(l, data, today);
  let changed = false;
  const lists = l.lists.map((p) => {
    if (!p.smart || (activityOnly && !usesStats(p.smart))) return p;
    const ids = match(p.smart);
    if (ids.length === p.ids.length && ids.every((id, i) => p.ids[i] === id))
      return p;
    changed = true;
    return { ...p, ids };
  });
  return changed ? { ...l, lists } : l;
}
