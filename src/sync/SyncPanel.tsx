import { useState, lazy, Suspense } from "react";
import {
  Cloud,
  CloudCheck,
  CloudOff,
  RefreshCw,
  ShieldCheck,
  Copy,
  Check,
  QrCode,
  Unplug,
  Trash2,
  LoaderCircle,
  Link2,
  Eye,
  EyeOff,
  Smartphone,
  Monitor,
} from "lucide-react";
import { Modal } from "../ui";
import { account } from "../account/session";
import { useLib } from "../store";
import { pairingCode } from "./crypto";
import {
  useSync,
  createSync,
  joinSync,
  syncNow,
  deviceCode,
  disconnect,
  eraseCloud,
} from "./client";
import "./sync.css";

const QRCode = lazy(() =>
  import("qrcode.react").then((m) => ({ default: m.QRCodeSVG })),
);
export function SyncButton({
  open,
  settings = false,
}: {
  open: () => void;
  settings?: boolean;
}) {
  const { linked, error, busy, dirty } = useSync();
  const Icon = busy
    ? RefreshCw
    : error && linked
      ? CloudOff
      : linked && !dirty
        ? CloudCheck
        : Cloud;
  const label = busy
    ? "Đang đồng bộ"
    : linked
      ? error
        ? "Cần kiểm tra"
        : dirty
          ? "Đang chờ"
          : "Đã đồng bộ"
      : "Chưa kết nối";
  return (
    <button
      className={
        (settings ? "option " : "") +
        "sync-link" +
        (linked ? " linked" : "") +
        (error && linked ? " warning" : "")
      }
      onClick={open}
      title={label}
    >
      <Icon className={busy ? "spin" : ""} />
      Đồng bộ thiết bị
      {settings && <small>{label}</small>}
    </button>
  );
}
function PairingCard() {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const code = deviceCode();
  const url =
    (location.protocol === "https:"
      ? location.origin
      : "https://devtune-six.vercel.app") +
    "/#pair=" +
    code;
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setManual(true);
    }
  }
  return (
    <div className="pairing-card">
      <Suspense fallback={<LoaderCircle className="spin" />}>
        <QRCode
          value={url}
          size={162}
          level="M"
          marginSize={4}
          fgColor="#16131e"
          title="Mã QR ghép thiết bị"
        />
      </Suspense>
      <p>
        Quét bằng camera máy thứ hai và xác nhận ghép. Giữ kín mã này vì ai có
        mã cũng có thể xem, sửa và xóa thư viện cùng sổ tay đã đồng bộ.
      </p>
      <button type="button" className="sync-secondary" onClick={copy}>
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? "Đã sao chép mã" : "Sao chép mã ghép"}
      </button>
      {manual && (
        <input
          aria-label="Mã ghép để sao chép"
          readOnly
          value={code}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}
export function SyncPanel({
  close,
  invitation,
}: {
  close: () => void;
  invitation: string;
}) {
  const { linked, busy, dirty, checked, error, missing } = useSync();
  const [input, setInput] = useState(invitation);
  const [reveal, setReveal] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [confirm, setConfirm] = useState<"delete" | "leave" | "">("");
  const count = useLib((l) => l.lists.filter((p) => !p.youtube).length);
  const code = pairingCode(input);
  const valid = !!code;
  const finish = () => {
    setInput("");
    setReveal(false);
    setConfirm("");
    setShowQR(false);
  };
  const updated = checked
    ? new Date(checked).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      })
    : "";
  const headline = busy
    ? "Đang đồng bộ…"
    : linked
      ? missing
        ? "Không tìm thấy bản lưu"
        : dirty
          ? "Có thay đổi trên máy"
          : error
            ? "Chưa thể cập nhật"
            : "Đã đồng bộ"
      : "Nghe trên nhiều thiết bị";
  if (account)
    return (
      <Modal title="Đồng bộ tài khoản" close={close}>
        <div className="sync-panel">
          <div className="sync-state" role="status">
            <Cloud size={24} />
            <div>
              <strong>
                {busy
                  ? "Đang đồng bộ…"
                  : error
                    ? "Chưa đồng bộ được"
                    : dirty
                      ? "Đang chờ lưu"
                      : linked
                        ? "Đã đồng bộ"
                        : "Chưa kết nối"}
              </strong>
              <small>
                {count} playlist DevTune {updated && " · " + updated}
              </small>
            </div>
          </div>
          <p>
            Đăng nhập cùng tài khoản Google trên thiết bị khác để dùng lại
            playlist DevTune, bộ lọc, nhãn bài hát, bài yêu thích, lượt lặp và
            giao diện. Tệp nhạc, lịch sử, thống kê và phòng pet được lưu riêng
            trên từng máy. Để dùng chung ghi chú và việc, bật Đồng bộ sổ tay
            trong Focus trên từng thiết bị.
          </p>
          <p>
            Thư viện được nén và mã hóa dưới dạng SQLite. Khi liên kết YouTube,
            bạn có thể mở playlist của kênh. Thay đổi trong DevTune không sửa dữ
            liệu trên YouTube.
          </p>
          {error && (
            <p role="alert" className="sync-error">
              {error}
            </p>
          )}
          <button
            className="primary"
            onClick={() => void syncNow()}
            disabled={busy}
          >
            Đồng bộ ngay
          </button>
        </div>
      </Modal>
    );
  return (
    <Modal title="Đồng bộ thiết bị" close={close}>
      <div className="sync-panel">
        <div className="sync-state" role="status">
          <div className="sync-mark">
            <Monitor size={30} />
            <Smartphone size={19} />
          </div>
          <div>
            <strong>{headline}</strong>
            <small>
              {linked
                ? count + " playlist · " + updated
                : "Mã hóa trên thiết bị · Không cần tài khoản"}
            </small>
          </div>
        </div>
        {error && (
          <p role="alert" className="sync-error">
            {error}
          </p>
        )}
        {linked ? (
          <>
            {invitation && invitation !== deviceCode() && (
              <p role="alert">
                Máy này đang ghép với thư viện khác. Hãy ngắt kết nối trước khi
                ghép mã mới.
              </p>
            )}
            {!confirm ? (
              <>
                {!missing && (
                  <>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() => void syncNow()}
                    >
                      <RefreshCw size={16} className={busy ? "spin" : ""} />
                      Đồng bộ ngay
                    </button>
                    <button
                      type="button"
                      className="sync-secondary"
                      aria-expanded={showQR}
                      onClick={() => setShowQR(!showQR)}
                    >
                      <QrCode size={17} />
                      {showQR ? "Ẩn mã ghép" : "Hiện mã ghép và QR"}
                    </button>
                    {showQR ? (
                      <PairingCard />
                    ) : (
                      <p>
                        Thay đổi sẽ tự đồng bộ khi có mạng. Dùng mã ghép để mở
                        cùng thư viện trên máy khác.
                      </p>
                    )}
                  </>
                )}
                <div className="sync-footer">
                  <button
                    type="button"
                    onClick={() => setConfirm("leave")}
                    disabled={busy}
                  >
                    <Unplug size={15} />
                    Ngắt kết nối
                  </button>
                  {!missing && (
                    <button
                      className="danger"
                      type="button"
                      onClick={() => setConfirm("delete")}
                      disabled={busy}
                    >
                      <Trash2 size={15} />
                      Xóa bản trên mây
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <p>
                  {confirm === "delete"
                    ? "Xóa bản mã hóa trên mây và ngừng đồng bộ cho tất cả thiết bị? Thao tác này không thể hoàn tác. Thư viện trên mỗi máy vẫn còn."
                    : "Ngắt đồng bộ và quên mã trên máy này? Hãy giữ mã nếu bạn cần kết nối lại. Nhạc và playlist trên máy vẫn còn."}
                </p>
                <button
                  className="primary danger"
                  disabled={busy}
                  onClick={async () => {
                    if (confirm === "delete") await eraseCloud();
                    else disconnect();
                    finish();
                  }}
                >
                  {confirm === "delete"
                    ? "Xác nhận xóa bản trên mây"
                    : "Ngắt kết nối máy này"}
                </button>
                <button
                  className="sync-secondary"
                  disabled={busy}
                  onClick={() => setConfirm("")}
                >
                  Hủy
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <p>
              Đồng bộ playlist, bộ lọc, nhãn bài hát, link YouTube, mục yêu
              thích, lượt lặp và giao diện. Tệp nhạc, âm lượng, lịch sử, thống
              kê và phòng pet ở lại trên máy này. Chỉ gộp ghi chú và việc khi
              bạn bật Đồng bộ sổ tay trong Focus. Người có mã có thể đọc nội
              dung đã gửi.
            </p>
            {!invitation && (
              <>
                <button
                  type="button"
                  className="primary"
                  disabled={busy || !!input}
                  onClick={() => void createSync()}
                >
                  <Cloud size={18} />
                  Bật đồng bộ trên máy này
                </button>
                <div className="sync-or">Hoặc ghép với máy khác</div>
              </>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (valid && !busy) void joinSync(code);
              }}
            >
              <label className="sync-input">
                <Link2 size={18} />
                <input
                  type={reveal ? "text" : "password"}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  aria-label="Mã ghép thiết bị"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="Dán mã ghép thiết bị"
                  maxLength={512}
                />
                <button
                  type="button"
                  className="icon"
                  aria-label={reveal ? "Ẩn mã" : "Hiện mã"}
                  onClick={() => setReveal(!reveal)}
                >
                  {reveal ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </label>
              {input && !valid && (
                <p className="sync-error">
                  Mã cần bắt đầu bằng dt1. Hãy sao chép lại mã đầy đủ.
                </p>
              )}
              {valid && (
                <p>
                  Chỉ ghép với mã do bạn tạo. Các playlist từ máy này sẽ được
                  gộp vào thư viện đã ghép.
                </p>
              )}
              <button
                type="submit"
                className={valid ? "primary" : "sync-secondary"}
                disabled={busy || !valid}
              >
                <Link2 size={16} />
                Ghép và gộp thư viện
              </button>
            </form>
            <div className="sync-info">
              <ShieldCheck size={15} />
              Chỉ bật trên thiết bị của bạn. Mã lưu trong trình duyệt.
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
