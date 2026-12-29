import { importPlaylist, openOnline } from "./library";
import { edit, lib, patch, state, queueMetadata, toast } from "../store";
import { getIds } from "../model";
import type { Track } from "../model";

function selectFirst(source: string) {
  const { token, playing, focus, time } = state();
  if (token || playing || focus || time) return;
  const queue = getIds(lib(), source);
  if (queue.length)
    patch({
      source,
      current: queue[0],
      queue,
      random: false,
      round: 1,
      token: 0,
    });
}

export function saveList(
  name: string,
  tracks: Track[],
  navigate: (id: string) => void,
  likes = false,
) {
  const id = crypto.randomUUID?.() ?? "list-" + Date.now();
  edit(importPlaylist(lib(), name, tracks, id, likes));
  navigate(id);
  selectFirst(id);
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
  selectFirst(changes.view);
  if (skipped)
    toast("Đã bỏ qua " + skipped + " mục trùng hoặc không thể nhúng.");
}
