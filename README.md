# DevTune

Trình phát cá nhân viết bằng React, TypeScript và Vite. Giao diện tiếng Việt, font JetBrains Mono và Inter tích hợp sẵn.

## Mở trên Windows

Nhấp đúp **DevTune.cmd** và giữ cửa sổ máy chủ mở khi nghe. Nếu máy chủ đã chạy, tệp này sẽ mở lại [DevTune](http://127.0.0.1:5217/). Sử dụng cùng trình duyệt và cùng địa chỉ để giữ nguyên dữ liệu.

Khi cài trên máy khác, dùng Node.js 22.19 trở lên. Chạy `npm ci` rồi `npm run dev -- --host 127.0.0.1`. Chạy `npm test` để kiểm tra logic và `npm run build` để tạo trang tĩnh trong thư mục dist. Phục vụ thư mục đó qua HTTP hoặc HTTPS ở thư mục gốc của tên miền.

## Nghe nhạc

- Chọn **Tạo playlist**, nhập tên, chọn ảnh bìa. Dán các đường dẫn video vào ô YouTube, mỗi link cách nhau bằng dấu cách, dấu phẩy hoặc xuống dòng. Bấm Enter hoặc nút cộng. Ứng dụng giữ thứ tự đầu vào và đặt nhóm bài mới ở đầu danh sách.
- Hỗ trợ URL video YouTube thông thường, youtu.be, YouTube Music, Shorts, live và embed. Link có cả mã video và mã playlist chỉ thêm video đó. Link chỉ có mã playlist chưa được hỗ trợ.
- Chọn bài hoặc **Phát tất cả**. Dùng nút cộng, trừ hoặc nhấn vào số để chọn từ 1 đến 99 lượt. Giá trị áp dụng cho cùng bài hát ở mọi playlist. Chọn 3 để phát tổng cộng 3 lần, bao gồm lần đầu. Nút lặp dưới thanh phát điều khiển cả hàng đợi. Phát trực tiếp cần kết thúc thì mới chuyển lượt.
- Dùng menu ba chấm để đổi tên, xếp lại, thêm bài vào playlist khác hoặc gỡ khỏi danh sách. Xóa khỏi thư viện sẽ xóa bài ở tất cả playlist. Dữ liệu lưu cục bộ trên trình duyệt, không đồng bộ giữa thiết bị. Xóa dữ liệu trang sẽ làm mất thay đổi cá nhân.
- Nhấn **Ctrl K** để tìm, **Space** để phát hoặc tạm dừng, **M** để bật hoặc tắt tiếng. Phím trái và phải tua 5 giây, giữ Shift để chuyển bài. Mục **Tùy chỉnh** cho phép thay màu, ảnh đại diện, tên, kiểu chữ và hiệu ứng chuyển động.

## Âm thanh và hình ảnh

Trình phát sử dụng [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). Video chạy trong khung YouTube và cần Internet. Một số video giới hạn quyền phát nhúng, khu vực hoặc tài khoản. Trình duyệt có thể yêu cầu nhấn trực tiếp trong khung video. Tiêu đề được lấy qua oEmbed, thời lượng được lưu sau khi trình phát nhận thông tin video. Sóng âm của YouTube là hoạt ảnh minh họa, phần đã phát và thao tác tua dựa trên thời gian thực của video.

Tám tệp MP3 mẫu lấy từ [Open Lo-Fi của btahir](https://github.com/btahir/open-lofi) theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Danh mục và biên độ RMS theo từng đoạn lưu trong `src/demo.json`. Thanh tua hiển thị biên độ đã cách điệu với chuyển động trang trí.

Ảnh bìa được tạo bằng ImageGen tích hợp. Xem [prompt và đường dẫn tài sản](docs/artwork.md).
