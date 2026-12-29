import { useState } from "react";
import { Check, LockKeyhole } from "lucide-react";
import { Modal } from "./ui";
import { usePlayer } from "./store";
import { PixelCat } from "./PixelCat";
import { gear, coats, milestone, petTime } from "./pet";
import { usePet, dressPet } from "./petStore";
import "./pet.css";

function useAwake() {
  return usePlayer((p) => p.playing && !p.loading && !p.waiting);
}
export function PetButton({ open }: { open: () => void }) {
  const show = usePet((p) => p.show);
  const name = usePet((p) => p.name);
  const coat = usePet((p) => p.coat);
  const item = usePet((p) => p.item);
  const awake = useAwake();
  return show ? (
    <button
      className="pet-button"
      title={name + " · Pixel Pet"}
      aria-label={"Pixel Pet · " + name}
      onClick={open}
    >
      <PixelCat coat={coat} item={item} awake={awake} />
    </button>
  ) : null;
}

export function PixelPet({ close }: { close: () => void }) {
  const pet = usePet();
  const awake = useAwake();
  const [name, setName] = useState(pet.name);
  const { next, progress } = milestone(pet.seconds);
  return (
    <Modal title="Pixel Pet" close={close} className="pet-dialog">
      <div className="pet-stage">
        <PixelCat coat={pet.coat} item={pet.item} awake={awake} />
        <div className="pet-caption">
          <strong>{name.trim() || pet.name}</strong>
          <span>{awake ? "Đang nghe cùng bạn" : "Đang ngủ"}</span>
        </div>
      </div>
      <div className="pet-options">
        <label>
          Tên mèo
          <input
            aria-label="Tên mèo"
            value={name}
            maxLength={18}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => {
              const label = name.trim() || pet.name;
              setName(label);
              dressPet({ name: label });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />
        </label>
        <div>
          <span>Màu lông</span>
          <div className="pet-coats" role="group" aria-label="Màu lông">
            {coats.map((c, i) => (
              <button
                key={c.name}
                title={c.name}
                aria-label={c.name}
                aria-pressed={i === pet.coat}
                style={{ backgroundColor: c.fur }}
                onClick={() => dressPet({ coat: i })}
              >
                {i === pet.coat && <Check size={14} />}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="pet-stat">
        <h3>Phụ kiện</h3>
        <span>{petTime(pet.seconds)} đã nghe</span>
      </div>
      <div className="pet-outfits" role="group" aria-label="Phụ kiện">
        {gear.map((g) => {
          const locked = g.after > pet.seconds;
          return (
            <button
              key={g.id}
              disabled={locked}
              aria-pressed={pet.item === g.id}
              aria-label={
                g.name + (locked ? " · Mở sau " + petTime(g.after) : "")
              }
              title={locked ? "Mở sau " + petTime(g.after) : g.name}
              onClick={() => dressPet({ item: g.id })}
            >
              <PixelCat coat={pet.coat} item={g.id} awake detail={false} />
              <span>{g.name}</span>
              {locked && (
                <small>
                  <LockKeyhole size={12} />
                  {petTime(g.after)}
                </small>
              )}
              {!locked && (
                <small>{pet.item === g.id ? "Đang đeo" : "Có sẵn"}</small>
              )}
            </button>
          );
        })}
      </div>
      <div className="pet-progress">
        <progress value={progress} max={1} aria-label="Tiến độ mở phụ kiện" />
        {next ? (
          <span>
            Còn <b>{petTime(next.after - pet.seconds)}</b> để mở {next.name}
          </span>
        ) : (
          <span>Đã mở tất cả phụ kiện</span>
        )}
        <p>
          Chỉ tính thời gian nghe nhạc mẫu và tệp từ máy trên trình duyệt này.
          Mèo vẫn nhún nhảy khi phát YouTube.
        </p>
      </div>
      <label className="option">
        Hiện trên thanh phát
        <input
          type="checkbox"
          checked={pet.show}
          onChange={() => dressPet({ show: !pet.show })}
        />
      </label>
    </Modal>
  );
}
