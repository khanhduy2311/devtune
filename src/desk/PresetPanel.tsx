import { useState } from "react";
import {
  Save,
  Check,
  X,
  Pencil,
  Trash2,
  RefreshCw,
  Headphones,
  AudioLines,
  Timer,
} from "lucide-react";
import { lib, toast, useLib } from "../store";
import { lookOf, readPet } from "../pet";
import { getIds } from "../model";
import { start } from "../playback";
import { palettes } from "../theme";
import { styleVar } from "../ui";
import { ScenePreview } from "./Thumbnail";
import { scenes } from "./board";
import { useBoard } from "./state";
import { channels, sounds } from "./mix";
import {
  templates,
  viewTitle,
  nameSize,
  type WorkspacePreset,
} from "./presets";
import {
  usePresets,
  applyPreset,
  savePreset,
  renamePreset,
  forgetPreset,
} from "./workspaces";
import { hideTool } from "./tools";

type Edit = { id: "delete" | "rename" | "replace"; preset: WorkspacePreset };
function minutes(p: WorkspacePreset) {
  return p.flow
    ? "Flowtime"
    : p.settings.work + " / " + p.settings.short + " phút";
}
function soundsOf(p: WorkspacePreset) {
  return p.active
    ? sounds
        .filter((k) => p.mix[k])
        .map((k) => channels[k])
        .join(" + ")
    : "Tắt âm nền";
}
export function PresetPanel() {
  const { saved } = usePresets();
  const l = useLib();
  const scene = useBoard((s) => s.scene);
  const [name, write] = useState("");
  const [action, choose] = useState<Edit>();
  const [rename, change] = useState("");
  const [notice, report] = useState("");
  const [play, playOnUse] = useState(false);
  const [feedback, message] = useState("");
  function perform(p: WorkspacePreset) {
    const source = p.view;
    applyPreset(p);
    if (play && source && getIds(lib(), source).length) start(source);
    hideTool();
  }
  function manage(act?: Edit) {
    choose(act);
    report("");
    message("");
    change(act?.preset.name || "");
  }
  function commit() {
    if (!action) return;
    const { preset: p, id } = action;
    const result =
      id === "delete"
        ? forgetPreset(p)
          ? ""
          : "Xóa chưa thành công."
        : id === "rename"
          ? renamePreset(p, rename)
          : savePreset(p.name, true);
    if (result) {
      report(result);
      return;
    }
    manage();
  }
  return (
    <div className="dt-stack">
      <div className="ds-copy">
        <p>
          Áp dụng một mẫu để đổi cảnh, màu, âm nền và đồng hồ. Phiên đang chạy
          hoặc tạm dừng luôn được giữ lại.
        </p>
      </div>
      <div className="dt-template-grid">
        {templates.map((p) => (
          <button
            key={p.mode}
            className="dt-template"
            style={styleVar("swatch", palettes[p.style.theme].accent)}
            title={p.name + " · " + minutes(p) + " · " + soundsOf(p)}
            onClick={() => perform(p)}
          >
            <ScenePreview scene={p.scene} />
            <span>
              <b>{p.name}</b>
              <small>
                <Timer size={13} />
                {minutes(p)}
              </small>
              <small>
                <AudioLines size={13} />
                {soundsOf(p)}
              </small>
            </span>
          </button>
        ))}
      </div>
      <div className="ds-stack-sm">
        <div className="ds-split">
          <b>Bộ mẫu của bạn</b>
          <small>Trên máy này</small>
        </div>
        <p className="ds-note">
          Lưu cả playlist đang chọn và Pixel Pet. Hiện tại · {scenes[scene]} ·{" "}
          {viewTitle(l, l.view)}
        </p>
        <form
          className="ds-row"
          onSubmit={(e) => {
            e.preventDefault();
            const error = savePreset(name);
            message(error);
            if (!error) {
              write("");
              manage();
              toast("Đã lưu " + name);
            }
          }}
        >
          <input
            className="ds-input"
            aria-label="Tên bộ mẫu"
            placeholder="Tên bộ mẫu mới…"
            value={name}
            maxLength={nameSize}
            onChange={(e) => {
              write(e.target.value);
              message("");
            }}
          />
          <button
            type="submit"
            className="ds-btn ds-main"
            disabled={!name.trim()}
          >
            <Save size={16} />
            Lưu mẫu
          </button>
        </form>
        {feedback && (
          <p role="alert" className="ds-alert">
            {feedback}
          </p>
        )}
      </div>
      {saved.length > 0 && (
        <div className="ds-stack-sm">
          <label className="dt-preset-play">
            <input
              type="checkbox"
              checked={play}
              onChange={(e) => playOnUse(e.target.checked)}
            />
            <Headphones size={16} />
            Phát playlist khi dùng mẫu đã lưu
          </label>
          {saved.map((p) => {
            const title = viewTitle(l, p.view!);
            const selected = action?.preset === p;
            return (
              <div className="dt-saved-preset" key={p.name}>
                <div className="ds-row">
                  <button
                    className="dt-preset-load"
                    aria-label={"Áp dụng " + p.name}
                    title={[
                      scenes[p.scene],
                      title || "Playlist đã xóa",
                      minutes(p),
                      soundsOf(p),
                      lookOf(readPet(p.pet)).name,
                    ].join(" · ")}
                    onClick={() => perform(p)}
                  >
                    <ScenePreview scene={p.scene} />
                    <span>
                      <b>{p.name}</b>
                      <small>
                        {title || "Playlist đã xóa"} · {minutes(p)}
                      </small>
                    </span>
                  </button>
                  <button
                    className="ds-btn ds-icon"
                    title="Đổi tên"
                    aria-label={"Đổi tên " + p.name}
                    onClick={() => manage({ id: "rename", preset: p })}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="ds-btn ds-icon"
                    title="Cập nhật theo phòng hiện tại"
                    aria-label={"Cập nhật " + p.name}
                    onClick={() => manage({ id: "replace", preset: p })}
                  >
                    <RefreshCw size={15} />
                  </button>
                  <button
                    className="ds-btn ds-icon"
                    title="Xóa mẫu"
                    aria-label={"Xóa " + p.name}
                    onClick={() => manage({ id: "delete", preset: p })}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {selected && (
                  <form
                    className="ds-row dt-edit-preset"
                    onSubmit={(e) => {
                      e.preventDefault();
                      commit();
                    }}
                  >
                    {action.id === "rename" ? (
                      <input
                        className="ds-input"
                        aria-label="Tên mới"
                        maxLength={nameSize}
                        value={rename}
                        onChange={(e) => change(e.target.value)}
                      />
                    ) : (
                      <span>
                        {action.id === "delete"
                          ? "Xóa bộ mẫu này?"
                          : "Thay bằng cài đặt hiện tại?"}
                      </span>
                    )}
                    <button
                      type="button"
                      className="ds-btn ds-icon"
                      aria-label="Hủy"
                      onClick={() => manage()}
                    >
                      <X size={16} />
                    </button>
                    <button
                      className="ds-btn ds-main ds-icon"
                      aria-label="Xác nhận"
                    >
                      <Check size={16} />
                    </button>
                  </form>
                )}
                {selected && notice && (
                  <p role="alert" className="ds-alert">
                    {notice}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
