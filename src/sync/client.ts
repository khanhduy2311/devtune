import {
  currentBook,
  receiveBook,
  shareBook,
  useBoard,
  useSharing,
} from "../desk/state";
import { create } from "zustand";
import { account, storageKey } from "../account/session";
import { database } from "../backup/database";
import { lib, edit, starter, useLib, state, patch, metadata } from "../store";
import { getIds, type Library } from "../model";
import { unload, endFocus } from "../playback";
import { newCode, pairingCode, unlock } from "./crypto";
import {
  equal,
  materialize,
  merge,
  mergeBook,
  snapshot,
  validate,
  type Snapshot,
} from "./snapshot";

type Vault = Awaited<ReturnType<typeof unlock>>;
type Session = {
  code: string;
  version: string;
  base: Snapshot;
  checked: number;
};
type Status = {
  linked: boolean;
  busy: boolean;
  dirty: boolean;
  checked: number;
  error: string;
  missing: boolean;
};
type Action = "create" | "read" | "update" | "delete";
const key = storageKey("devtune-sync-v1");
const failure = "Chưa kết nối được máy chủ. Các thay đổi vẫn ở trên máy.";
const noSpace = account
  ? "Trình duyệt chưa lưu được trạng thái đồng bộ. Hãy sao lưu SQLite trước khi đóng trang."
  : "Trình duyệt chưa lưu được mã. Hãy sao chép mã trước khi đóng trang.";
function restore(): Session | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (account && data && data.owner === account.id) data.code = account.key;
    if (
      data &&
      pairingCode(data.code) &&
      (!account || data.code === account.key) &&
      typeof data.version === "string" &&
      Number.isFinite(data.checked)
    ) {
      return {
        code: data.code,
        version: data.version,
        base: validate(data.base),
        checked: data.checked,
      };
    }
  } catch {
    /* Pairing is optional. Never replace data with an invalid snapshot. */
  }
}
let session = restore();
// A lost, cleared or replaced pairing must not opt a different library in.
if (!session && useSharing.getState().enabled) shareBook(false);
let applying = false,
  scheduled: number | undefined,
  epoch = 0;
export const useSync = create<Status>(() => ({
  linked: !!session,
  busy: false,
  checked: session?.checked ?? 0,
  error: "",
  dirty: false,
  missing: false,
}));
const status = useSync.setState;
export const deviceCode = () => (account ? "" : (session?.code ?? ""));
export function takeInvitation() {
  if (!location.hash.startsWith("#pair=")) return "";
  const code = pairingCode(location.hash);
  history.replaceState(null, "", location.pathname + location.search);
  return account ? "" : code;
}
class SyncError extends Error {
  status: number;
  constructor(http: number) {
    super(
      (
        {
          401: "Phiên tài khoản đã thay đổi. Hãy tải lại trang và đăng nhập lại.",
          404: "Không tìm thấy thư viện. Kiểm tra mã hoặc tạo bản đồng bộ mới.",
          409: "Máy khác vừa thay đổi thư viện. Hãy đồng bộ lại rồi thử tiếp.",
          413: "Thư viện vượt dung lượng đồng bộ. Dữ liệu trên máy vẫn được giữ.",
          429: "Có nhiều yêu cầu liên tiếp. Vui lòng thử lại sau một phút.",
        } as Record<number, string>
      )[http] ?? failure,
    );
    this.status = http;
  }
}
async function openSnapshot(vault: Vault, box: string) {
  const value = await vault.open(box);
  if (value instanceof Uint8Array)
    return (await database({ file: value })).library;
  return validate(value);
}
async function request(
  vault: Vault,
  action: Action,
  version?: string,
  data?: Snapshot,
) {
  const box = data
    ? account
      ? await vault.seal(await database({ library: data }), 1024 * 1024)
      : await vault.seal(data)
    : undefined;
  try {
    const response = await fetch("/api/sync", {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      credentials: account ? "same-origin" : "omit",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + vault.proof,
        "X-DevTune": account ? "account-v1" : "sync-v1",
        ...(account ? { "X-DevTune-User": account.id } : {}),
      },
      body: JSON.stringify({ action, version, box }),
      signal: AbortSignal.timeout(18000),
    });
    if (!response.ok) throw new SyncError(response.status);
    const result = await response.json();
    if (
      action === "delete"
        ? result.deleted !== true
        : typeof result.version !== "string" || !result.version
    )
      throw new Error();
    return result as { version: string; box: string; unchanged?: boolean };
  } catch (err) {
    throw err instanceof SyncError ? err : new Error(failure);
  }
}

