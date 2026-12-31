import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  Check,
  Cherry,
  CircleDot,
  Cookie,
  Crown,
  Gamepad2,
  House,
  Maximize2,
  Minimize2,
  Music2,
  PawPrint,
  Plus,
  RotateCcw,
  Shirt,
  Sunrise,
  Undo2,
  X,
} from "lucide-react";
import { usePlayer, useLib } from "./store";
import { Modal, Cover, TrackTitle, Favorite } from "./ui";
import { LoaderCircle, Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { advance, toggle } from "./playback";
import { clock } from "./model";
import { PetScene } from "./PetScene";
import { PetSprite } from "./PetSprite";
import { Furniture } from "./Furniture";
import { usePet, savePet } from "./petStore";
import { species, lookOf, type Species, type Pet } from "./pet";
import {
  rooms,
  places,
  capacity,
  objects,
  furnish,
  lead,
  guest,
  swap,
  type Decoration,
  type Shelf,
} from "./universe";
import "./universe.css";

const roomIcons = [House, Cherry, Sunrise, Gamepad2];
const seats = [[50], [32, 68], [21, 50, 79], [15, 38.5, 61.5, 85]];
type Action = "ball" | "snack" | "dance" | "heart";
const actions = [
  ["ball", "Chuyền bóng", CircleDot],
  ["snack", "Ăn nhẹ", Cookie],
  ["dance", "Cùng nhảy", Music2],
] as const;
const flight = 680;
function RoomPlayer() {
  const id = usePlayer((p) => p.current);
  const track = useLib((l) => l.tracks[id]);
  const playing = usePlayer((p) => p.playing);
  const loading = usePlayer((p) => p.loading);
  const time = usePlayer((p) => Math.floor(p.time));
  const hasQueue = usePlayer((p) => p.queue.length > 0);
  if (!track) return <p>Chọn một bài trong thư viện để nghe cùng cả phòng.</p>;
  return (
    <div className="uv-player">
      <Cover track={track} />
      <TrackTitle track={track} />
      <time>
        {clock(time)}
        {track.duration ? " / " + clock(track.duration) : ""}
      </time>
      <Favorite id={id} />
      <div className="uv-controls">
        <button
          className="icon"
          disabled={!hasQueue}
          aria-label="Bài trước"
          onClick={() => advance(-1)}
        >
          <SkipBack size={17} fill="currentColor" />
        </button>
        <button
          className="uv-toggle"
          aria-label={playing ? "Tạm dừng" : "Phát"}
          onClick={toggle}
        >
          {loading ? (
            <LoaderCircle size={17} className="spin" />
          ) : playing ? (
            <Pause size={17} fill="currentColor" />
          ) : (
            <Play size={17} fill="currentColor" />
          )}
        </button>
        <button
          className="icon"
          disabled={!hasQueue}
          aria-label="Bài tiếp theo"
          onClick={() => advance(1)}
        >
          <SkipForward size={17} fill="currentColor" />
        </button>
      </div>
    </div>
  );
}
function hops(count: number) {
  return Math.max(1, count - 1) * 2;
}
function Ball({ spots, moving }: { spots: number[]; moving: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !moving) return;
    const route =
      spots.length === 1
        ? [50, 77, 50]
        : [...spots, ...spots.slice(0, -1).reverse()];
    let frame = 0;
    const start = performance.now();
    function paint(now: number) {
      const position = Math.max(0, (now - start - 90) / flight);
      const i = Math.min(route.length - 2, Math.floor(position));
      const t = Math.min(1, position - i);
      el!.style.left = route[i] + (route[i + 1] - route[i]) * t + "%";
      el!.style.top = 50 - 4 * 34 * t * (1 - t) + "%";
      el!.style.rotate = position * 270 + "deg";
      if (position < route.length - 1) frame = requestAnimationFrame(paint);
    }
    paint(start);
    return () => cancelAnimationFrame(frame);
  }, [spots, moving]);
  return (
    <div className="uv-ball" ref={ref} aria-hidden>
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges">
        <path
          fill="#24142f"
          d="M5 0H11V1H13V3H15V5H16V11H15V13H13V15H11V16H5V15H3V13H1V11H0V5H1V3H3V1H5Z"
        />
        <path
          fill="#ffe896"
          d="M5 1H11V2H13V4H14V5H15V11H14V13H12V14H11V15H5V14H3V12H2V10H1V5H2V3H4V2H5Z"
        />
        <path
          fill="#ff507c"
          d="M3 3H6V5H5V8H4V11H5V14H3V12H2V10H1V6H2ZM9 1H11V3H12V5H13V10H12V12H11V14H8V13H9V11H10V9H11V6H10V4H9Z"
        />
        <path fill="white" d="M4 3H7V4H5V6H3V4H4Z" />
      </svg>
    </div>
  );
}

