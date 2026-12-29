import { fileLimit } from "../backup/sqlite.ts";

// The caller authenticates the entire payload before attempting decompression.
// Limit output even for a valid shared code and an unusually compressible file.
async function through(
  bytes: Uint8Array,
  codec: CompressionStream | DecompressionStream,
) {
  const reader = new Blob([new Uint8Array(bytes)])
    .stream()
    .pipeThrough(codec)
    .getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > fileLimit) {
        await reader.cancel();
        throw new Error("Thư viện vượt giới hạn 16 MB.");
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let start = 0;
  for (const part of parts) {
    result.set(part, start);
    start += part.length;
  }
  return result;
}
export const compress = (bytes: Uint8Array) =>
  through(bytes, new CompressionStream("gzip"));
export const expand = (bytes: Uint8Array) =>
  through(bytes, new DecompressionStream("gzip"));
