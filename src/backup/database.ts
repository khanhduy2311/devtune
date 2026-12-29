import type { Backup } from "./sqlite";
import type { Snapshot } from "../sync/snapshot";

type Export = { library: Snapshot; pet?: Backup["pet"]; password?: string };
type Import = { file: Uint8Array; password?: string };
export type Job = Export | Import;
export function database(
  data: Export,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>>;
export function database(data: Import, signal?: AbortSignal): Promise<Backup>;
export function database(
  data: Job,
  signal?: AbortSignal,
): Promise<Backup | Uint8Array> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const worker = new Worker(new URL("./worker.ts", import.meta.url), {
      type: "module",
    });
    const cancel = () => {
      stop();
      reject(new DOMException("Đã hủy", "AbortError"));
    };
    const timeout = window.setTimeout(() => {
      stop();
      reject(new Error("Đọc dữ liệu quá lâu. Hãy kiểm tra tệp và thử lại."));
    }, 30000);
    function stop() {
      window.clearTimeout(timeout);
      signal?.removeEventListener("abort", cancel);
      worker.terminate();
    }
    signal?.addEventListener("abort", cancel, { once: true });
    worker.onerror = () => {
      stop();
      reject(new Error("Chưa tải được SQLite. Kiểm tra kết nối rồi thử lại."));
    };
    worker.onmessage = ({ data }) => {
      stop();
      if (data.error) reject(new Error(data.error));
      else resolve(data.value);
    };
    try {
      worker.postMessage(data);
    } catch (error) {
      stop();
      reject(error);
    }
  });
}
