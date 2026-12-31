import { maxMinutes, type FocusOptions } from "./focus.ts";
import { norm, type Track } from "./model.ts";

export { themeNames } from "./theme.ts";
export const commandHelp = [
  ["focus", "Mở phòng tập trung, việc và ghi chú"],
  ["focus 25m", "Xếp nhạc cho 25 phút tập trung"],
  ["play", "Phát một bài hoặc playlist"],
  ["repeat 3", "Đặt 3 lượt cho bài hiện tại"],
  ["theme cyberpunk", "Đổi giao diện"],
  ["studio", "Mở Theme Studio"],
  ["mode coding", "Vào không gian Deep Coding"],
  ["workspace", "Chọn không gian đã lưu"],
  ["workspace save midnight", "Lưu không gian hiện tại"],
  ["ambient rain 60", "Bật âm nền mưa 60%"],
  ["ambient off", "Tắt âm nền"],
  ["flowtime", "Đếm từ 0 theo nhịp làm việc"],
  ["garden", "Mở vườn Pixel Garden"],
  ["journal", "Viết nhật ký làm việc"],
  ["stats", "Xem thống kê Focus"],
  ["analytics", "Xem thống kê nghe nhạc"],
  ["smart", "Tạo Smart Playlist"],
  ["universe", "Mở Pet Universe"],
  ["pet", "Tùy chỉnh Pixel Pet"],
  ["youtube", "Thư viện YouTube"],
  ["backup", "Sao lưu và khôi phục SQLite"],
  ["volume 65", "Âm lượng từ 0 đến 100"],
  ["shuffle", "Phát trộn một playlist"],
  ["sleep 30m", "Hẹn giờ tạm dừng"],
  ["wallpaper rain", "Đổi hình nền động"],
  ["room", "Mở hoặc đóng chế độ toàn màn hình"],
  ["wave ribbon", "Đổi kiểu sóng âm"],
  ["sync", "Đồng bộ giữa các thiết bị"],
  ["next", "Bài tiếp theo"],
  ["prev", "Bài trước"],
  ["pause", "Tạm dừng"],
  ["focus stop", "Kết thúc phiên Focus"],
  ["sleep off", "Tắt hẹn giờ"],
  ["help", "Tất cả lệnh"],
] as const;
const split = (value: string) => value.trim().replace(/^[>/:]\s*/, "");
export function readCommand(value: string) {
  const text = split(value);
  const part = text.split(/\s+/)[0];
  const name = part.toLowerCase();
  const arg = text.slice(part.length).trim();
  const explicit = /^[>/:]/.test(value.trim());
  return {
    name,
    arg,
    explicit,
    known: commandHelp.some(([cmd]) => cmd.split(" ")[0] === name),
  };
}
export function durationSeconds(value: string, unit = "m") {
  const hit = value
    .trim()
    .toLowerCase()
    .match(/^(\d{1,5})(s|m|h)?$/);
  if (!hit) return 0;
  const n = Number(hit[1]),
    u = hit[2] || unit;
  return n * (u === "h" ? 3600 : u === "m" ? 60 : 1);
}
export function cleanName(value: string) {
  return norm(
    value
      .trim()
      .replace(/^["'](.*)["']$/, "$1")
      .trim(),
  );
}
export function findTrack(tracks: Track[], value: string) {
  const q = cleanName(value);
  if (!q) return;
  return (
    tracks.find((t) => norm(t.title) === q) ??
    tracks.find((t) => norm(t.title).includes(q)) ??
    tracks.find((t) => norm(t.author).includes(q))
  );
}

export function parseFocus(
  value: string,
  items: Track[],
): FocusOptions | string {
  const flags = value
    .trim()
    .match(
      /^([0-9]+[mh]?)(?:\s+(--no-repeat|--max\s+[12]))?(?:\s+--end\s+(.+))?$/i,
    );
  if (!flags) return 'Thử focus 25m --max 2 --end "Vết Mưa"';
  const minutes = durationSeconds(flags[1]) / 60;
  if (minutes < 1 || minutes > maxMinutes)
    return "Chọn từ 1 đến " + maxMinutes + " phút.";
  const song = flags[3] ? findTrack(items, flags[3]) : undefined;
  if (flags[3] && !song) return "Không thấy bài kết trong playlist này.";
  return {
    minutes,
    twice: !flags[2] || flags[2].endsWith("2"),
    last: song?.id || "",
  };
}
