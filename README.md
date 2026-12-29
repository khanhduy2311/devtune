# DevTune

Trình phát cá nhân viết bằng React, TypeScript và Vite. Giao diện tiếng Việt, font JetBrains Mono và Inter tích hợp sẵn.

[Mở DevTune](https://devtune-six.vercel.app/) · [Album test](https://devtune-six.vercel.app/?playlist=test) · [Máy tính](docs/desktop.png) · [Điện thoại](docs/mobile.png)

Album **test** gồm 9 liên kết YouTube với tổng thời lượng **40:09**. Khi mở liên kết album, bạn có thể xem danh sách trước khi nhấn phát. Bản đăng công khai chỉ chứa thông tin bài hát và mã video trong `src/test-playlist.json`. Ứng dụng thêm album một lần vào thư viện trình duyệt. Sau đó, bạn có thể sắp xếp, đổi tên hoặc xóa như các playlist khác. Các chỉnh sửa cá nhân sẽ ở lại trên trình duyệt đang dùng.

## Mở trên Windows

Nhấp đúp **DevTune.cmd** và giữ cửa sổ máy chủ mở khi nghe. Nếu máy chủ đã chạy, tệp này sẽ mở lại [DevTune](http://127.0.0.1:5217/). Sử dụng cùng trình duyệt và cùng địa chỉ để giữ nguyên dữ liệu.

Khi cài trên máy khác, dùng Node.js 22.19 trở lên. Chạy `npm ci` rồi `npm run dev -- --host 127.0.0.1`. Chạy `npm test` để kiểm tra logic và `npm run build` để tạo trang tĩnh trong thư mục dist. Phục vụ thư mục đó qua HTTP hoặc HTTPS ở thư mục gốc của tên miền.

## Nghe nhạc

- Chọn **Tạo playlist**, nhập tên, chọn ảnh bìa. Dán các đường dẫn video vào ô YouTube, mỗi link cách nhau bằng dấu cách, dấu phẩy hoặc xuống dòng. Nếu toàn bộ liên kết đều hợp lệ, ứng dụng thêm ngay khi dán. Khi nhập thủ công, nhấn Enter hoặc nút cộng. Nhóm bài mới nằm ở đầu danh sách theo thứ tự đầu vào.
- Hỗ trợ URL video YouTube thông thường, youtu.be, YouTube Music, Shorts, live và embed. Link có cả mã video và mã playlist chỉ thêm video đó. Link chỉ có mã playlist chưa được hỗ trợ.
- Chọn bài hoặc **Phát tất cả**. Dùng nút cộng, trừ hoặc nhấn vào số để chọn từ 1 đến 99 lượt. Giá trị áp dụng cho cùng bài hát ở mọi playlist. Chọn 3 để phát tổng cộng 3 lần, bao gồm lần đầu. Nút lặp dưới thanh phát điều khiển cả hàng đợi. Phát trực tiếp cần kết thúc thì mới chuyển lượt.
- Nhấn **↑** hoặc **↓** ngay trên từng hàng để di chuyển bài. Menu ba chấm cho phép đổi tên, thêm vào playlist khác hoặc gỡ bài. Xóa khỏi thư viện sẽ xóa bài ở tất cả playlist.
- Chọn **Thêm tệp nhạc từ máy** bên cạnh ô YouTube để nghe tệp âm thanh cá nhân. Các tệp được lưu trong IndexedDB của trình duyệt và không tải lên máy chủ. Khi xóa dữ liệu trang, bạn sẽ mất các thay đổi cá nhân và bản nhạc lưu trong trình duyệt. Tệp gốc trên máy vẫn còn nguyên.
- Nhấn **Ctrl K** để tìm, **Space** để phát hoặc tạm dừng, **M** để bật hoặc tắt tiếng và **W** để đổi giữa cột sóng, dải sóng và pixel. Phím trái và phải tua 5 giây, giữ Shift để chuyển bài. Mục **Tùy chỉnh** cho phép thay màu, ảnh đại diện, tên, kiểu chữ và hiệu ứng chuyển động.

## Âm thanh và hình ảnh

Trình phát sử dụng [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). Video chạy ngay trong khung cạnh bìa playlist hoặc bên dưới bìa trên màn hình nhỏ. YouTube cần kết nối Internet. Một số video giới hạn quyền phát nhúng, khu vực hoặc tài khoản. Trình duyệt có thể yêu cầu nhấn trực tiếp trong khung video. Khi thêm link, ứng dụng lấy tiêu đề qua oEmbed và đọc thời lượng từ trình phát trước khi phát. Tiêu đề playlist hiển thị tổng một lượt và tổng gồm các lượt lặp nếu khác nhau. Video trực tiếp và bài chưa có dữ liệu được đánh dấu riêng. Nhấn vào số bài chưa rõ thời lượng để thử lại. Sóng âm của YouTube là hoạt ảnh minh họa, phần đã phát và thao tác tua dựa trên thời gian thực của video.

Tám tệp MP3 mẫu lấy từ [Open Lo-Fi của btahir](https://github.com/btahir/open-lofi) theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Danh mục và biên độ RMS theo từng đoạn lưu trong `src/demo.json`. Hiệu ứng cho nhạc mẫu và nhạc từ máy dùng Web Audio để phản hồi theo tín hiệu âm thanh lúc phát. Tùy chọn giảm chuyển động của hệ thống được tôn trọng.

Ảnh bìa được tạo bằng ImageGen tích hợp. Xem [prompt và đường dẫn tài sản](docs/artwork.md).