function Response({ snack }: { snack: boolean }) {
  return (
    <span className="uv-reaction" aria-hidden>
      {snack ? (
        <svg viewBox="0 0 14 14" shapeRendering="crispEdges">
          <path
            fill="#432145"
            d="M3 0H10V2H12V4H14V10H12V12H10V14H3V12H1V10H0V4H1V2H3Z"
          />
          <path
            fill="#fdb863"
            d="M3 1H10V3H12V5H13V10H11V11H9V13H4V11H2V9H1V4H2V3H3Z"
          />
          <path
            fill="#aa544b"
            d="M3 4H5V6H3ZM8 2H10V4H8ZM6 7H8V9H6ZM10 6H12V8H10ZM3 9H5V11H3Z"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 13 12" shapeRendering="crispEdges">
          <path
            fill="#521335"
            d="M1 1H2V0H5V1H6V2H7V1H8V0H11V1H12V2H13V6H12V7H11V8H10V9H9V10H8V11H7V12H6V11H5V10H4V9H3V8H2V7H1V6H0V2H1Z"
          />
          <path
            fill="#ff598b"
            d="M1 2H2V1H5V2H6V3H7V2H8V1H11V2H12V6H11V7H10V8H9V9H8V10H7V11H6V10H5V9H4V8H3V7H2V6H1Z"
          />
          <path fill="#fff7ec" d="M2 3H3V2H5V3H3V5H2Z" />
        </svg>
      )}
    </span>
  );
}
function useReduced() {
  const [reduced, change] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => change(q.matches);
    q.addEventListener("change", update);
    return () => q.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function PetUniverse({
  close,
  wardrobe,
  initial,
}: {
  close: () => void;
  wardrobe: (id: Species) => void;
  initial?: Species;
}) {
  const pet = usePet();
  const { room, members, shelves } = pet.universe;
  const listening = usePlayer((p) => p.playing && !p.loading && !p.waiting);
  const animated = useLib((l) => l.animated);
  const reduced = useReduced();
  const moving = animated && !reduced && pet.motion !== "still";
  const [expanded, expand] = useState(false);
  const [slot, setSlot] = useState(0);
  const [deco, decorating] = useState(false);
  const [selected, select] = useState(initial ?? pet.species);
  const [previous, remember] = useState<Pet>();
  const [unsaved, warn] = useState(false);
  const [notice, notify] = useState("");
  const [action, act] = useState<{
    type: Action;
    tick: number;
    index: number;
  }>();
  const current = members.includes(selected) ? selected : pet.species;
  const name = lookOf(pet, current).name;
  const pos = members.indexOf(current);
  const spots = seats[members.length - 1];
  const shelf = shelves[room];
  const item = shelf[slot];
  const drag = useRef<{
    from: number;
    x: number;
    left: number;
    width: number;
    target: number;
    el: HTMLButtonElement;
  } | null>(null);
  const moved = useRef(false);
  function play(type: Action, index = pos) {
    notify("");
    act({ type, tick: performance.now(), index });
  }
  useEffect(() => {
    if (!action) return;
    const timer = window.setTimeout(
      () => act(undefined),
      action.type === "ball"
        ? flight * hops(members.length) + 590
        : action.type === "dance"
          ? 6500
          : 1900,
    );
    return () => clearTimeout(timer);
  }, [action, members.length]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => notify(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  function change(next: Pet) {
    if (JSON.stringify(pet) === JSON.stringify(next)) return;
    remember(pet);
    warn(!savePet(next));
    act(undefined);
    notify("");
  }
  function visit(kind: Species) {
    if (pet.species === kind) {
      select(kind);
      play("heart", members.indexOf(kind));
      return;
    }
    const next = guest(pet, kind);
    if (next === pet) {
      notify("Phòng đã có 4 pet. Chọn một bạn đang có mặt để cho nghỉ.");
      return;
    }
    change(next);
    if (!members.includes(kind)) select(kind);
  }
  function handleDrag(e: PointerEvent<HTMLButtonElement>, index: number) {
    if (!e.isPrimary || e.button !== 0) return;
    const el = e.currentTarget;
    const bounds = el.parentElement!.getBoundingClientRect();
    el.setPointerCapture(e.pointerId);
    moved.current = false;
    drag.current = {
      el,
      from: index,
      x: e.clientX,
      left: bounds.left,
      width: bounds.width,
      target: index,
    };
  }
  function movement(e: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    if (!d || d.el !== e.currentTarget || !e.isPrimary || members.length < 2)
      return;
    if (Math.abs(d.x - e.clientX) < 6 && !moved.current) return;
    moved.current = true;
    const x = Math.max(8, Math.min(92, (100 * (e.clientX - d.left)) / d.width));
    d.el.style.left = x + "%";
    d.el.dataset.dragging = "true";
    d.target = spots.reduce(
      (best, v, index) =>
        Math.abs(v - x) < Math.abs(spots[best] - x) ? index : best,
      0,
    );
  }
  function release(cancel = false) {
    const d = drag.current;
    if (!d) return;
    d.el.style.left = spots[d.from] + "%";
    delete d.el.dataset.dragging;
    drag.current = null;
    if (!cancel && moved.current) {
      select(members[d.from]);
      change(swap(pet, d.from, d.target));
    }
  }
  function reset() {
    const defaults = rooms.find((r) => r.id === room)!;
    change({
      ...pet,
      universe: {
        ...pet.universe,
        shelves: { ...shelves, [room]: [...defaults.shelf] as Shelf },
      },
    });
  }
  function openShelf(i: number) {
    decorating(true);
    setSlot(i);
    expand(false);
  }
  return (
    <Modal
      title="Pet Universe"
      close={close}
      className={"universe-dialog" + (expanded ? " uv-expanded" : "")}
      titleExtra={
        <>
          <span className="pet-free">Miễn phí</span>
          <button
            className="icon"
            title={expanded ? "Thu nhỏ" : "Mở toàn cảnh"}
            aria-label={expanded ? "Thu nhỏ" : "Mở toàn cảnh"}
            aria-pressed={expanded}
            onClick={() => expand(!expanded)}
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        </>
      }
    >
      <div className="uv-rooms" role="group" aria-label="Chọn phòng">
        {rooms.map(({ id, title }, i) => {
          const Icon = roomIcons[i];
          return (
            <button
              type="button"
              key={id}
              aria-pressed={id === room}
              onClick={() =>
                change({ ...pet, universe: { ...pet.universe, room: id } })
              }
            >
              <Icon size={16} />
              {title}
            </button>
          );
        })}
      </div>
      <div
        className={"uv-stage" + (moving ? " uv-motion" : "")}
        data-room={room}
      >
        <PetScene room={room} />
        {shelf.map((obj, i) => (
          <button
            key={i}
            type="button"
            className="uv-shelf"
            style={{
              left: [15, 50, 85][i] + "%",
              bottom: ((142 - (i === 1 ? 65 : 70)) / 142) * 100 + "%",
            }}
            aria-label={places[i] + " · " + objects[obj]}
            title={places[i] + " · " + objects[obj]}
            aria-pressed={deco && i === slot && !expanded}
            onClick={() => openShelf(i)}
          >
            {obj === "none" ? <Plus size={14} /> : <Furniture id={obj} />}
          </button>
        ))}
        <div className="uv-cast" data-action={action?.type}>
          {members.map((id, i) => {
            const look = lookOf(pet, id);
            const dancing = action?.type === "dance" || listening;
            const responding = action?.type === "heart";
            return (
              <button
                key={id}
                className="uv-actor"
                style={
                  {
                    left: spots[i] + "%",
                    "--delay": i * 110 + "ms",
                  } as CSSProperties
                }
                type="button"
                aria-label={"Vuốt ve " + look.name}
                aria-pressed={id === current}
                title={look.name + " · Kéo để đổi chỗ"}
                onPointerDown={(e) => handleDrag(e, i)}
                onPointerMove={movement}
                onPointerUp={() => release()}
                onPointerCancel={() => release(true)}
                onClick={(e) => {
                  if (moved.current && e.detail) {
                    moved.current = false;
                    return;
                  }
                  select(id);
                  play("heart", i);
                }}
              >
                <span
                  key={action?.tick}
                  className="uv-performer"
                  data-spot={
                    responding && i === action.index ? "patted" : action?.type
                  }
                  style={
                    {
                      "--pass": i * flight + "ms",
                      "--return": (hops(members.length) - i) * flight + "ms",
                      "--face": i < (action?.index ?? 0) ? 1 : -1,
                    } as CSSProperties
                  }
                >
                  <PetSprite
                    kind={id}
                    look={look}
                    playing={dancing}
                    effects={
                      pet.effects && (!action || action.type === "dance")
                    }
                    motion={pet.motion}
                    awake={dancing || !!action || !pet.sleep}
                  />
                  {(action?.type === "snack" || responding) && (
                    <Response snack={action.type === "snack"} />
                  )}
                </span>
              </button>
            );
          })}
          {action?.type === "ball" && (
            <Ball key={action.tick} spots={spots} moving={moving} />
          )}
        </div>
      </div>
      <div className="uv-actions">
        {actions.map(([kind, label, Icon]) => (
          <button
            key={kind}
            aria-pressed={action?.type === kind}
            onClick={() =>
              action?.type === kind ? act(undefined) : play(kind)
            }
          >
            <Icon size={16} />
            {kind === "ball" && members.length === 1 ? "Chơi bóng" : label}
          </button>
        ))}
      </div>
      {expanded && <RoomPlayer />}
      {unsaved && (
        <p role="alert">
          Trình duyệt không cho lưu. Tùy chỉnh chỉ có hiệu lực trong tab này.
        </p>
      )}
      {!expanded && (
        <>
          <div className="uv-options">
            <div className="uv-tabs" role="group" aria-label="Tùy chỉnh phòng">
              <button
                type="button"
                aria-pressed={!deco}
                onClick={() => decorating(false)}
              >
                <PawPrint size={15} />
                Thú cưng{" "}
                <small>
                  {members.length}/{capacity}
                </small>
              </button>
              <button
                type="button"
                aria-pressed={deco}
                onClick={() => decorating(true)}
              >
                <Armchair size={15} />
                Trang trí
              </button>
            </div>
            {deco ? (
              <div
                className="uv-places"
                role="group"
                aria-label="Vị trí đặt đồ"
              >
                {places.map((text, i) => (
                  <button
                    type="button"
                    key={text}
                    aria-pressed={i === slot}
                    onClick={() => setSlot(i)}
                  >
                    {text}
                  </button>
                ))}
                <button
                  type="button"
                  className="uv-remove"
                  onClick={() => change(furnish(pet, slot, "none"))}
                  disabled={item === "none"}
                  title="Dọn kệ"
                  aria-label="Dọn kệ"
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <div className="uv-position">
                <button
                  type="button"
                  className="icon"
                  title="Đổi chỗ sang trái"
                  aria-label="Đổi chỗ sang trái"
                  disabled={pos === 0}
                  onClick={() => change(swap(pet, pos, pos - 1))}
                >
                  <ArrowLeft size={15} />
                </button>
                <span title={name}>{name}</span>
                <button
                  type="button"
                  className="icon"
                  title="Đổi chỗ sang phải"
                  aria-label="Đổi chỗ sang phải"
                  disabled={pos === members.length - 1}
                  onClick={() => change(swap(pet, pos, pos + 1))}
                >
                  <ArrowRight size={15} />
                </button>
                <button
                  className="uv-lead"
                  title="Chọn làm pet chính"
                  disabled={current === pet.species}
                  onClick={() => change(lead(pet, current))}
                >
                  <Crown size={14} />
                  {current === pet.species ? "Pet chính" : "Đặt làm chính"}
                </button>
                <button
                  className="uv-outfit"
                  title={"Đổi trang phục cho " + name}
                  onClick={() => wardrobe(current)}
                >
                  <Shirt size={15} />
                  Thay đồ
                </button>
              </div>
            )}
          </div>
          {deco ? (
            <div
              className="uv-grid uv-decor"
              role="group"
              aria-label="Đồ trang trí"
            >
              {(Object.keys(objects) as Decoration[])
                .filter((id) => id !== "none")
                .map((id) => (
                  <button
                    type="button"
                    key={id}
                    title={objects[id]}
                    aria-label={objects[id]}
                    aria-pressed={item === id}
                    onClick={() => change(furnish(pet, slot, id))}
                  >
                    <Furniture id={id} />
                    <span>{objects[id]}</span>
                    {item === id && <Check size={14} />}
                  </button>
                ))}
            </div>
          ) : (
            <div
              className="uv-grid uv-roster"
              role="group"
              aria-label="Bạn cùng phòng"
            >
              {species.map((s) => {
                const inside = members.includes(s.id),
                  primary = s.id === pet.species;
                const look = lookOf(pet, s.id);
                const label =
                  (primary
                    ? "Pet chính · "
                    : inside
                      ? "Cho nghỉ · "
                      : "Mời vào phòng · ") + s.name;
                return (
                  <button
                    type="button"
                    key={s.id}
                    data-kind={s.id}
                    aria-pressed={inside}
                    aria-label={label}
                    title={label + " · " + look.name}
                    onClick={() => visit(s.id)}
                  >
                    <PetSprite kind={s.id} look={look} />
                    <span>{s.name}</span>
                    {primary ? (
                      <Crown size={14} />
                    ) : inside ? (
                      <Check size={14} />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
          <div className="uv-footer">
            {previous && (
              <button
                type="button"
                className="icon"
                aria-label="Hoàn tác"
                title="Hoàn tác"
                onClick={() => {
                  warn(!savePet(previous));
                  remember(undefined);
                  select(previous.species);
                  act(undefined);
                  notify("");
                }}
              >
                <Undo2 size={16} />
              </button>
            )}
            {deco && (
              <button
                className="uv-reset"
                onClick={reset}
                title="Đặt lại kệ trong phòng này"
              >
                <RotateCcw size={14} />
                Mặc định
              </button>
            )}
            <span role="status">
              {notice ||
                (deco
                  ? places[slot] + " · " + objects[item]
                  : "Chạm pet để vuốt ve, kéo để đổi chỗ. Chọn bên dưới để mời hoặc cho nghỉ.")}
            </span>
            <button className="primary" onClick={close}>
              <Check size={15} />
              Xong
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
