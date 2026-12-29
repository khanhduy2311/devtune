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

Để chạy bản tĩnh, phục vụ nội dung của `dist/` qua HTTP hoặc HTTPS tại thư mục gốc của tên miền. Bản tĩnh không bao gồm `/api/sync`.

## Đồng bộ trên Vercel

1. Liên kết dự án Vercel với một [Blob Store riêng tư](https://vercel.com/docs/vercel-blob/using-blob-sdk). Đảm bảo Vercel Function có biến môi trường `BLOB_READ_WRITE_TOKEN`. Giữ biến này ở máy chủ, không thêm tiền tố `VITE_`.
2. Khi dùng tên miền riêng, đổi đích proxy `/api/sync` trong [vite.config.ts](../vite.config.ts). Máy chủ phát triển mặc định chuyển yêu cầu đồng bộ đến `https://devtune-six.vercel.app`.
3. Đổi địa chỉ dự phòng khi ghép bằng QR trong [SyncPanel.tsx](../src/sync/SyncPanel.tsx). Trang HTTPS dùng chính tên miền đang mở. Trang HTTP dùng địa chỉ dự phòng.
4. Triển khai cả ứng dụng và thư mục `api/`, sau đó thử [ghép hai thiết bị](guide.md#đồng-bộ-thiết-bị) trên bản vừa triển khai.

### Dữ liệu được lưu

[Trình duyệt](../src/sync/crypto.ts) tạo mã ghép ngẫu nhiên. Web Crypto dùng HKDF để tạo khóa AES-GCM và thông tin xác thực riêng biệt từ mã này. Mỗi lần ghi dùng một IV ngẫu nhiên mới. Liên kết QR đặt mã sau `#pair=`. DevTune xóa phần này khỏi thanh địa chỉ khi nhận mã.

[Máy chủ](../api/sync.js) nhận bản mã hóa và thông tin xác thực. Giới hạn cho mỗi thư viện là 384 KiB sau khi mã hóa và chuyển sang Base64URL. Máy chủ dùng ETag để phát hiện hai lần ghi đồng thời. [snapshot.ts](../src/sync/snapshot.ts) quy định các trường đồng bộ và cách gộp thay đổi.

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
