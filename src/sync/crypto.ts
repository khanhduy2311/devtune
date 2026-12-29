import { compress, expand } from "./compression.ts";

// The capability for the server and the key for the snapshot are separate
// outputs from HKDF. Only the pairing code can derive both.
const encoder = new TextEncoder(),
  decoder = new TextDecoder();
const context = encoder.encode("devtune/sync/v1");
const to64 = (bytes: Uint8Array) => {
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(raw)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
};
const from64 = (value: string) =>
  Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), (x) =>
    x.charCodeAt(0),
  );
export function newCode() {
  return "dt1." + to64(crypto.getRandomValues(new Uint8Array(32)));
}
export function pairingCode(input: string) {
  const value = input.trim().split("#pair=").at(-1) ?? "";
  if (!/^dt1\.[a-zA-Z0-9_-]{43}$/.test(value)) return "";
  return to64(from64(value.slice(4))) === value.slice(4) ? value : "";
}
export async function unlock(input: string) {
  const code = pairingCode(input);
  if (!code) throw new Error("Mã ghép thiết bị không hợp lệ.");
  const secret = await crypto.subtle.importKey(
    "raw",
    from64(code.slice(4)),
    "HKDF",
    false,
    ["deriveBits", "deriveKey"],
  );
  const params = { name: "HKDF", salt: context, hash: "SHA-256" };
  const key = await crypto.subtle.deriveKey(
    { ...params, info: encoder.encode("library") },
    secret,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const proof = to64(
    new Uint8Array(
      await crypto.subtle.deriveBits(
        { ...params, info: encoder.encode("access") },
        secret,
        256,
      ),
    ),
  );
  return {
    proof,
    async seal(snapshot: unknown, limit = 384 * 1024) {
      const payload =
        snapshot instanceof Uint8Array
          ? await compress(snapshot)
          : encoder.encode(JSON.stringify(snapshot));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: context },
        key,
        payload,
      );
      const combined = new Uint8Array(iv.length + cipher.byteLength);
      combined.set(iv);
      combined.set(new Uint8Array(cipher), iv.length);
      const box = to64(combined);
      if (box.length > limit)
        throw new Error(
          "Thư viện quá lớn để đồng bộ. Dữ liệu trên máy vẫn được giữ.",
        );
      return box;
    },
    async open(box: string) {
      try {
        const bytes = from64(box);
        const plain = await crypto.subtle.decrypt(
          { name: "AES-GCM", iv: bytes.slice(0, 12), additionalData: context },
          key,
          bytes.slice(12),
        );
        const bytesOut = new Uint8Array(plain);
        // Existing accounts and guest pairing use JSON. Compressed SQLite
        // snapshots can be identified unambiguously after authentication.
        if (bytesOut[0] === 0x1f && bytesOut[1] === 0x8b)
          return await expand(bytesOut);
        return JSON.parse(decoder.decode(plain)) as unknown;
      } catch {
        throw new Error(
          "Không xác minh được bản đồng bộ. Dữ liệu trên máy vẫn được giữ.",
        );
      }
    },
  };
}
