// Store user-selected audio locally. Only the small track records go into localStorage.
import type { Track } from "./model";
import { storageKey } from "./account/session";

const storeName = "files";
function access<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(storageKey("devtune-audio"), 1);
    open.onupgradeneeded = () => open.result.createObjectStore(storeName);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction(storeName, mode);
        const request = operation(tx.objectStore(storeName));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      } finally {
        db.close();
      }
    };
  });
}

export const readFile = (id: string) =>
  access<Blob | undefined>("readonly", (store) => store.get(id));
export const deleteFile = (id: string) =>
  access("readwrite", (store) => store.delete(id));

async function durationOf(file: File) {
  const url = URL.createObjectURL(file);
  const audio = new Audio();
  audio.preload = "metadata";
  try {
    return await new Promise<number>((resolve, reject) => {
      const timeout = window.setTimeout(
        () => reject(new Error("Metadata timeout")),
        10000,
      );
      audio.onloadedmetadata = () => {
        clearTimeout(timeout);
        if (Number.isFinite(audio.duration) && audio.duration > 0)
          resolve(Math.max(1, Math.round(audio.duration)));
        else reject(new Error("Invalid duration"));
      };
      audio.onerror = () => {
        clearTimeout(timeout);
        reject(new Error("Unreadable audio"));
      };
      audio.src = url;
    });
  } finally {
    audio.onloadedmetadata = null;
    audio.onerror = null;
    audio.removeAttribute("src");
    audio.load();
    URL.revokeObjectURL(url);
  }
}

export async function saveFile(file: File, index: number): Promise<Track> {
  if (
    !file.type.startsWith("audio/") &&
    !/\.(mp3|wav|m4a|ogg|opus|aac|flac)$/i.test(file.name)
  )
    throw new Error("Unsupported format");
  const duration = await durationOf(file);
  const id = "file-" + (crypto.randomUUID?.() ?? Date.now() + "-" + index);
  await access("readwrite", (store) => store.add(file, id));
  return {
    id,
    localFile: true,
    title: file.name.replace(/\.[^.]+$/, "") || file.name,
    author: "Nhạc trên máy",
    duration,
    plays: 1,
    cover: (index + 5) % 9,
  };
}
