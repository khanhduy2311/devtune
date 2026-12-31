import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Check,
  Dice5,
  MoonStar,
  Play,
  PawPrint,
  Pipette,
  RotateCcw,
  SlidersHorizontal,
  Shirt,
  Undo2,
  Orbit,
  X,
} from "lucide-react";
import { Modal } from "./ui";
import { usePlayer, useLib } from "./store";
import { PetSprite } from "./PetSprite";
import { GearIcon } from "./PetGear";
import {
  gear,
  coats,
  slots,
  species,
  sizes,
  movements,
  lookOf,
  changeLook,
  defaultLook,
  findSpecies,
  wear,
  randomOutfit,
  bare,
  readPet,
  type Pet,
  type Look,
  type Species,
} from "./pet";
import { usePet, savePet } from "./petStore";
import { lead } from "./universe";
import "./pet.css";

function useListening() {
  return usePlayer((p) => p.playing && !p.loading && !p.waiting);
}
export function ActivePet({ pet }: { pet: Pet }) {
  const playing = useListening();
  return (
    <PetSprite
      kind={pet.species}
      look={lookOf(pet)}
      motion={pet.motion}
      awake={playing || !pet.sleep}
      playing={playing}
      effects={pet.effects}
    />
  );
}
export function PetButton({ open }: { open: () => void }) {
  const pet = usePet();
  const look = lookOf(pet);
  return pet.show ? (
    <button
      className="pet-button"
      data-size={pet.size}
      title={look.name + " · Pixel Pet"}
      aria-label={"Pixel Pet · " + look.name}
      onClick={open}
    >
      <ActivePet pet={pet} />
    </button>
  ) : null;
}

const tabs = [
  ["Thú cưng", PawPrint],
  ["Phụ kiện", Shirt],
  ["Cài đặt", SlidersHorizontal],
] as const;
type Edit = (value: Pet) => void;

function NightSky() {
  return (
    <svg
      className="pet-sky"
      aria-hidden
      viewBox="0 0 160 110"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
    >
      {Array.from({ length: 32 }, (_, i) => (
        <rect
          key={i}
          x={(i * 41 + 5) % 158}
          y={(i * i * 7 + i * 13 + 3) % 68}
          width={i % 7 ? 1 : 2}
          height="1"
          fill="#fff"
          opacity={0.38 + (i % 4) * 0.15}
        />
      ))}
      <path
        fill="#faecff"
        d="M42 22H43V24H45V25H43V27H42V25H40V24H42ZM129 37H130V39H132V40H130V42H129V40H127V39H129ZM65 7H66V8H67V9H66V10H65V9H64V8H65Z"
      />
      <path
        fill="#c1a1ff"
        opacity=".34"
        d="M0 56H7V54H12V52H21V51H30V53H35V55H47V56H58V57H0ZM109 49H120V47H134V45H151V47H160V51H114Z"
      />
      {[0, 1].map((row) => (
        <g key={row} fill={row ? "#191638" : "#45346e"}>
          {Array.from({ length: 17 }, (_, i) => {
            const y = 53 + ((i * 29 + row * 7) % 23) + row * 12;
            return (
              <g
                key={i}
                transform={"translate(" + (i * 10 - row * 4) + " " + y + ")"}
              >
                <rect width="10" height={104 - y} />
                <rect x="2" y="-2" width="6" height="3" />
                {i % 3 === 1 && (
                  <>
                    <rect x="3" y="-10" width="1" height="11" />
                    <rect x="3" y="-10" width="1" height="1" fill="#ffb0dd" />
                  </>
                )}
                <path
                  fill={i % 2 ? "#d99af9" : "#74b8ed"}
                  opacity={row ? 0.65 : 0.4}
                  d="M2 3H4V5H2ZM6 3H8V5H6ZM2 7H4V9H2ZM6 11H8V13H6ZM2 15H4V17H2Z"
                />
              </g>
            );
          })}
        </g>
      ))}
      <path fill="#171333" d="M0 93H160V110H0Z" />
      <path fill="var(--accent)" d="M0 93H160V95H0Z" />
      <path fill="#6d579f" d="M0 95H160V97H0Z" />
      <path
        stroke="#332851"
        fill="none"
        d="M0 104H160M17 97V104M42 97V104M67 97V104M92 97V104M117 97V104M142 97V104M5 104V110M30 104V110M55 104V110M80 104V110M105 104V110M130 104V110M155 104V110"
      />
    </svg>
  );
}