function sharing() {
  return !!session && useSharing.getState().enabled;
}
// Disabled devices only forward the last acknowledged book, never local notes.
function capture(l = lib()): Snapshot {
  const library = snapshot(l);
  const desk = sharing() ? currentBook() : session?.base.desk;
  return desk ? { ...library, desk } : library;
}
export function toggleBookSync(enabled: boolean) {
  if (!session || useSync.getState().busy || enabled === sharing()) return;
  try {
    if (enabled) {
      // First activation on this browser: union both pre-existing notebooks.
      const combined = mergeBook(
        undefined,
        currentBook(),
        session.base.desk,
        true,
      );
      if (combined) receiveBook(combined);
    }
    shareBook(enabled);
    const dirty = !equal(capture(), session.base);
    status({ dirty, error: "" });
    if (enabled || dirty) void syncNow();
  } catch (err) {
    status({ error: err instanceof Error ? err.message : failure });
  }
}
function apply(data: Snapshot) {
  const old = lib();
  const { desk, ...library } = data;
  if (desk && sharing()) {
    applying = true;
    try {
      receiveBook(desk);
    } finally {
      applying = false;
    }
  }
  if (equal(snapshot(old), library)) return;
  let next = materialize(old, data);
  const p = state(),
    lost = p.current && !next.tracks[p.current];
  const broken = p.focus && p.focus.plan.ids.some((id) => !next.tracks[id]);
  if (broken) endFocus();
  else if (lost) unload();
  applying = true;
  try {
    edit(next);
    next = lib();
  } finally {
    applying = false;
  }
  const now = state();
  const source = [
    ...next.lists.map((list) => list.id),
    "history",
    "likes",
    "library",
  ].includes(now.source)
    ? now.source
    : "library";
  const reset = !now.token || !next.tracks[now.current];
  if (!now.focus) {
    if (reset) {
      const view = getIds(next, next.view).length ? next.view : "library";
      const queue = getIds(next, view);
      patch({
        source: view,
        queue,
        current: queue[0] ?? "",
        token: 0,
        round: 1,
        random: false,
      });
    } else {
      const queue =
        source === now.source
          ? now.queue.filter((id) => next.tracks[id])
          : getIds(next, source);
      patch({
        source,
        queue,
        round: Math.min(now.round, next.tracks[now.current].plays),
      });
    }
  }
  for (const t of data.tracks) {
    if (!old.tracks[t.id] && t.video && !t.duration && !t.timing)
      void metadata(t.id);
  }
}
function schedule(delay = account ? 8000 : 3000) {
  window.clearTimeout(scheduled);
  scheduled = window.setTimeout(() => void syncNow(), delay);
}
function accept(
  code: string,
  version: string,
  cloud: Snapshot,
  captured: Snapshot,
) {
  // User edits can continue while the write is in flight. Rebase them on the
  // acknowledged snapshot, then push the remaining difference on the next pass.
  const current = capture();
  const updated = merge(captured, current, cloud);
  apply(updated);
  session = { code, version, base: cloud, checked: Date.now() };
  let error = "";
  try {
    localStorage.setItem(
      key,
      JSON.stringify(
        account ? { ...session, code: undefined, owner: account.id } : session,
      ),
    );
  } catch {
    error = noSpace;
  }
  const dirty = !equal(capture(), cloud);
  status({
    linked: true,
    dirty,
    error,
    checked: session.checked,
    missing: false,
  });
  if (dirty) schedule();
}
async function run(task: (valid: () => boolean) => Promise<void>) {
  if (useSync.getState().busy) return;
  const id = epoch;
  const valid = () => id === epoch;
  clearTimeout(scheduled);
  status({ busy: true, error: "" });
  try {
    if (!window.crypto.subtle)
      throw new Error("Mở DevTune qua HTTPS hoặc trên localhost để đồng bộ.");
    if (!navigator.onLine) throw new Error(failure);
    await task(valid);
  } catch (err) {
    if (!valid()) return;
    const missing = err instanceof SyncError && err.status === 404 && !!session;
    status({ error: err instanceof Error ? err.message : failure, missing });
    if (session && !missing && navigator.onLine && useSync.getState().dirty)
      schedule(65000);
  } finally {
    if (valid()) status({ busy: false });
  }
}

