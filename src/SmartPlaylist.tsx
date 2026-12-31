import { useMemo, useState, type ReactNode } from "react";
import {
  BrainCircuit,
  Check,
  Coffee,
  Heart,
  ListFilter,
  ListPlus,
  MoonStar,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tags,
  Timer,
  Waves,
} from "lucide-react";
import { useStats } from "./listenStore";
import { useLib, edit, updateTrack, lib, toast } from "./store";
import { type List, type Track, playlistTime, clock } from "./model";
import {
  defaultRule,
  genres,
  moods,
  sources,
  recency,
  orders,
  hints,
  matcher,
  parseTime,
  timeField,
  readRule,
  describeRule,
  usesStats,
  type Rule,
} from "./smart";
import { Modal, Cover, TrackTitle, trackTime } from "./ui";
import "./smart.css";

type SmartProps = {
  close: () => void;
  navigate: (id: string) => void;
  list?: List;
  suggestion?: Pick<List, "smart" | "name" | "cover">;
};
const uid = () => crypto.randomUUID?.() ?? "smart-" + Date.now();
const presets = [
  {
    name: "Tập trung",
    icon: BrainCircuit,
    filter: { mood: "Tập trung" },
    cover: 0,
  },
  { name: "Chill", icon: Coffee, filter: { mood: "Thư giãn" }, cover: 6 },
  {
    name: "Dưới 4 phút",
    icon: Timer,
    filter: { max: 239, sort: "short" },
    cover: 1,
  },
  {
    name: "Lâu chưa nghe",
    icon: MoonStar,
    filter: { history: "quiet", sort: "least", limit: 25 },
    cover: 3,
  },
  {
    name: "Đã thích",
    icon: Heart,
    filter: { liked: true, sort: "most" },
    cover: 7,
  },
] as const satisfies readonly {
  name: string;
  icon: typeof Heart;
  filter: Partial<Rule>;
  cover: number;
}[];

const categories = (values: readonly string[], empty: string) => [
  <option key="" value="">
    {empty}
  </option>,
  ...values.map((v) => (
    <option key={v} value={v}>
      {v}
    </option>
  )),
];
const options = (values: Record<string, string>) =>
  Object.entries(values).map(([id, label]) => (
    <option key={id} value={id}>
      {label}
    </option>
  ));
function Field({ children, label }: { children: ReactNode; label: string }) {
  return (
    <label className="sm-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function TrackLabels({
  track,
  close,
}: {
  track: Track;
  close: () => void;
}) {
  const [genre, setGenre] = useState<Rule["genre"]>(track.genre || "");
  const [mood, setMood] = useState<Rule["mood"]>(track.mood || "");
  const suggested = hints(track);
  return (
    <Modal title="Nhãn bài hát" className="sm-label-dialog" close={close}>
      <div className="sm-sample">
        <Cover track={track} />
        <TrackTitle track={track} />
      </div>
      <p>
        Smart Playlist dùng nhãn bạn chọn trước. Chế độ tự động dựa vào tên bài
        và tác giả.
      </p>
      <div className="sm-pair">
        <Field label="Thể loại">
          <select
            value={genre}
            onChange={(e) => setGenre(e.target.value as Rule["genre"])}
          >
            {categories(genres, "Tự động · " + (suggested.genre || "Chưa rõ"))}
          </select>
        </Field>
        <Field label="Tâm trạng">
          <select
            value={mood}
            onChange={(e) => setMood(e.target.value as Rule["mood"])}
          >
            {categories(moods, "Tự động · " + (suggested.mood || "Chưa rõ"))}
          </select>
        </Field>
      </div>
      <button
        type="button"
        className="primary"
        onClick={() => {
          updateTrack(track.id, {
            genre: genre || undefined,
            mood: mood || undefined,
          });
          close();
          toast("Đã lưu nhãn bài hát");
        }}
      >
        <Check size={16} />
        Lưu nhãn
      </button>
    </Modal>
  );
}

export function SmartBanner({ rule, open }: { rule: Rule; open: () => void }) {
  return (
    <div className="sm-banner">
      <div className="sm-icon">
        <ListFilter size={18} />
      </div>
      <div>
        <strong>Smart Playlist</strong>
        <small>{describeRule(rule)}</small>
      </div>
      <button
        type="button"
        onClick={open}
        title="Sửa bộ lọc"
        aria-label="Sửa bộ lọc"
      >
        <SlidersHorizontal size={15} />
        <span>Sửa bộ lọc</span>
      </button>
    </div>
  );
}
export function makeStatic(
  list: List,
  ids: string[],
  navigate: SmartProps["navigate"],
) {
  const id = uid();
  edit({
    lists: [
      ...lib().lists,
      {
        id,
        name: list.name.slice(0, 85) + " (bản thường)",
        cover: list.cover,
        ids: ids.slice(),
      },
    ],
  });
  navigate(id);
  toast("Đã tạo bản thường để bạn sắp xếp thủ công");
}

