import { useEffect, useState } from "react";
import { Check, Maximize2, RotateCcw, Pipette } from "lucide-react";
import { Modal } from "./ui";
import { edit, useLib, usePlayer } from "./store";
import {
  accentText,
  rawAccent,
  palette,
  palettes,
  isHex,
  maxGlass,
} from "./theme";
import { LiveScene, SceneSettings } from "./Wallpaper";
import { WaveOptions, WaveCanvas } from "./Waveform";

function ColorPicker() {
  const color = useLib(rawAccent);
  const preset = useLib((l) => l.theme);
  const [value, setValue] = useState(color);
  useEffect(() => setValue(color), [color, preset]);
  const valid = isHex(value);
  function choose(input: string) {
    const hex = input.startsWith("#") ? input : "#" + input;
    setValue(hex);
    if (isHex(hex)) edit({ accent: hex.toLowerCase() });
  }
  return (
    <div className="studio-color">
      <label htmlFor="studio-hex">Màu nhấn</label>
      <div className="hex-control">
        <label
          style={{ backgroundColor: color, color: "var(--on-paint)" }}
          title="Chọn màu"
        >
          <Pipette size={15} />
          <input
            type="color"
            aria-label="Chọn màu"
            value={color}
            onChange={(e) => choose(e.target.value)}
          />
        </label>
        <input
          id="studio-hex"
          aria-label="Mã màu HEX"
          type="text"
          spellCheck={false}
          maxLength={7}
          value={value}
          autoComplete="off"
          aria-invalid={!valid}
          onChange={(e) => choose(e.target.value.trim())}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          onBlur={() => setValue(color)}
        />
      </div>
      {!valid && <small role="status">Nhập 6 chữ số HEX.</small>}
    </div>
  );
}

export function ThemeStudio({
  close,
  room,
}: {
  close: () => void;
  room: () => void;
}) {
  const l = useLib();
  const current = usePlayer((p) => p.current);
  const name = palette(l.theme).name;
  const [scenes, setScenes] = useState(false);
  const cover = l.lists.find((p) => p.id === l.view)?.cover ?? 0;
  return (
    <Modal title="Theme Studio" className="studio-dialog" close={close}>
      <div className="studio-layout">
        <div className="studio-left">
          <div className="studio-preview">
            <LiveScene room={false} cover={cover} />
            <div className="studio-caption">
              <small>~/devtune</small>
              <strong>
                {name}
                <span>_</span>
              </strong>
            </div>
            <button
              type="button"
              className="studio-room"
              title="Toàn màn hình"
              aria-label="Toàn màn hình"
              onClick={() => {
                close();
                room();
              }}
            >
              <Maximize2 size={16} />
            </button>
            <div className="studio-track">
              <span>{l.tracks[current]?.title || "DevTune"}</span>
              <WaveCanvas mode={l.waveStyle} />
            </div>
          </div>
          <div
            className="studio-tabs"
            role="group"
            aria-label="Tùy chỉnh giao diện"
          >
            <button aria-pressed={!scenes} onClick={() => setScenes(false)}>
              Bảng màu
            </button>
            <button aria-pressed={scenes} onClick={() => setScenes(true)}>
              Nền & sóng
            </button>
          </div>
          <div className="studio-adjust">
            <ColorPicker />
            <label className="studio-range">
              Độ trong suốt <output>{l.glass || 0}%</output>
              <input
                type="range"
                aria-label="Độ trong suốt"
                value={l.glass || 0}
                max={maxGlass}
                onChange={(e) => edit({ glass: e.target.valueAsNumber })}
              />
            </label>
            <div className="studio-font" role="group" aria-label="Phông chữ">
              <span>Phông chữ</span>
              <button
                aria-pressed={l.mono}
                onClick={() => edit({ mono: true })}
              >
                JetBrains Mono
              </button>
              <button
                aria-pressed={!l.mono}
                onClick={() => edit({ mono: false })}
              >
                Inter
              </button>
            </div>
            {accentText(l) !== rawAccent(l).toLowerCase() && (
              <small>Chữ dùng tông sáng hơn để dễ đọc.</small>
            )}
          </div>
        </div>
        <div className="studio-right">
          {!scenes ? (
            <div className="studio-presets" role="group" aria-label="Bảng màu">
              {palettes.map((p, i) => (
                <button
                  key={p.name}
                  aria-pressed={l.theme === i}
                  onClick={() => edit({ theme: i, accent: "" })}
                  title={p.name}
                >
                  <span className="swatches" style={{ background: p.bg }}>
                    {[p.accent, p.left, p.right].map((c) => (
                      <i key={c} style={{ background: c }} />
                    ))}
                    {l.theme === i && <Check size={14} />}
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
          ) : (
            <div className="studio-scenes">
              <SceneSettings />
              <WaveOptions />
              <label className="option">
                Hiệu ứng chuyển động
                <input
                  type="checkbox"
                  checked={l.animated}
                  onChange={() => edit({ animated: !l.animated })}
                />
              </label>
            </div>
          )}
        </div>
      </div>
      <div className="studio-end">
        <button
          onClick={() =>
            edit({
              theme: 0,
              accent: "",
              glass: 0,
              mono: true,
              waveStyle: "bars",
              wallpaper: "neon",
              animated: true,
            })
          }
        >
          <RotateCcw size={14} />
          Mặc định
        </button>
        <button className="primary" onClick={close}>
          <Check size={16} />
          Xong
        </button>
      </div>
    </Modal>
  );
}
