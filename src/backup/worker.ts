import initSqlJs from "sql.js";
import wasm from "sql.js/dist/sql-wasm.wasm?url";
import { readDatabase, writeDatabase } from "./sqlite";
import { isLocked, lock, unlockFile } from "./lock";
import type { Job } from "./database";

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    const SQL = await initSqlJs({
      locateFile: () => new URL(wasm, self.location.href).href,
    });
    if ("file" in data) {
      const raw = isLocked(data.file)
        ? await unlockFile(data.file, data.password ?? "")
        : data.file;
      self.postMessage({ value: readDatabase(SQL, raw) });
    } else {
      const file = writeDatabase(SQL, data);
      self.postMessage({
        value: data.password ? await lock(file, data.password) : file,
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    self.postMessage({
      error: /^(Tệp |Bản sao |Dữ liệu |Sai mật khẩu |Hãy )/u.test(message)
        ? message
        : "Không thể xử lý dữ liệu SQLite. Hãy kiểm tra tệp và thử lại.",
    });
  }
};