export function createSync() {
  if (session || account) return;
  return run(async (valid) => {
    const data = capture(),
      code = newCode(),
      vault = await unlock(code);
    if (!valid()) return;
    const result = await request(vault, "create", undefined, data);
    if (valid()) accept(code, result.version, data, data);
  });
}
export function joinSync(input: string) {
  if (session || account) return;
  return run(async (valid) => {
    const code = pairingCode(input),
      vault = await unlock(code);
    const result = await request(vault, "read");
    const remote = await openSnapshot(vault, result.box);
    if (!valid()) return;
    const local = capture();
    // Starter records absent from the server should not be reinstalled just
    // because a previously unused browser is joining the collection.
    const combined = merge(snapshot(starter), local, remote, true);
    if (equal(combined, remote)) accept(code, result.version, remote, local);
    else {
      const written = await request(vault, "update", result.version, combined);
      if (valid()) accept(code, written.version, combined, local);
    }
  });
}
// An empty version means this account has not saved anything yet. Wait for
// the first change before spending a write, then check again for other devices.
function connectAccount(code: string) {
  return run(async (valid) => {
    const vault = await unlock(code);
    const local = capture();
    const read = () => request(vault, "read");
    let result;
    try {
      result = await read();
    } catch (error) {
      if (!(error instanceof SyncError) || error.status !== 404 || !valid())
        throw error;
      if (equal(local, snapshot(starter))) {
        accept(code, "", local, local);
        return;
      }
      try {
        const created = await request(vault, "create", undefined, local);
        if (valid()) accept(code, created.version, local, local);
        return;
      } catch (conflict) {
        if (!(conflict instanceof SyncError) || conflict.status !== 409)
          throw conflict;
        result = await read();
      }
    }
    if (!valid()) return;
    const cloud = await openSnapshot(vault, result.box);
    if (!valid()) return;
    const combined = merge(snapshot(starter), capture(), cloud, true);
    apply(combined);
    accept(code, result.version, cloud, cloud);
  });
}
export function syncNow() {
  const current = session;
  if (account && !current?.version) return connectAccount(account.key);
  if (!current) return;
  return run(async (valid) => {
    const { code, base, version } = current;
    const vault = await unlock(code);
    let cloud = base,
      tag = version;
    for (let attempt = 0; attempt < 3 && valid(); attempt++) {
      // Fast path for a local change. If another device wrote in the
      // meantime, read its version and reconcile before the next attempt.
      if (attempt || equal(capture(), base)) {
        const result = await request(vault, "read", version);
        cloud = result.unchanged ? base : await openSnapshot(vault, result.box);
        tag = result.version;
      }
      if (!valid()) return;
      const local = capture(),
        next = merge(base, local, cloud);
      if (equal(next, cloud)) {
        accept(code, tag, cloud, local);
        return;
      }
      try {
        const written = await request(vault, "update", tag, next);
        if (valid()) accept(code, written.version, next, local);
        return;
      } catch (err) {
        if (!(err instanceof SyncError) || err.status !== 409) throw err;
      }
    }
    throw new SyncError(409);
  });
}
function reset(next?: Session) {
  clearTimeout(scheduled);
  epoch++;
  if (!next || session?.code !== next.code) shareBook(false);
  session = next;
  status({
    linked: !!next,
    busy: false,
    checked: next?.checked ?? 0,
    error: "",
    dirty: false,
    missing: false,
  });
}
export function disconnect() {
  try {
    localStorage.removeItem(key);
  } catch {
    status({ error: "Trình duyệt không cho phép xóa mã đã lưu." });
    return;
  }
  reset();
}
export function eraseCloud() {
  const current = session;
  if (!current) return;
  return run(async (valid) => {
    const vault = await unlock(current.code);
    if (valid() && current.version)
      await request(vault, "delete", current.version);
    if (valid()) disconnect();
  });
}

const fields: (keyof Library)[] = [
  "tracks",
  "lists",
  "likes",
  "theme",
  "accent",
  "glass",
  "username",
  "avatar",
  "waveStyle",
  "wallpaper",
  "mono",
  "animated",
];
export function watchSync() {
  const unsubscribeBook = useBoard.subscribe((value, old) => {
    if (
      applying ||
      !sharing() ||
      (value.note === old.note && value.board === old.board)
    )
      return;
    if (!useSync.getState().dirty) status({ dirty: true });
    if (!useSync.getState().missing) schedule();
  });
  const unsubscribe = useLib.subscribe((data, old) => {
    if (
      applying ||
      !session ||
      !fields.some((field) => old[field] !== data[field])
    )
      return;
    try {
      const dirty = !equal(capture(data), session.base);
      status({ dirty });
      if (!useSync.getState().missing && dirty) schedule();
    } catch {
      status({
        error: "Chưa thể đồng bộ thư viện này. Dữ liệu trên máy vẫn được giữ.",
      });
    }
  });
  function check() {
    if (
      (session || account) &&
      !useSync.getState().missing &&
      !document.hidden &&
      navigator.onLine &&
      Date.now() - (session?.checked ?? 0) > 300000
    )
      void syncNow();
  }
  function online() {
    if (!useSync.getState().missing) void syncNow();
  }
  function storage(e: StorageEvent) {
    if (e.key !== key && e.key !== null) return;
    const next = restore();
    if (!next) {
      reset();
      return;
    }
    if (
      session &&
      session.code === next.code &&
      session.version === next.version
    )
      return;
    try {
      const data =
        session?.code === next.code
          ? merge(session.base, capture(), next.base)
          : merge(snapshot(starter), snapshot(lib()), next.base, true);
      reset(next);
      apply(data);
      if (!equal(data, next.base)) {
        status({ dirty: true });
        schedule();
      }
    } catch {
      status({ error: "Hãy tải lại trang để nhận thay đổi từ tab khác." });
    }
  }
  window.addEventListener("online", online);
  window.addEventListener("focus", check);
  document.addEventListener("visibilitychange", check);
  window.addEventListener("storage", storage);
  const timer = window.setInterval(check, 1800000);
  if (session && !equal(capture(), session.base)) {
    status({ dirty: true });
    void syncNow();
  } else if (session || account) check();
  return () => {
    unsubscribe();
    unsubscribeBook();
    window.clearTimeout(scheduled);
    window.clearInterval(timer);
    window.removeEventListener("online", online);
    window.removeEventListener("focus", check);
    document.removeEventListener("visibilitychange", check);
    window.removeEventListener("storage", storage);
  };
}
