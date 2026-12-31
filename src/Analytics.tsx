import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  ChartNoAxesColumn,
  ListPlus,
  Check,
  Download,
  Flame,
  Heart,
  Headphones,
  Music2,
  Pause,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Modal, Cover, TrackTitle } from "./ui";
import { useLib } from "./store";
import { start } from "./playback";
import { useStats, pauseStats, clearStats } from "./listenStore";
import { formatListening, report, shiftDay, type Count } from "./listening";
import { SmartPlaylist } from "./SmartPlaylist";
import { topMix } from "./smart";
import "./analytics.css";
type Summary = ReturnType<typeof report>;
const widths = [7, 30, 365] as const;
const dateLabel = (day: string) => day.slice(8) + "/" + day.slice(5, 7);
const longDate = (day: string) => dateLabel(day) + "/" + day.slice(0, 4);
function hint(day: string, count?: Count) {
  return (
    longDate(day) +
    " · " +
    formatListening(count?.[0] ?? 0) +
    " · " +
    (count?.[1] ?? 0) +
    " lượt"
  );
}
function downloadCSV(totals: Map<string, Count>, today: string) {
  const rows = [...totals]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, [ms, n]]) => [day, (ms / 1000).toFixed(1), n].join(","));
  const blob = new Blob(
    ["\uFEFFNgày,Giây nghe,Lượt nghe\r\n" + rows.join("\r\n")],
    { type: "text/csv;charset=utf-8" },
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "devtune-" + today + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function Timeline({ days, ms }: Pick<Summary, "days" | "ms">) {
  const [index, select] = useState(-1);
  const months = days.length > 30;
  const bars: Summary["days"] = [];
  for (const d of days) {
    const prev = bars.at(-1);
    if (months && prev && prev.day.slice(0, 7) === d.day.slice(0, 7)) {
      prev.ms += d.ms;
      prev.plays += d.plays;
    } else bars.push({ ...d });
  }
  const max = Math.max(1, ...bars.map((d) => d.ms));
  const label = (key: string) =>
    months
      ? "T" + Number(key.slice(5, 7)) + "/" + key.slice(2, 4)
      : dateLabel(key);
  const active = bars[index] ?? bars.at(-1)!;
  return (
    <div className="an-timeline">
      <div className="an-glance">
        <span>
          <Headphones size={17} /> Thời gian nghe
        </span>
        <strong>{formatListening(ms)}</strong>
        <small>
          {dateLabel(days[0].day)} – {longDate(days.at(-1)!.day)}
        </small>
      </div>
      <div className="an-plot">
        <div className="an-hint">
          {label(active.day)} · {formatListening(active.ms)} · {active.plays}{" "}
          lượt
        </div>
        <div
          className="an-bars"
          role="group"
          aria-label={months ? "Thời gian theo tháng" : "Thời gian theo ngày"}
          onMouseLeave={() => select(-1)}
        >
          {bars.map((d, i) => (
            <button
              key={d.day}
              type="button"
              aria-label={
                label(d.day) +
                " · " +
                formatListening(d.ms) +
                " · " +
                d.plays +
                " lượt"
              }
              data-active={active === d}
              onFocus={() => select(i)}
              onPointerEnter={() => select(i)}
              onClick={() => select(i)}
            >
              <i
                style={{
                  height: d.ms ? Math.max((d.ms / max) * 100, 5) + "%" : "2px",
                }}
                data-empty={!d.ms}
              />
            </button>
          ))}
        </div>
        <div className="an-ticks">
          {bars.map((d, i) =>
            bars.length === 7 ||
            i === bars.length - 1 ||
            (i % (bars.length === 30 ? 7 : 3) === 0 && i < bars.length - 2) ? (
              <span
                key={i}
                style={{ left: ((i + 0.5) * 100) / bars.length + "%" }}
              >
                {months
                  ? "T" + Number(d.day.slice(5, 7))
                  : String(Number(d.day.slice(8)))}
              </span>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}

function Calendar({
  totals,
  today,
}: Pick<Summary, "totals"> & { today: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [active, set] = useState(today);
  const from = shiftDay(today, -364);
  const offset = (new Date(from + "T12:00:00").getDay() + 6) % 7;
  const days = useMemo(
    () => Array.from({ length: 365 }, (_, i) => shiftDay(from, i)),
    [from],
  );
  const cols = Math.ceil((365 + offset) / 7);
  useEffect(() => {
    set(today);
    // The parent dialog becomes visible after child effects have run.
    const frame = requestAnimationFrame(() => {
      const el = scroller.current;
      if (el) el.scrollLeft = el.scrollWidth;
    });
    return () => cancelAnimationFrame(frame);
  }, [today]);
  const high = Math.max(60_000, ...Array.from(totals.values(), (d) => d[0]));
  const point = (key: string) => {
    const ms = totals.get(key)?.[0] ?? 0;
    return ms === 0 ? 0 : Math.max(1, Math.ceil(4 * Math.sqrt(ms / high)));
  };
  return (
    <section className="an-calendar">
      <div className="an-title">
        <strong>365 ngày nghe nhạc</strong>
        <span>{hint(active, totals.get(active))}</span>
      </div>
      <div className="an-cal-wrap">
        <div className="an-axis">
          <span>T2</span>
          <span>T4</span>
          <span>T6</span>
          <span>CN</span>
        </div>
        <div className="an-scroll" ref={scroller}>
          <div
            className="an-dates"
            role="group"
            aria-label="Chọn ngày để xem thống kê"
            style={{ "--cols": cols } as CSSProperties}
          >
            {days.map((day, i) => {
              const row = 1 + ((offset + i) % 7),
                col = 1 + Math.floor((offset + i) / 7);
              const title = hint(day, totals.get(day));
              return (
                <button
                  type="button"
                  key={day}
                  aria-label={title}
                  title={title}
                  data-date={day}
                  data-level={point(day)}
                  data-month={
                    day.endsWith("-01") && col < cols - 1
                      ? "T" + Number(day.slice(5, 7))
                      : ""
                  }
                  aria-pressed={day === active}
                  tabIndex={day === active ? 0 : -1}
                  style={
                    {
                      gridColumn: col,
                      gridRow: row,
                      "--up": 1 - row,
                    } as CSSProperties
                  }
                  onClick={() => set(day)}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") set(day);
                  }}
                  onFocus={() => set(day)}
                  onKeyDown={(e) => {
                    const delta = (
                      {
                        ArrowLeft: -7,
                        ArrowRight: 7,
                        ArrowUp: -1,
                        ArrowDown: 1,
                        Home: -365,
                        End: 365,
                      } as Record<string, number>
                    )[e.key];
                    if (delta !== undefined) {
                      e.preventDefault();
                      const j = Math.max(0, Math.min(364, i + delta));
                      scroller.current?.querySelectorAll("button")[j]?.focus();
                    }
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
      <div className="an-cal-foot">
        <span>
          <Flame size={14} /> {totals.size} ngày có nhạc
        </span>
        <div>
          Ít
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} data-level={i} />
          ))}
          Nhiều
        </div>
      </div>
    </section>
  );
}

function Ranking({
  summary,
  close,
  save,
}: {
  summary: Summary;
  close: () => void;
  save: (liked: boolean) => void;
}) {
  const [mode, choose] = useState(0);
  const likes = useLib((l) => l.likes);
  const favorites = useMemo(() => new Set(likes), [likes]);
  const [all, expand] = useState(false);
  const artists = mode === 1;
  const songs =
    mode === 2
      ? summary.songs.filter((item) => favorites.has(item.track.id))
      : summary.songs;
  const max = artists ? summary.artists[0]?.ms : songs[0]?.ms;
  const size = artists ? summary.artists.length : songs.length;
  const limit = all ? 50 : 5;
  return (
    <section className="an-ranking">
      <div
        className="an-subtabs"
        role="group"
        aria-label="Xếp hạng theo thời gian nghe"
      >
        {["Bài hát", "Nghệ sĩ / Kênh", "Yêu thích"].map((t, i) => (
          <button
            type="button"
            key={t}
            aria-pressed={mode === i}
            onClick={() => {
              expand(false);
              choose(i);
            }}
          >
            {t}
          </button>
        ))}
        {!artists && size > 0 ? (
          <button
            className="an-save"
            type="button"
            title="Tạo Smart Playlist từ bảng xếp hạng"
            aria-label="Tạo Smart Playlist từ bảng xếp hạng"
            onClick={() => save(mode === 2)}
          >
            <ListPlus size={16} />
            <span>Tạo Smart Playlist</span>
          </button>
        ) : (
          <span>Thời gian nghe</span>
        )}
      </div>
      {size === 0 ? (
        <div className="an-empty">
          <ChartNoAxesColumn size={24} />
          <div>
            <strong>
              {mode === 2
                ? "Chưa nghe bài yêu thích nào trong kỳ"
                : "Chưa có bài đã lưu nào được nghe trong kỳ"}
            </strong>
            <small>
              {mode === 2
                ? "Thả tim cho bài bạn thích để theo dõi riêng."
                : "Mở nhạc để xem thứ hạng theo thời gian nghe thực tế."}
            </small>
          </div>
        </div>
      ) : artists ? (
        summary.artists.slice(0, limit).map((a, i) => (
          <div className="an-rank" key={a.name}>
            <small>{String(i + 1).padStart(2, "0")}</small>
            <span className="an-artist">
              <Users size={16} />
            </span>
            <span className="track-title">
              <strong>{a.name}</strong>
              <small>
                {a.count} bài · {a.listens} lượt
              </small>
            </span>
            <span className="an-meter">
              <i style={{ width: (a.ms / (max || 1)) * 100 + "%" }} />
            </span>
            <b>{formatListening(a.ms)}</b>
          </div>
        ))
      ) : (
        songs.slice(0, limit).map(({ track, ms, listens }, i) => (
          <button
            type="button"
            key={track.id}
            className="an-rank"
            title={"Phát " + track.title}
            onClick={() => {
              close();
              start(
                "library",
                track.id,
                false,
                songs.map((x) => x.track.id),
              );
            }}
          >
            <small>{String(i + 1).padStart(2, "0")}</small>
            <Cover track={track} />
            <TrackTitle track={track} />
            <span className="an-meter">
              <i style={{ width: (ms / (max || 1)) * 100 + "%" }} />
            </span>
            <b>
              {formatListening(ms)}
              <small>{listens} lượt</small>
            </b>
          </button>
        ))
      )}
      {size > 5 && (
        <button className="an-more" onClick={() => expand(!all)}>
          {all ? "Thu gọn" : "Xem " + Math.min(size, 50) + " mục"}
        </button>
      )}
    </section>
  );
}
export function Analytics({
  close,
  navigate,
}: {
  close: () => void;
  navigate: (id: string) => void;
}) {
  const { data, today, enabled, failed } = useStats();
  const tracks = useLib((l) => l.tracks);
  const likes = useLib((l) => l.likes);
  const [period, choose] = useState<number>(7);
  const [mix, suggest] = useState<ReturnType<typeof topMix>>();
  const [settings, toggle] = useState(false);
  const [confirm, ask] = useState(false);
  const summary = useMemo(
    () => report(data, tracks, likes, today, period),
    [data, today, tracks, likes, period],
  );
  if (mix)
    return (
      <SmartPlaylist
        close={() => suggest(undefined)}
        navigate={navigate}
        suggestion={mix}
      />
    );
  return (
    <Modal
      title="Music Analytics"
      className="analytics-dialog"
      close={close}
      titleExtra={
        <button
          type="button"
          className="an-privacy"
          title="Quản lý thống kê"
          aria-label="Quản lý thống kê"
          aria-expanded={settings}
          onClick={() => {
            toggle(!settings);
            ask(false);
          }}
        >
          <SlidersHorizontal size={15} />
        </button>
      }
    >
      {settings && (
        <section className="an-settings">
          <div>
            <ShieldCheck size={18} />
            <strong>Dữ liệu trên trình duyệt này</strong>
          </div>
          <p>
            DevTune giữ số giây và lượt nghe theo ngày trong 365 ngày, riêng cho
            từng tài khoản. Mỗi lượt tính sau 10 giây phát hoặc nửa bài nếu bài
            ngắn hơn 20 giây. Bài YouTube chỉ mở xem được cộng vào tổng, không
            lưu tên hay mã bài.
          </p>
          <div className="an-manage">
            <button onClick={pauseStats}>
              {enabled ? <Pause size={15} /> : <Play size={15} />}
              {enabled ? "Tạm ngừng ghi" : "Tiếp tục ghi"}
            </button>
            <button
              disabled={!summary.totals.size}
              onClick={() => downloadCSV(summary.totals, today)}
            >
              <Download size={15} />
              Tải CSV theo ngày
            </button>
            <button
              disabled={!summary.totals.size}
              className="an-clear"
              onClick={() => ask(true)}
            >
              <Trash2 size={15} />
              Xóa thống kê
            </button>
          </div>
          {confirm && (
            <div className="an-confirm">
              Xóa toàn bộ thống kê nghe trên máy này?{" "}
              <button onClick={() => ask(false)}>
                <X size={14} />
                Hủy
              </button>
              <button
                className="an-clear"
                onClick={() => {
                  clearStats();
                  ask(false);
                }}
              >
                <Check size={14} />
                Xác nhận xóa
              </button>
            </div>
          )}
        </section>
      )}
      {failed && (
        <p role="alert">
          Trình duyệt không cho lưu. Thống kê mới chỉ có trong tab này.
        </p>
      )}
      <div className="an-controls">
        <div className="an-period" role="group" aria-label="Khoảng thời gian">
          {widths.map((n) => (
            <button
              key={n}
              aria-pressed={period === n}
              onClick={() => choose(n)}
            >
              {n} ngày
            </button>
          ))}
        </div>
        {enabled ? (
          <small>
            <ShieldCheck size={14} />
            Chỉ trên máy này
          </small>
        ) : (
          <button type="button" className="an-resume" onClick={pauseStats}>
            Tiếp tục ghi
          </button>
        )}
      </div>
      <Timeline key={period} days={summary.days} ms={summary.ms} />
      <div className="an-stats">
        <div>
          <Headphones size={16} />
          <span>Lượt nghe</span>
          <strong>{summary.plays}</strong>
        </div>
        <div>
          <Music2 size={16} />
          <span>Bài đã nghe</span>
          <strong>{summary.songs.length}</strong>
        </div>
        <div>
          <Heart size={16} />
          <span>Đã nghe & thích</span>
          <strong>{summary.favorites}</strong>
        </div>
        <div>
          <Flame size={16} />
          <span>Chuỗi hiện tại</span>
          <strong>
            {summary.streak} <small>ngày</small>
          </strong>
        </div>
      </div>
      <Calendar totals={summary.totals} today={today} />
      <Ranking
        summary={summary}
        close={close}
        save={(liked) => suggest(topMix(period, liked))}
      />
      <footer>
        Thống kê từ khi tính năng được bật trên máy này. Bảng xếp hạng chỉ gồm
        bài trong thư viện.
      </footer>
    </Modal>
  );
}