function Preview({ pet }: { pet: Pet }) {
  const playing = useListening();
  const [preview, setPreview] = useState<boolean>();
  const [heart, tap] = useState(0);
  const look = lookOf(pet);
  useEffect(() => {
    setPreview(undefined);
  }, [playing, pet.sleep]);
  const listen = preview ?? playing;
  const awake = preview ?? (playing || !pet.sleep);
  return (
    <div className="pet-stage">
      <NightSky />
      <svg
        className="pet-moon"
        aria-hidden
        viewBox="14 14 18 18"
        shapeRendering="crispEdges"
      >
        <path
          fill="#e6d9ff"
          d="M19 14H25V16H22V18H20V24H22V26H25V28H30V26H32V29H30V31H26V32H19V30H16V27H14V20H16V17H19Z"
        />
      </svg>
      <button
        type="button"
        className="pet-friend"
        aria-label={"Vuốt ve " + look.name}
        title="Vuốt ve"
        onClick={() => tap((n) => n + 1)}
      >
        <PetSprite
          kind={pet.species}
          look={look}
          motion={pet.motion}
          awake={awake || !!heart}
          effects={pet.effects && !heart}
          playing={listen}
        />
        {heart > 0 && (
          <svg
            key={heart}
            className="pet-heart"
            shapeRendering="crispEdges"
            aria-hidden
            viewBox="0 0 11 10"
            onAnimationEnd={() => tap(0)}
          >
            <path
              fill="#481e4e"
              d="M1 1H2V0H5V1H6V0H9V1H10V2H11V5H10V6H9V7H8V8H7V9H6V10H5V9H4V8H3V7H2V6H1V5H0V2H1Z"
            />
            <path
              fill="#ff648a"
              d="M1 4V2H2V1H4V2H5V3H6V2H7V1H9V2H10V5H9V6H8V7H7V8H6V9H5V8H4V7H3V6H2V5H1Z"
            />
            <path fill="#fff2fa" d="M2 2H4V3H2Z" />
          </svg>
        )}
      </button>
      <button
        className="pet-demo"
        onClick={() => setPreview(!listen)}
        title="Chỉ xem thử trong bảng này"
      >
        {listen ? (
          <>
            <MoonStar size={13} />
            Thử ngủ
          </>
        ) : (
          <>
            <Play fill="currentColor" size={13} />
            Thử nhảy
          </>
        )}
      </button>
    </div>
  );
}

