import { useEffect, useRef, useState } from "react";
import {
  Droplets,
  Flower2,
  Moon,
  Sun,
  Sunset,
  Check,
  Sprout,
} from "lucide-react";
import { ActivePet } from "../PixelPet";
import { usePet } from "../petStore";
import { lookOf } from "../pet";
import { styleVar } from "../ui";
import { useDeskClock } from "./state";
import { deskKey, loadDesk, saveDesk } from "./storage";
import { paintGarden, gardenWidth, gardenHeight } from "./landscape";
import { Plant } from "./Plant";
import {
  readGarden,
  seeds,
  varieties,
  skies,
  pottery,
  growth,
  allSessions,
  growGarden,
  bloomsAfter,
  type Sky,
  type Pot,
  type GardenData,
} from "./garden";

const light = { day: Sun, sunset: Sunset, night: Moon };
const glaze = {
  clay: "#ed8957",
  sky: "#79c8ff",
  rose: "#f78caa",
  lilac: "#c098fc",
};
const stages = ["Mới nảy mầm", "Đang lớn", "Sắp nở", "Trưởng thành"];
function Landscape({ sky }: { sky: Sky }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (ctx) paintGarden(ctx, sky);
  }, [sky]);
  return (
    <canvas ref={ref} aria-hidden width={gardenWidth} height={gardenHeight} />
  );
}
const load = () => readGarden(loadDesk("garden"));
export function Garden() {
  const total = useDeskClock(
    (s) => s.timer.gardenOffset + allSessions(s.timer.progress),
  );
  const [data, update] = useState(load);
  const [current, select] = useState(2);
  const [drops, water] = useState(0);
  const [notice, announce] = useState("");
  const friend = usePet(),
    p = data.plots[current];
  const stage = growth(p, total);
  const flowers = seeds.reduce(
    (count, kind) => count + (data.harvest[kind] || 0),
    0,
  );
  useEffect(() => {
    function read(event: StorageEvent) {
      if (!event.key || event.key === deskKey("garden")) update(load());
    }
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => announce(""), 2500);
    return () => clearTimeout(timeout);
  }, [notice]);
  function save(next: GardenData) {
    if (saveDesk("garden", next)) {
      update(next);
      return true;
    }
    announce("Bộ nhớ đầy. Chưa lưu được thay đổi.");
    return false;
  }
  function edit(action: Parameters<typeof growGarden>[3]) {
    if (
      save(growGarden(data, current, total, action)) &&
      action.type === "harvest"
    )
      announce(
        "Đã thu hoạch " + varieties[p.seed].toLowerCase() + " và gieo mầm mới.",
      );
  }
  return (
    <div className="dt-stack">
      <div className="ds-split">
        <div
          className="ds-switch"
          role="group"
          aria-label="Ánh sáng trong vườn"
        >
          {(Object.keys(skies) as Sky[]).map((id) => {
            const Icon = light[id];
            return (
              <button
                key={id}
                title={skies[id]}
                aria-label={skies[id]}
                aria-pressed={id === data.sky}
                onClick={() => save({ ...data, sky: id })}
              >
                <Icon size={16} />
              </button>
            );
          })}
        </div>
        <div className="dt-crop">
          <Flower2 size={16} />
          {flowers} đã thu hoạch
        </div>
      </div>
      <div className="dt-garden" data-sky={data.sky}>
        <Landscape sky={data.sky} />
        <div className="dt-pollen" aria-hidden>
          {Array.from({ length: 20 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 37 + 3) % 97) + "%",
                top: ((i * 17 + 3) % 70) + "%",
                animationDelay: i * -0.83 + "s",
              }}
            />
          ))}
        </div>
        {data.plots.map((plot, i) => {
          const level = growth(plot, total);
          return (
            <button
              key={i}
              className="dt-plot"
              aria-pressed={current === i}
              title={varieties[plot.seed] + " · " + stages[level]}
              aria-label={
                "Chậu " +
                (i + 1) +
                " · " +
                varieties[plot.seed] +
                " · " +
                stages[level]
              }
              style={{ left: 13 + i * 18.5 + "%" }}
              onClick={() => {
                select(i);
                water(0);
                announce("");
              }}
            >
              <Plant seed={plot.seed} pot={plot.pot} stage={level} />
              {drops > 0 && current === i && (
                <span key={drops} className="dt-water" aria-hidden>
                  {Array.from({ length: 16 }, (_, j) => (
                    <i
                      key={j}
                      style={{
                        left: ((j * 17) % 80) + 10 + "%",
                        animationDelay: (j % 7) * 0.1 + "s",
                      }}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
        {friend.show && (
          <div className="dt-gardener" title={lookOf(friend).name}>
            <ActivePet pet={{ ...friend, sleep: false }} />
          </div>
        )}
      </div>
      <div className="ds-split dt-growth">
        <div>
          <b>{varieties[p.seed]}</b>
          <small>
            Chậu {current + 1} · {stages[stage]} · {stage}/{bloomsAfter} phiên
          </small>
        </div>
        {stage === bloomsAfter ? (
          <button
            className="ds-btn ds-main"
            onClick={() => edit({ type: "harvest" })}
          >
            <Sprout size={16} />
            Thu hoạch
          </button>
        ) : (
          <button
            className="ds-btn"
            onClick={() => {
              water(drops + 1);
              announce("Đã tưới mầm cây. Hoàn thành phiên để cây lớn.");
            }}
          >
            <Droplets size={16} />
            Tưới cây
          </button>
        )}
      </div>
      <div className="dt-seeds" role="group" aria-label="Đổi giống cây">
        {seeds.map((seed) => (
          <button
            key={seed}
            aria-pressed={p.seed === seed}
            title={
              varieties[seed] + " · Đã thu hoạch " + (data.harvest[seed] ?? 0)
            }
            onClick={() => edit({ type: "seed", seed })}
          >
            <Plant seed={seed} preview />
            <span>{varieties[seed]}</span>
          </button>
        ))}
      </div>
      <div className="ds-row dt-pottery" role="group" aria-label="Màu chậu">
        <small>Màu chậu</small>
        {(Object.keys(pottery) as Pot[]).map((pot) => (
          <button
            key={pot}
            aria-label={pottery[pot]}
            title={pottery[pot]}
            aria-pressed={p.pot === pot}
            style={styleVar("pot", glaze[pot])}
            onClick={() => edit({ type: "pot", pot })}
          >
            {p.pot === pot && <Check size={14} />}
          </button>
        ))}
      </div>
      <p className="ds-note" role="status">
        {notice ||
          "Mỗi phiên hoàn tất giúp cả vườn lớn thêm một bước. Sau 3 phiên, thu hoạch để gieo lại chậu đó. Đổi giống và màu chậu luôn miễn phí."}
      </p>
    </div>
  );
}
