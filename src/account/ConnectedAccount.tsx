import { useState } from "react";
import { UserRound, LogOut, Unplug, ChevronDown, Trash2 } from "lucide-react";
import { syncNow, useSync, eraseCloud } from "../sync/client";
import { signOut, storageKey } from "./session";
import { useCatalog, readable } from "./catalog";
import { GoogleButton } from "./GoogleButton";
import { forgetDesk } from "../desk/state";
import { removeAccountStats } from "../listenStore";

export function ConnectedAccount() {
  const data = useCatalog((c) => c.data);
  const [actions, setActions] = useState(false);
  const [revoke, setRevoke] = useState(false);
  const [erase, setErase] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, error] = useState("");
  const sync = useSync();
  async function removeAccount() {
    setBusy(true);
    error("");
    try {
      if (useSync.getState().linked && !useSync.getState().missing) {
        await eraseCloud();
        if (useSync.getState().linked)
          throw new Error(
            "Chưa xóa được bản trên mây. Hãy đồng bộ lại rồi thử.",
          );
      }
      for (const k of [
        "devtune-v1",
        "devtune-pet-v1",
        "devtune-command-history",
        "devtune-sync-v1",
      ])
        localStorage.removeItem(storageKey(k));
      removeAccountStats();
      forgetDesk();
      indexedDB.deleteDatabase(storageKey("devtune-audio"));
      await signOut(true);
    } catch (err) {
      error(readable(err));
      setBusy(false);
    }
  }
  async function leave(unlink: boolean) {
    setBusy(true);
    error("");
    try {
      if (useSync.getState().dirty) await syncNow();
      await signOut(unlink);
    } catch (err) {
      error(readable(err));
      setBusy(false);
    }
  }
  return (
    <div className="yt-account">
      <button
        className="yt-identity"
        aria-expanded={actions}
        onClick={() => setActions(!actions)}
      >
        {data?.picture ? (
          <img alt="" referrerPolicy="no-referrer" src={data.picture} />
        ) : (
          <UserRound />
        )}
        <span>
          <strong>{data?.channel || "Tài khoản Google"}</strong>
          <small>
            {sync.busy
              ? "Đang đồng bộ"
              : sync.error
                ? "Cần kiểm tra đồng bộ"
                : sync.linked && !sync.dirty
                  ? "Đã lưu trên DevTune"
                  : "Đang chờ lưu"}
          </small>
        </span>
        <ChevronDown size={17} />
      </button>
      {actions && (
        <div className="yt-management">
          {(issue || sync.error) && <p role="alert">{issue || sync.error}</p>}
          {erase ? (
            <>
              <p>
                Xóa vĩnh viễn thư viện DevTune của tài khoản trên máy này và
                trên mây, gồm cả bản sao tệp trên máy, ghi chú, việc trong Focus
                và Pixel Pet, rồi gỡ quyền Google? Dữ liệu gốc trên YouTube và
                bản lưu cục bộ ở thiết bị khác vẫn còn.
              </p>
              <button
                className="action danger"
                disabled={busy || sync.busy}
                onClick={() => void removeAccount()}
              >
                Xóa vĩnh viễn và đăng xuất
              </button>
              <button
                className="action"
                disabled={busy}
                onClick={() => setErase(false)}
              >
                Hủy
              </button>
            </>
          ) : revoke ? (
            <>
              <p>
                Gỡ quyền truy cập Google và đăng xuất trên máy này? Playlist đã
                lưu riêng trong DevTune vẫn còn khi bạn liên kết lại.
              </p>
              <button
                className="action danger"
                disabled={busy}
                onClick={() => void leave(true)}
              >
                Xác nhận gỡ quyền
              </button>
              <button className="action" onClick={() => setRevoke(false)}>
                Hủy
              </button>
            </>
          ) : (
            <>
              <button
                className="action"
                onClick={() => void leave(false)}
                disabled={busy || sync.busy}
              >
                <LogOut size={17} />
                Đăng xuất
              </button>
              <button
                className="action"
                onClick={() => setRevoke(true)}
                disabled={busy || sync.busy}
              >
                <Unplug size={17} />
                Gỡ quyền Google
              </button>
              <button
                className="action danger"
                onClick={() => setErase(true)}
                disabled={busy || sync.busy || !sync.linked}
              >
                <Trash2 size={17} />
                Xóa dữ liệu DevTune
              </button>
              <GoogleButton
                disabled={busy || sync.busy || sync.dirty}
                text="Đổi tài khoản Google"
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
