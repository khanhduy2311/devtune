import { create } from "zustand";
import { savePet, usePet } from "../petStore";
import { edit, lib, toast } from "../store";
import { setMix, useAmbience } from "./ambience";
import { changeScene, timerAction, useBoard, useDeskClock } from "./state";
import { loadDesk, saveDesk, deskKey } from "./storage";
import {
  alias,
  applyCompanion,
  getCompanion,
  getStyle,
  maxPresets,
  nameSize,
  presetName,
  readPresets,
  templateByName,
  viewTitle,
  type WorkspacePreset,
} from "./presets";

const load = () => readPresets(loadDesk("presets"));
export const usePresets = create(() => ({ saved: load() }));
window.addEventListener("storage", (e) => {
  if (e.key === deskKey("presets") || !e.key)
    usePresets.setState({ saved: load() });
});
function persist(saved: WorkspacePreset[]) {
  if (!saveDesk("presets", saved)) return false;
  usePresets.setState({ saved });
  return true;
}
export function findPreset(name: string): WorkspacePreset | undefined {
  return (
    templateByName(name) ??
    usePresets.getState().saved.find((p) => alias(p.name) === alias(name))
  );
}
export function savePreset(label: string, replace = false) {
  const name = presetName(label);
  const { saved } = usePresets.getState();
  if (!name || name.length > nameSize)
    return "Nhập tên từ 1 đến " + nameSize + " ký tự.";
  const same = saved.find((p) => alias(p.name) === alias(name));
  if (templateByName(name) || (same && !replace))
    return "Tên này đã được dùng. Hãy chọn tên khác.";
  if (!same && saved.length >= maxPresets)
    return "Bạn đã lưu đủ " + maxPresets + " không gian.";
  const l = lib(),
    { timer } = useDeskClock.getState(),
    { mix, active } = useAmbience.getState();
  const preset = {
    name,
    scene: useBoard.getState().scene,
    flow: timer.flow,
    settings: timer.settings,
    mix,
    active,
    style: getStyle(l),
    pet: getCompanion(usePet.getState()),
    view: l.view,
  };
  if (!persist([preset, ...saved.filter((p) => p !== same)]))
    return "Chưa lưu được trên máy.";
  return "";
}
export function renamePreset(preset: WorkspacePreset, label: string) {
  const name = presetName(label);
  if (!name || name.length > nameSize) return "Tên chưa hợp lệ.";
  const other = findPreset(name);
  if (other && other !== preset) return "Tên đã được dùng.";
  if (
    !persist(
      usePresets
        .getState()
        .saved.map((p) => (p === preset ? { ...p, name } : p)),
    )
  )
    return "Chưa lưu được trên máy.";
  return "";
}
export function forgetPreset(p: WorkspacePreset) {
  return persist(usePresets.getState().saved.filter((v) => v !== p));
}
export function applyPreset(p: WorkspacePreset) {
  const info = [p.name];
  const valid = p.view && viewTitle(lib(), p.view);
  if (p.view && !valid) info.push("Playlist cũ đã bị xóa");
  edit({ ...p.style, ...(valid ? { view: p.view } : {}) });
  changeScene(p.scene);
  if (p.pet && !savePet(applyCompanion(usePet.getState(), p.pet)))
    info.push("Chưa lưu được pet");
  if (useDeskClock.getState().timer.status === "idle") {
    timerAction({ type: "settings", settings: p.settings });
    timerAction(p.flow ? { type: "flow" } : { type: "phase", phase: "work" });
  } else info.push("Giữ đồng hồ đang dùng");
  setMix(p.mix, p.active);
  toast(info.join(" · "));
}
