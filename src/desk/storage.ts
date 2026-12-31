import { storageKey } from "../account/session";
import { toast } from "../store";

export function deskKey(name: string) {
  return storageKey("devtune-desk-" + name + "-v1");
}
export function loadDesk(name: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(deskKey(name)) ?? "null");
  } catch {
    return null;
  }
}
let warned = false;
export function saveDesk(name: string, value: unknown) {
  try {
    localStorage.setItem(deskKey(name), JSON.stringify(value));
    warned = false;
    return true;
  } catch {
    if (!warned)
      toast(
        "Chưa lưu được thay đổi trên thiết bị. Hãy kiểm tra bộ nhớ trình duyệt.",
      );
    warned = true;
    return false;
  }
}