type LookControls = { look: Look; update: (next: Partial<Look>) => void };
function Appearance({ look, update, pet }: { pet: Pet } & LookControls) {
  const [draft, setDraft] = useState(look.name);
  const editing = useRef(false);
  useEffect(() => {
    if (!editing.current) setDraft(look.name);
  }, [look.name]);
  const chosen = coats.some((c) => c.color === look.color);
  const native = findSpecies(pet.species).color;
  return (
    <>
      <label className="pet-name">
        <span>Tên thú cưng</span>
        <input
          aria-label="Tên thú cưng"
          placeholder={findSpecies(pet.species).nickname}
          autoComplete="off"
          spellCheck={false}
          value={draft}
          maxLength={24}
          onFocus={() => {
            editing.current = true;
          }}
          onChange={(e) => {
            const name = e.currentTarget.value;
            setDraft(name);
            if (name.trim()) update({ name });
          }}
          onBlur={() => {
            editing.current = false;
            setDraft(look.name);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing)
              e.currentTarget.blur();
          }}
        />
      </label>
      <div className="pet-palette">
        <div className="pet-label">
          Màu sắc
          <button
            onClick={() => update({ color: native })}
            title="Khôi phục màu gốc"
            aria-label="Khôi phục màu gốc"
          >
            <RotateCcw size={13} />
            Màu gốc
          </button>
        </div>
        <div className="pet-coats" role="group" aria-label="Màu thú cưng">
          {coats.map(({ color, name }) => (
            <button
              key={name}
              aria-pressed={look.color === color}
              aria-label={name}
              title={name}
              style={{ "--swatch": color } as CSSProperties}
              onClick={() => update({ color })}
            >
              {look.color === color && <Check size={14} />}
            </button>
          ))}
          <label
            className={"pet-custom" + (chosen ? "" : " chosen")}
            style={{ "--swatch": look.color } as CSSProperties}
            title={"Chọn màu tùy ý · " + look.color}
          >
            <Pipette size={14} />
            <input
              aria-label="Màu tùy chỉnh"
              type="color"
              value={look.color}
              onChange={(e) => update({ color: e.currentTarget.value })}
            />
          </label>
        </div>
      </div>
    </>
  );
}
function PetList({ pet, edit }: { pet: Pet; edit: Edit }) {
  return (
    <div className="pet-list" role="group" aria-label="Chọn thú cưng">
      {species.map(({ id, name }) => {
        const look = lookOf(pet, id);
        return (
          <button
            key={id}
            aria-pressed={id === pet.species}
            aria-label={name}
            title={look.name + " · " + name}
            onClick={() => edit(lead(pet, id))}
          >
            <PetSprite kind={id} look={look} />
            <span>{name}</span>
            {id === pet.species && <Check size={14} className="pet-check" />}
          </button>
        );
      })}
    </div>
  );
}
function Accessories({ look, update }: LookControls) {
  return (
    <div className="pet-outfits">
      {slots.map((slot) => {
        const item = gear.find((g) => g.id === look[slot.id]);
        return (
          <div className="pet-gear-row" key={slot.id}>
            <div className="pet-label">
              {slot.name}
              {item ? (
                <button
                  title={"Tháo " + item.name}
                  aria-label={"Tháo " + item.name}
                  onClick={() => update(wear(look, item.id))}
                >
                  {item.name}
                  <X size={14} />
                </button>
              ) : (
                <small>Chưa đeo</small>
              )}
            </div>
            <div className="pet-kit" role="group" aria-label={slot.name}>
              {gear
                .filter((g) => g.slot === slot.id)
                .map((g) => (
                  <button
                    key={g.id}
                    aria-pressed={g.id === look[slot.id]}
                    aria-label={g.name}
                    title={g.name}
                    onClick={() => update(wear(look, g.id))}
                  >
                    <GearIcon slot={slot.id} id={g.id} />
                  </button>
                ))}
            </div>
          </div>
        );
      })}
      <div className="pet-mix">
        <button onClick={() => update(bare)}>
          <X size={14} />
          Tháo hết
        </button>
        <button onClick={() => update(randomOutfit(look))}>
          <Dice5 size={16} />
          Phối ngẫu nhiên
        </button>
      </div>
    </div>
  );
}

