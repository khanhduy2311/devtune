[DevTune](../README.md) / Phát triển và triển khai

# Phát triển và triển khai

DevTune dùng React, TypeScript, Zustand và Vite. Trình phát và thư viện cục bộ chạy trong trình duyệt. Phần đồng bộ giữa các thiết bị cần thêm [hàm máy chủ](../api/sync.js) và một kho Vercel Blob riêng tư.

## Chạy cục bộ

Dùng Node.js 22.19 trở lên. Trong thư mục chứa [package.json](../package.json), chạy lần lượt các lệnh sau.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Mở [http://127.0.0.1:5217/](http://127.0.0.1:5217/). [Cấu hình Vite](../vite.config.ts) cố định cổng 5217. Để dùng lại thư viện, hãy mở đúng địa chỉ trong cùng hồ sơ trình duyệt. Trình duyệt lưu dữ liệu của `localhost`, `127.0.0.1` và tên miền Vercel ở ba nơi khác nhau.

Trên Windows, [DevTune.cmd](../DevTune.cmd) kiểm tra máy chủ đang chạy, cài các gói bằng `npm ci` nếu thiếu Vite, rồi mở ứng dụng. Nếu tệp này khởi động máy chủ, giữ cửa sổ đó mở trong lúc nghe.

| Lệnh | Công dụng |
| --- | --- |
| `npm test` | Chạy các [bài kiểm thử](../tests) bằng Node.js |
| `npm run build` | Kiểm tra TypeScript rồi tạo bản web trong `dist/` |
| `npm run preview` | Xem thử bản đã build |

Để chạy bản tĩnh, phục vụ nội dung của `dist/` qua HTTP hoặc HTTPS tại thư mục gốc của tên miền. Bản tĩnh có thư viện khách và sao lưu SQLite. Đăng nhập Google và đồng bộ cần các hàm `/api/google` và `/api/sync`.

## Đăng nhập Google

1. Tạo dự án trong Google Cloud, bật YouTube Data API v3 và cấu hình Google Auth Platform. Khai báo email hỗ trợ, trang chủ, `/privacy.html`, `/terms.html` và tên miền chính thức.
2. Tạo OAuth Client loại **Web application**. Đặt URI chuyển hướng chính xác là `https://<tên-miền>/api/google`. Đăng nhập cơ bản chỉ yêu cầu `openid`. Liên kết YouTube yêu cầu thêm `https://www.googleapis.com/auth/youtube.readonly`.
3. Trên Vercel, cấu hình các biến máy chủ `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` và `DEVTUNE_ACCOUNT_KEY`. Tạo khóa thứ ba từ 32 byte ngẫu nhiên an toàn, mã hóa Base64URL không có dấu bằng. Giữ bí mật và sao lưu khóa này an toàn. Thay khóa sẽ làm mất liên kết với kho tài khoản đã tạo. Không thêm tiền tố `VITE_`, đưa giá trị vào Git hay lưu vào ảnh chụp. Nếu muốn giới hạn về một tên miền, đặt thêm `DEVTUNE_ORIGIN` bằng URL gốc HTTPS.
4. Cấu hình Blob riêng tư như bên dưới rồi triển khai. Kiểm tra cả đăng nhập cơ bản lẫn kết nối YouTube. Với mục đích dùng chung, chọn **External → In production**. [Google giới hạn số người cấp quyền nhạy cảm chưa xác minh](https://support.google.com/cloud/answer/15549945?hl=en). Đây là giới hạn riêng với [hạn ngạch YouTube](https://developers.google.com/youtube/v3/determine_quota_cost) và [gói lưu trữ](https://vercel.com/docs/vercel-blob/usage-and-pricing).

Hàm máy chủ kiểm tra state, nonce, PKCE và ID token. Cookie phiên HttpOnly được mã hóa, tối đa 7 ngày. Danh tính được ánh xạ thành mã thư viện và khóa riêng trên máy chủ. Không ghi token OAuth, cookie, mã ủy quyền hay khóa vào nhật ký.

## Đồng bộ trên Vercel

1. Liên kết dự án Vercel với một [Blob Store riêng tư](https://vercel.com/docs/vercel-blob/using-blob-sdk). Đảm bảo Vercel Function có biến môi trường `BLOB_READ_WRITE_TOKEN`. Giữ biến này ở máy chủ, không thêm tiền tố `VITE_`.
2. Khi dùng tên miền riêng, đổi đích proxy `/api/sync` trong [vite.config.ts](../vite.config.ts). Máy chủ phát triển mặc định chuyển yêu cầu đồng bộ đến `https://devtune-six.vercel.app`.
3. Đổi địa chỉ dự phòng khi ghép bằng QR trong [SyncPanel.tsx](../src/sync/SyncPanel.tsx). Trang HTTPS dùng chính tên miền đang mở. Trang HTTP dùng địa chỉ dự phòng.
4. Triển khai cả ứng dụng và thư mục `api/`, sau đó thử [ghép hai thiết bị](guide.md#đồng-bộ-thiết-bị) trên bản vừa triển khai.

### Dữ liệu được lưu

[Trình duyệt](../src/sync/crypto.ts) tạo mã ghép ngẫu nhiên. Web Crypto dùng HKDF để tạo khóa AES-GCM và thông tin xác thực riêng biệt từ mã này. Mỗi lần ghi dùng một IV ngẫu nhiên mới. Liên kết QR đặt mã sau `#pair=`. DevTune xóa phần này khỏi thanh địa chỉ khi nhận mã.

[Máy chủ](../api/sync.js) nhận bản mã hóa và thông tin xác thực. Thư viện khách ghép bằng mã dùng JSON, giới hạn 384 KiB. Tài khoản Google dùng SQLite nén gzip, giới hạn 1 MiB. Cả hai giới hạn đều tính sau khi mã hóa và chuyển sang Base64URL. Bản JSON cũ vẫn đọc được. Ứng dụng không ghi một thư viện trống lên mây khi đăng nhập lần đầu. ETag phát hiện hai lần ghi đồng thời. [snapshot.ts](../src/sync/snapshot.ts) quy định các trường đồng bộ và cách gộp thay đổi.

### Bản sao SQLite

[Định dạng SQLite](../src/backup/sqlite.ts) lưu bài hát, playlist, vị trí, mục yêu thích và cài đặt trong năm bảng. Có thể xem một bản sao không đặt mật khẩu bằng SQLite thông thường.

```sql
SELECT p.name, pt.position, t.title, t.url, t.duration_seconds, t.play_count
FROM playlist_tracks AS pt
JOIN playlists AS p ON p.id = pt.playlist_id
JOIN tracks AS t ON t.id = pt.track_id
ORDER BY p.rowid, pt.position;
```

Tệp `.sqlite.enc` dùng Web Crypto với [PBKDF2-SHA256 và AES-256-GCM](../src/backup/lock.ts). Mật khẩu, khóa đồng bộ và thông tin Google không có trong tệp. Worker đọc tối đa 16 MiB, kiểm tra định dạng, cấu trúc bảng, khóa ngoại và nội dung trước khi gộp.

## GitHub Actions

[Quy trình triển khai](../.github/workflows/deploy.yml) chạy khi có mã mới trên `main` của `khanhduy2311/devtune`. Job đầu chạy `npm ci`, `npm test` và `npm run build`. Chỉ khi các bước này thành công, job thứ hai mới nhận quyền triển khai [trang chính thức](https://devtune-six.vercel.app/) bằng [OIDC của Vercel CLI](https://vercel.com/docs/cli/oidc).

| Biến của GitHub Actions | Giá trị |
| --- | --- |
| `VERCEL_ORG_ID` | ID của nhóm sở hữu dự án Vercel |
| `VERCEL_PROJECT_ID` | ID của dự án đích |
| `VERCEL_OIDC_POLICY_ID` | ID của chính sách cấp quyền triển khai |

Chỉ job triển khai có quyền `id-token: write`. Quyền triển khai giới hạn ở dự án DevTune. Các nhánh khác và pull request không cập nhật trang chính thức.

Nếu dùng bản fork, hãy đổi điều kiện `github.repository` và giá trị `audience` trong workflow cho khớp với chủ sở hữu mới. Khi đổi tên repo, nhánh hoặc đường dẫn workflow, cập nhật cả điều kiện tương ứng trong chính sách OIDC trên Vercel.

[Nhật ký triển khai](https://github.com/khanhduy2311/devtune/actions/workflows/deploy.yml) · [Quay lại README](../README.md)
