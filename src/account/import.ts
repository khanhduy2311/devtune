import { importPlaylist, openOnline } from "./library";
import { edit, lib, queueMetadata, toast } from "../store";
import type { Track } from "../model";

export function saveList(
  name: string,
  tracks: Track[],
  navigate: (id: string) => void,
  likes = false,
) {
  const id = crypto.randomUUID?.() ?? "list-" + Date.now();
  edit(importPlaylist(lib(), name, tracks, id, likes));
  navigate(id);
  queueMetadata(lib().lists.find((p) => p.id === id)!.ids);
  toast("Đã lưu " + tracks.length + " bài vào playlist của bạn.");
}
export function viewList(
  source: string,
  name: string,
  batch: Track[],
  navigate: (id: string) => void,
  skipped: number,
) {
  const changes = openOnline(lib(), source, name, batch);
  edit(changes);
  navigate(changes.view);
  if (skipped)
    toast("Đã bỏ qua " + skipped + " mục trùng hoặc không thể nhúng.");
}