export function SmartPlaylist({
  close,
  navigate,
  list,
  suggestion,
}: SmartProps) {
  const library = useLib();
  const { data, today } = useStats();
  const seed = list ?? suggestion;
  const initial = seed?.smart ?? defaultRule;
  const [name, setName] = useState(seed?.name ?? "");
  const [rule, setRule] = useState<Rule>(initial);
  const [min, setMin] = useState(timeField(initial.min));
  const [max, setMax] = useState(timeField(initial.max));
  const [cover, setCover] = useState(seed?.cover ?? 4);
  const [preset, setPreset] = useState("");
  const [pickCover, changeCover] = useState(false);
  const draft = { ...rule, min: parseTime(min), max: parseTime(max) };
  const clean = readRule(draft);
  const match = useMemo(
    () => matcher(library, data, today),
    [library.tracks, library.likes, library.history, data, today],
  );
  const ids = clean ? match(clean) : [];
  const timing = playlistTime(ids.map((id) => library.tracks[id]));
  const error =
    !Number.isFinite(draft.min) ||
    !Number.isFinite(draft.max) ||
    draft.min > 86400 ||
    draft.max > 86400
      ? "Nhập số phút hoặc phút:giây, tối đa 1.440 phút."
      : draft.max && draft.min > draft.max
        ? "Thời lượng tối thiểu phải nhỏ hơn hoặc bằng tối đa."
        : !clean
          ? "Giới hạn từ 1 đến 500 bài hoặc để trống."
          : "";
  function update(patch: Partial<Rule>) {
    setRule({ ...rule, ...patch });
    setPreset("");
  }
  function apply(p?: (typeof presets)[number]) {
    const next: Rule = { ...defaultRule, ...p?.filter };
    setRule(next);
    setMin(timeField(next.min));
    setMax(timeField(next.max));
    setPreset(p?.name ?? "");
    if (!list && p) {
      setCover(p.cover);
      if (!name || presets.some((v) => v.name === name)) setName(p.name);
    }
  }
  function submit() {
    if (!clean || !name.trim()) return;
    const id = list?.id ?? uid();
    const entry: List = { id, cover, name: name.trim(), smart: clean, ids };
    const lists = lib().lists;
    edit({
      lists: list
        ? lists.map((p) => (p.id === id ? entry : p))
        : [...lists, entry],
    });
    navigate(id);
    toast(
      (list ? "Đã cập nhật" : "Đã tạo") +
        " Smart Playlist · " +
        ids.length +
        " bài",
    );
  }
  return (
    <Modal title="Smart Playlist" className="smart-dialog" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="sm-presets" role="group" aria-label="Bộ lọc mẫu">
          {presets.map((p) => (
            <button
              type="button"
              key={p.name}
              aria-pressed={preset === p.name}
              onClick={() => apply(p)}
            >
              <p.icon size={15} />
              {p.name}
            </button>
          ))}
        </div>
        <div className="sm-columns">
          <div className="sm-fields">
            <div className="sm-name">
              <button
                type="button"
                className="sm-choose"
                title="Chọn ảnh bìa"
                aria-label="Chọn ảnh bìa"
                aria-expanded={pickCover}
                onClick={() => changeCover(!pickCover)}
              >
                <Cover n={cover} />
              </button>
              <input
                value={name}
                maxLength={55}
                placeholder="Đặt tên cho playlist"
                aria-label="Tên Smart Playlist"
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            {pickCover && (
              <div className="sm-covers">
                {Array.from({ length: 9 }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={"Ảnh bìa " + (i + 1)}
                    aria-pressed={cover === i}
                    onClick={() => {
                      setCover(i);
                      changeCover(false);
                    }}
                  >
                    <Cover n={i} />
                  </button>
                ))}
              </div>
            )}
            <label className="sm-search">
              <Search size={16} />
              <input
                type="search"
                maxLength={100}
                value={rule.query}
                placeholder="Tên bài hoặc nghệ sĩ"
                aria-label="Tên bài hoặc nghệ sĩ"
                onChange={(e) => update({ query: e.target.value })}
              />
            </label>
            <div className="sm-pair">
              <Field label="Thể loại">
                <select
                  value={rule.genre}
                  onChange={(e) =>
                    update({ genre: e.target.value as Rule["genre"] })
                  }
                >
                  {categories(genres, "Mọi thể loại")}
                </select>
              </Field>
              <Field label="Tâm trạng">
                <select
                  value={rule.mood}
                  onChange={(e) =>
                    update({ mood: e.target.value as Rule["mood"] })
                  }
                >
                  {categories(moods, "Mọi tâm trạng")}
                </select>
              </Field>
              <Field label="Nguồn nhạc">
                <select
                  value={rule.source}
                  onChange={(e) =>
                    update({ source: e.target.value as Rule["source"] })
                  }
                >
                  {options(sources)}
                </select>
              </Field>
              <Field label="Lịch sử nghe">
                <select
                  value={rule.history}
                  onChange={(e) =>
                    update({ history: e.target.value as Rule["history"] })
                  }
                >
                  {options(recency)}
                </select>
              </Field>
              <Field label="Tối thiểu (phút)">
                <input
                  type="text"
                  placeholder="0:00"
                  maxLength={7}
                  value={min}
                  onChange={(e) => {
                    setMin(e.target.value);
                    setPreset("");
                  }}
                />
              </Field>
              <Field label="Tối đa (phút)">
                <input
                  type="text"
                  placeholder="Không giới hạn"
                  maxLength={7}
                  value={max}
                  onChange={(e) => {
                    setMax(e.target.value);
                    setPreset("");
                  }}
                />
              </Field>
              <Field label="Sắp xếp theo">
                <select
                  value={rule.sort}
                  onChange={(e) =>
                    update({ sort: e.target.value as Rule["sort"] })
                  }
                >
                  {options(orders)}
                </select>
              </Field>
              <Field label="Số bài tối đa">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={500}
                  value={rule.limit || ""}
                  placeholder="Tất cả"
                  onChange={(e) => update({ limit: Number(e.target.value) })}
                />
              </Field>
            </div>
            <label className="sm-like">
              <Heart size={16} fill={rule.liked ? "currentColor" : "none"} />
              Chỉ bài yêu thích
              <input
                type="checkbox"
                checked={rule.liked}
                onChange={(e) => update({ liked: e.target.checked })}
              />
            </label>
            {error && (
              <small className="sm-error" role="alert">
                {error}
              </small>
            )}
          </div>
          <div className="sm-preview">
            <div className="sm-totals" aria-live="polite">
              <div>
                <Waves size={17} />
                Xem trước
              </div>
              <strong>
                {ids.length} bài <span>·</span> {clock(timing.total)}
              </strong>
              <small>
                {timing.missing + timing.pending + timing.live
                  ? timing.missing +
                    timing.pending +
                    timing.live +
                    " bài chưa tính thời lượng"
                  : timing.total !== timing.withRepeats
                    ? "Gồm lặp " + clock(timing.withRepeats)
                    : "Cập nhật theo thư viện"}
              </small>
            </div>
            <div className="sm-matches">
              {ids.length === 0 ? (
                <div className="sm-none">
                  <ListFilter size={24} />
                  Chưa có bài phù hợp
                  <small>
                    {clean
                      ? "Nới bộ lọc hoặc lưu để tự thêm bài phù hợp sau này."
                      : "Kiểm tra lại các điều kiện."}
                  </small>
                </div>
              ) : (
                ids.slice(0, 50).map((id) => {
                  const t = library.tracks[id];
                  return (
                    <div className="sm-sample" key={id}>
                      <Cover track={t} />
                      <TrackTitle track={t} />
                      <time>{trackTime(t)}</time>
                    </div>
                  );
                })
              )}
              {ids.length > 50 && (
                <small className="sm-over">
                  Còn {ids.length - 50} bài trong playlist
                </small>
              )}
            </div>
            <div className="sm-tip">
              <Tags size={15} />
              <span>
                {usesStats(rule) || rule.history !== "all"
                  ? "Lịch sử và thời gian nghe lấy từ máy này. Các máy khác có thể cho kết quả khác."
                  : "Sửa thể loại và tâm trạng trong menu ⋯ → Nhãn bài hát."}
              </span>
            </div>
          </div>
        </div>
        <div className="sm-footer">
          <button type="button" onClick={() => apply()}>
            <RotateCcw size={15} />
            Xóa bộ lọc
          </button>
          <button
            type="submit"
            className="primary"
            disabled={!name.trim() || !clean}
          >
            {list ? <Check size={17} /> : <ListPlus size={17} />}
            {list ? "Lưu thay đổi" : "Tạo playlist"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
