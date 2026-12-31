import {
  Cloud,
  CloudOff,
  RefreshCw,
  ShieldCheck,
  Download,
  Link2,
} from "lucide-react";
import { account } from "../account/session";
import { syncNow, useSync, toggleBookSync } from "../sync/client";
import { dayKey } from "../listening";
import { useBoard, useSharing, useDeskWarning } from "./state";
import { boardText } from "./board";
import { downloadText } from "./download";
export function BookSync({ connect }: { connect: () => void }) {
  const { linked, busy, dirty, checked, error, missing } = useSync();
  const enabled = useSharing((s) => s.enabled) && linked;
  const failed = useDeskWarning((s) => s.failed);
  const { board, note } = useBoard();
  const status = busy
    ? "Đang đồng bộ…"
    : error
      ? "Chưa đồng bộ được"
      : dirty
        ? "Đang chờ gửi thay đổi"
        : "Đã đồng bộ";
  return (
    <div className="dt-stack">
      <div className="dt-cloud-card">
        {enabled ? <Cloud size={28} /> : <CloudOff size={28} />}
        <div>
          <b aria-live="polite">
            {enabled ? status : "Chỉ lưu sổ tay trên máy này"}
          </b>
          <p>
            {board.tasks.length} việc · {note.length.toLocaleString("vi")} ký tự
            {enabled && checked
              ? " · Kiểm tra lúc " + new Date(checked).toLocaleTimeString("vi")
              : ""}
          </p>
        </div>
        <button
          className="ds-btn ds-icon"
          aria-label="Tải sổ tay"
          title="Tải bản sao Markdown"
          disabled={!board.tasks.length && !note}
          onClick={() =>
            downloadText(
              "devtune-focus-" + dayKey() + ".md",
              boardText(board, note, dayKey()),
            )
          }
        >
          <Download size={16} />
        </button>
      </div>
      <div className="dt-copy">
        <b>{account ? "Qua tài khoản Google" : "Qua mã ghép thiết bị"}</b>
        <p>
          {account
            ? "Đăng nhập cùng tài khoản Google trên các thiết bị."
            : "Ghép các thiết bị bằng cùng một mã. Ai có mã cũng có thể đọc, sửa hoặc xóa dữ liệu đã đồng bộ."}{" "}
          Bật đồng bộ sổ tay trên từng máy để gộp ghi chú, việc và mục tiêu đang
          chọn.
        </p>
        <p>
          Khi hai máy sửa ghi chú cùng lúc, bạn sẽ thấy cả hai bản để tự chọn.
          Nhật ký, thời gian tập trung, vườn và bộ mẫu vẫn ở trên máy.
        </p>
      </div>
      {failed && (
        <p role="alert" className="ds-alert">
          Trình duyệt chưa lưu được thay đổi. Hãy tải sổ tay để giữ một bản sao.
        </p>
      )}
      {error && (
        <p role="alert" className="ds-alert">
          {error}
        </p>
      )}
      {linked && !missing ? (
        <div className="ds-row ds-wrap">
          <button
            className={"ds-btn" + (enabled ? "" : " ds-main")}
            aria-pressed={enabled}
            disabled={busy}
            onClick={() => toggleBookSync(!enabled)}
          >
            {enabled ? <CloudOff size={16} /> : <ShieldCheck size={16} />}
            {enabled ? "Tắt trên máy này" : "Bật đồng bộ sổ tay"}
          </button>
          {enabled && (
            <button
              className="ds-btn ds-main"
              disabled={busy}
              onClick={() => void syncNow()}
            >
              <RefreshCw size={16} />
              Đồng bộ ngay
            </button>
          )}
        </div>
      ) : (
        <button className="ds-btn ds-main" disabled={busy} onClick={connect}>
          <Link2 size={16} />
          {account ? "Thiết lập tài khoản" : "Ghép thiết bị"}
        </button>
      )}
      <p className="ds-note">
        Sổ tay đi cùng bản thư viện đã mã hóa. Tắt trên máy này sẽ ngừng trao
        đổi nội dung mới và giữ bản đã gửi trên máy chủ.
      </p>
    </div>
  );
}
