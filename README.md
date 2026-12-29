# DevTune

Trình phát cá nhân viết bằng React, TypeScript và Vite. Giao diện tiếng Việt, font JetBrains Mono và Inter tích hợp sẵn.

[Mở DevTune](https://devtune-six.vercel.app/) · [Album test](https://devtune-six.vercel.app/?playlist=test) · [Máy tính](docs/desktop.png) · [Điện thoại](docs/mobile.png)

Album **test** gồm 9 liên kết YouTube với tổng thời lượng **40:09**. Khi mở liên kết album, bạn có thể xem danh sách trước khi nhấn phát. Bản đăng công khai chỉ chứa thông tin bài hát và mã video trong `src/test-playlist.json`. Ứng dụng thêm album một lần vào thư viện trình duyệt. Sau đó, bạn có thể sắp xếp, đổi tên hoặc xóa như các playlist khác. Mặc định, các chỉnh sửa cá nhân ở lại trên trình duyệt đang dùng. Bạn có thể bật đồng bộ riêng cho các thiết bị của mình.

## Tự động triển khai

Mỗi lần đẩy mã lên `main`, [GitHub Actions](https://github.com/khanhduy2311/devtune/actions/workflows/deploy.yml) chạy kiểm thử và build. Khi cả hai bước thành công, Vercel nhận mã nguồn và triển khai lên [DevTune](https://devtune-six.vercel.app/). Các nhánh khác và pull request không cập nhật trang đang hoạt động.

Quy trình dùng [OIDC của Vercel CLI](https://vercel.com/docs/cli/oidc) với quyền triển khai giới hạn ở dự án DevTune. Chỉ bước triển khai được cấp quyền xin token ngắn hạn. GitHub lưu ba biến cấu hình `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` và `VERCEL_OIDC_POLICY_ID`. Khóa truy cập Blob vẫn ở Vercel. Nếu đổi tên repo, nhánh hoặc tệp workflow, hãy cập nhật các điều kiện tương ứng trong chính sách OIDC.

## Mở trên Windows

Nhấp đúp **DevTune.cmd** và giữ cửa sổ máy chủ mở khi nghe. Nếu máy chủ đã chạy, tệp này sẽ mở lại [DevTune](http://127.0.0.1:5217/). Sử dụng cùng trình duyệt và cùng địa chỉ để giữ nguyên dữ liệu.

Khi cài trên máy khác, dùng Node.js 22.19 trở lên. Chạy `npm ci` rồi `npm run dev -- --host 127.0.0.1`. Chạy `npm test` để kiểm tra logic và `npm run build` để tạo trang tĩnh trong thư mục dist. Phục vụ thư mục đó qua HTTP hoặc HTTPS ở thư mục gốc của tên miền. Tính năng đồng bộ dùng thêm hàm máy chủ trong `api/sync.js`.

## Nghe nhạc

- Chọn **Tạo playlist**, nhập tên, chọn ảnh bìa. Dán các đường dẫn video vào ô YouTube, mỗi link cách nhau bằng dấu cách, dấu phẩy hoặc xuống dòng. Nếu toàn bộ liên kết đều hợp lệ, ứng dụng thêm ngay khi dán. Khi nhập thủ công, nhấn Enter hoặc nút cộng. Nhóm bài mới nằm ở đầu danh sách theo thứ tự đầu vào.
- Hỗ trợ URL video YouTube thông thường, youtu.be, YouTube Music, Shorts, live và embed. Link có cả mã video và mã playlist chỉ thêm video đó. Link chỉ có mã playlist chưa được hỗ trợ.
- Chọn bài hoặc **Phát tất cả**. Dùng nút cộng, trừ hoặc nhấn vào số để chọn từ 1 đến 99 lượt. Giá trị áp dụng cho cùng bài hát ở mọi playlist. Chọn 3 để phát tổng cộng 3 lần, bao gồm lần đầu. DevTune tự chuyển bài và mặc định quay lại bài đầu khi hết playlist. Nút lặp dưới thanh phát điều khiển cả hàng đợi và ghi nhớ lựa chọn trên thiết bị. Phát trực tiếp cần kết thúc thì mới chuyển lượt.
- Nhấn **↑** hoặc **↓** ngay trên từng hàng để di chuyển bài. Menu ba chấm cho phép đổi tên, thêm vào playlist khác hoặc gỡ bài. Xóa khỏi thư viện sẽ xóa bài ở tất cả playlist.
- Chọn **Thêm tệp nhạc từ máy** bên cạnh ô YouTube để nghe tệp âm thanh cá nhân. Các tệp được lưu trong IndexedDB của trình duyệt và không tải lên máy chủ. Khi xóa dữ liệu trang, bạn sẽ mất các thay đổi cá nhân và bản nhạc lưu trong trình duyệt. Tệp gốc trên máy vẫn còn nguyên.
- Nhấn **Ctrl K** để tìm, **Space** để phát hoặc tạm dừng, **M** để bật hoặc tắt tiếng và **W** để đổi giữa cột sóng, dải sóng và pixel. Phím trái và phải tua 5 giây, giữ Shift để chuyển bài. Mục **Tùy chỉnh** cho phép thay màu, ảnh đại diện, tên, kiểu chữ và hiệu ứng chuyển động.

### Nghe liên tục khi lập trình

- Nhấn **Phát tất cả** để nghe ngay trên trang. Nếu muốn dùng tab khác trên Chrome hoặc Edge máy tính có hỗ trợ [Document Picture-in-Picture](https://developer.chrome.com/docs/web-platform/document-picture-in-picture), chọn **Phát nổi** với playlist bắt đầu bằng video YouTube. Khi đang nghe, nút **Nổi** trên thanh tiêu đề video cũng mở trình phát thu nhỏ. Giữ cửa sổ nổi mở. Nếu trình duyệt chặn lần đầu, nhấn **Phát** trong cửa sổ đó.
- Khi phát từng bài YouTube, DevTune dùng lại trình phát đang hiển thị và bỏ qua video riêng tư hoặc tắt nhúng nếu còn bài có thể phát. Theo [yêu cầu hiển thị của YouTube](https://developers.google.com/youtube/terms/required-minimum-functionality#autoplay-and-scripted-playbacks), nếu trình phát bị ẩn khi cần chuyển video, ứng dụng chờ đến lúc trình phát hiện trở lại. Không đảm bảo phát khi khóa màn hình, đóng trang hoặc hệ điều hành tạm dừng trình duyệt.
- Đối với file cá nhân và nhạc mẫu, bạn có thể chuyển tab trong khi nhạc tiếp tục chạy. Trình duyệt và hệ điều hành vẫn có thể tạm ngừng xử lý để tiết kiệm pin.

### Focus Mode, Terminal và hình nền

**Focus** xếp các bài trọn vẹn cho phiên 1–180 phút. Chọn nhanh 15, 25, 45 hoặc 50 phút, ấn định bài kết và cho phép tối đa hai lượt mỗi bài nếu muốn. DevTune tìm tổng gần nhất không vượt thời gian đã chọn, ưu tiên ít lặp hơn nếu bằng nhau. Nút tiếp theo xếp lại các bài chưa nghe theo thời gian còn lại. Lượt phát của phiên độc lập với playlist. Khi hết phiên, nhạc dừng. Thời gian dựa trên độ dài bài, chưa tính quảng cáo, mất mạng hoặc tạm dừng.

Nhấn **Ctrl K** hoặc **⌘ K** để mở Music Terminal. **↑ ↓** di chuyển, **Tab** điền gợi ý, **Enter** chạy. Nhấn dấu nhắc ở ô tìm kiếm khi dùng điện thoại. Lịch sử tối đa 12 lệnh nằm trên máy và có thể xóa bằng biểu tượng thùng rác.

| Lệnh mẫu | Tác dụng |
| --- | --- |
| `play An Thần` | Tìm và phát theo tên bài hoặc playlist, có hỗ trợ gõ không dấu |
| `repeat 5` | Phát bài hiện tại tổng cộng 5 lượt |
| `shuffle test` | Phát trộn playlist test |
| `focus 25m --end "Vết Mưa"` | Tạo phiên trên playlist đang mở và chốt bài cuối |
| `focus 50m --no-repeat` | Mỗi bài tối đa một lượt |
| `sleep 30m` hoặc `sleep off` | Hẹn giờ hoặc hủy tự dừng |
| `theme cyberpunk`, `wallpaper rain`, `wave pixel` | Đổi màu, cảnh nền hoặc sóng âm |
| `volume 65`, `prev`, `next`, `pause` | Điều khiển trình phát |
| `room`, `sync`, `help` | Mở toàn màn hình, đồng bộ, tra cứu lệnh |

**F** chuyển sang phòng nghe toàn màn hình. Trong **Tùy chỉnh**, chọn cảnh thành phố neon, mưa đêm, bầu trời theo giờ địa phương hoặc ảnh tĩnh. Tắt chuyển động để giữ hình nền và đồ thị yên.

### Đồng bộ hai thiết bị

1. Chọn **Đồng bộ thiết bị → Bật đồng bộ trên máy này** ở máy có thư viện bạn muốn dùng.
2. Nhấn **Hiện mã ghép và QR**. Quét bằng camera máy thứ hai hoặc dán mã vào **Đồng bộ thiết bị** trên máy đó. Chọn **Ghép và gộp thư viện**. Chỉ ghép với mã của chính bạn.
3. Các lần chỉnh sửa tiếp theo được tự động gửi sau khoảng hai giây. DevTune kiểm tra khi mở trang, trở lại tab, khi có mạng và định kỳ khi tab đang hiện. Nhấn **Đồng bộ ngay** để lấy thay đổi ngay trên máy thứ hai.

Ứng dụng đồng bộ tên, ảnh đại diện, giao diện, thông tin bài YouTube và bài mẫu, playlist, thứ tự, lượt lặp và mục yêu thích. File trên máy, lịch sử nghe và lệnh, mức âm lượng, nút lặp playlist, vị trí nghe, hẹn giờ và phiên Focus ở lại trên từng thiết bị. Khi cùng sửa, DevTune đối chiếu hai phiên bản với lần đồng bộ gần nhất để gộp các thay đổi độc lập. Hai thay đổi cùng một trường có thể ghi đè nhau.

Mã ghép được tạo ngẫu nhiên và lưu trong trình duyệt. **Ai có mã đều có thể đọc, sửa hoặc xóa bản đồng bộ**. Khi mất mã và không còn thiết bị ghép, máy chủ không thể khôi phục mã. Không gửi mã hoặc ảnh QR cho người khác. **Ngắt kết nối** quên mã trên máy hiện tại. **Xóa bản trên mây** cần xác nhận và giữ bản cục bộ trên từng máy.

Máy chủ lưu dữ liệu đã mã hóa trong [Vercel Blob riêng tư](https://vercel.com/docs/vercel-blob/using-blob-sdk). Web Crypto dùng HKDF để tách khóa AES-GCM khỏi thông tin xác thực. Mỗi lần ghi dùng IV ngẫu nhiên mới. Mã ghép nằm sau dấu thăng trong URL QR và được xóa khỏi thanh địa chỉ khi mở. Máy chủ nhận dữ liệu mã hóa tối đa 384 KiB mỗi thư viện và dùng ETag để phát hiện ghi đồng thời.

Để tự triển khai, liên kết một Blob Store riêng tư và cấp `BLOB_READ_WRITE_TOKEN` cho Vercel Function. Không thêm tiền tố `VITE_` vào biến này. Máy chủ Vite tại cổng 5217 chuyển tiếp yêu cầu đồng bộ đến bản Vercel của dự án. Nếu tạo bản riêng, thay đích trong `vite.config.ts` và URL ghép mặc định trong `src/sync/SyncPanel.tsx`.

## Âm thanh và hình ảnh

Trình phát sử dụng [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). Video chạy ngay trong khung cạnh bìa playlist hoặc bên dưới bìa trên màn hình nhỏ. YouTube cần kết nối Internet. Một số video giới hạn quyền phát nhúng, khu vực hoặc tài khoản. Trình duyệt có thể yêu cầu nhấn trực tiếp trong khung video. Khi thêm link, ứng dụng lấy tiêu đề qua oEmbed và đọc thời lượng từ trình phát trước khi phát. Tiêu đề playlist hiển thị tổng một lượt và tổng gồm các lượt lặp nếu khác nhau. Video trực tiếp và bài chưa có dữ liệu được đánh dấu riêng. Nhấn vào số bài chưa rõ thời lượng để thử lại. Sóng âm của YouTube là hoạt ảnh minh họa, phần đã phát và thao tác tua dựa trên thời gian thực của video.

Tám tệp MP3 mẫu lấy từ [Open Lo-Fi của btahir](https://github.com/btahir/open-lofi) theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Danh mục và biên độ RMS theo từng đoạn lưu trong `src/demo.json`. Hiệu ứng cho nhạc mẫu và nhạc từ máy dùng Web Audio để phản hồi theo tín hiệu âm thanh lúc phát. Tùy chọn giảm chuyển động của hệ thống được tôn trọng.

Ảnh bìa được tạo bằng ImageGen tích hợp. Xem [prompt và đường dẫn tài sản](docs/artwork.md).
