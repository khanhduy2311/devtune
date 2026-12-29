// DVTNSQL1 fixes the KDF, salt, nonce and tag lengths. Authenticate the
// complete header as well as the SQLite payload. The password is never stored.
const marker = new TextEncoder().encode("DVTNSQL1");
const headerLength = marker.length + 16 + 12;

export function isLocked(data: Uint8Array) {
  return marker.every((v, i) => data[i] === v);
}

async function settings(password: string, header: Uint8Array<ArrayBuffer>) {
  if (!crypto.subtle)
    throw new Error("Hãy dùng HTTPS để mở bản sao có mật khẩu.");
  if (!password) throw new Error("Hãy nhập mật khẩu bản sao.");
  const base = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  const key = await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: header.slice(marker.length, marker.length + 16),
      iterations: 600000,
      hash: "SHA-256",
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  return {
    key,
    params: { name: "AES-GCM", iv: header.slice(-12), additionalData: header },
  };
}
export async function lock(file: Uint8Array, password: string) {
  const header = crypto.getRandomValues(new Uint8Array(headerLength));
  header.set(marker);
  const { key, params } = await settings(password, header);
  const cipher = await crypto.subtle.encrypt(params, key, new Uint8Array(file));
  const bytes = new Uint8Array(header.length + cipher.byteLength);
  bytes.set(header);
  bytes.set(new Uint8Array(cipher), header.length);
  return bytes;
}
export async function unlockFile(file: Uint8Array, password: string) {
  if (!isLocked(file) || file.length < headerLength + 16)
    throw new Error("Tệp mã hóa đã bị hỏng hoặc không đúng định dạng.");
  const { key, params } = await settings(password, file.slice(0, headerLength));
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(params, key, file.slice(headerLength)),
    );
  } catch {
    throw new Error("Sai mật khẩu hoặc tệp đã bị thay đổi.");
  }
}