const toggles = [
  ["show", "Hiện trên thanh phát"],
  ["rooftop", "Hiện trên mái nhà"],
  ["sleep", "Ngủ khi tạm dừng"],
  ["effects", "Hiện nốt nhạc và chữ Z"],
] as const;
function PetSettings({ pet, edit }: { pet: Pet; edit: Edit }) {
  const animated = useLib((l) => l.animated);
  const still = useLib((l) => l.wallpaper === "still");
  return (
    <div className="pet-settings">
      <div className="pet-choice" role="group" aria-label="Chuyển động">
        <div className="pet-label">Chuyển động</div>
        {movements.map((m) => (
          <button
            key={m.id}
            aria-pressed={pet.motion === m.id}
            onClick={() => edit({ ...pet, motion: m.id })}
          >
            {m.name}
          </button>
        ))}
      </div>
      {!animated && (
        <small>Để xem chuyển động, hãy bật hiệu ứng trong Theme Studio.</small>
      )}
      <div className="pet-choice" role="group" aria-label="Kích thước">
        <div className="pet-label">Kích thước</div>
        {sizes.map((s) => (
          <button
            key={s.id}
            aria-pressed={pet.size === s.id}
            onClick={() => edit({ ...pet, size: s.id })}
          >
            {s.name}
          </button>
        ))}
      </div>
      {toggles.map(([key, label]) => (
        <label className="pet-switch" key={key}>
          <span>
            {label}
            {key === "rooftop" && still && (
              <small>Dùng hình nền thành phố để thấy mái nhà.</small>
            )}
          </span>
          <input
            role="switch"
            type="checkbox"
            checked={pet[key]}
            onChange={(e) => edit({ ...pet, [key]: e.currentTarget.checked })}
          />
        </label>
      ))}
    </div>
  );
}
export function PixelPet({
  close,
  universe,
  fitting,
}: {
  close: () => void;
  universe: () => void;
  fitting?: Species;
}) {
  const saved = usePet();
  const pet = fitting ? { ...saved, species: fitting } : saved;
  const [tab, select] = useState(0);
  const [unsaved, warn] = useState(false);
  const [previous, remember] = useState<Pet>();
  const look = lookOf(pet);
  function edit(next: Pet) {
    const current = usePet.getState();
    if (JSON.stringify(current) === JSON.stringify(next)) return;
    remember(current);
    warn(!savePet(next));
  }
  function update(change: Partial<Look>) {
    edit(changeLook(usePet.getState(), change, fitting));
  }
  function reset() {
    if (tab !== 2) update(defaultLook(pet.species));
    else
      edit({
        ...readPet(null),
        species: pet.species,
        universe: pet.universe,
        looks: pet.looks,
        seconds: pet.seconds,
      });
  }
  return (
    <Modal
      title={
        fitting ? findSpecies(fitting).name + " · Trang phục" : "Pixel Pet"
      }
      titleExtra={
        <>
          <span className="pet-free">Miễn phí</span>
          <button
            className="open-universe"
            title="Pet Universe"
            aria-label="Pet Universe"
            onClick={universe}
          >
            <Orbit size={16} />
            <span>Pet Universe</span>
          </button>
        </>
      }
      close={close}
      className="pet-dialog"
    >
      <div className="pet-layout">
        <div className="pet-left">
          <Preview pet={pet} />
          <Appearance key={pet.species} look={look} update={update} pet={pet} />
        </div>
        <div className="pet-right">
          {fitting ? (
            <Accessories look={look} update={update} />
          ) : (
            <>
              <div
                className="pet-tabs"
                role="group"
                aria-label="Tùy chỉnh Pixel Pet"
              >
                {tabs.map(([label, Icon], i) => (
                  <button
                    key={label}
                    aria-pressed={tab === i}
                    onClick={() => select(i)}
                  >
                    <Icon size={16} />
                    {label}
                  </button>
                ))}
              </div>
              {tab === 0 ? (
                <PetList pet={pet} edit={edit} />
              ) : tab === 1 ? (
                <Accessories look={look} update={update} />
              ) : (
                <PetSettings pet={pet} edit={edit} />
              )}
            </>
          )}
        </div>
      </div>
      {unsaved && (
        <p role="alert">
          Trình duyệt không cho lưu. Tùy chỉnh chỉ có hiệu lực trong tab này.
        </p>
      )}
      <div className="pet-end">
        <button
          className="pet-reset"
          title={
            tab === 2
              ? "Đặt lại cài đặt hiển thị"
              : "Đặt lại tên, màu và phụ kiện của " + look.name
          }
          onClick={reset}
        >
          <RotateCcw size={15} />
          Mặc định
        </button>
        {previous && (
          <button
            className="pet-undo"
            title="Hoàn tác"
            aria-label="Hoàn tác"
            onClick={() => {
              warn(!savePet(previous));
              remember(undefined);
            }}
          >
            <Undo2 size={16} />
          </button>
        )}
        <span>
          {species.length} thú cưng · {gear.length} phụ kiện
        </span>
        <button onClick={close} className="primary">
          <Check size={16} />
          Xong
        </button>
      </div>
    </Modal>
  );
}
