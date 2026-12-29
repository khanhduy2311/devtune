<h1 align="center">
  <a href="https://devtune-six.vercel.app/">
    <img src="docs/devtune.png" width="100%" alt="DevTune">
  </a>
</h1>

<p align="center">
  Tạo playlist từ link YouTube và nhạc trên máy. Đặt số lượt phát riêng cho từng bài.
</p>

<p align="center">
  <a href="https://devtune-six.vercel.app/"><strong>Mở DevTune</strong></a> ·
  <a href="https://devtune-six.vercel.app/?playlist=test" title="9 bài YouTube, tổng cộng 40:09">Nghe thử</a> ·
  <a href="#chạy-trên-máy">Chạy trên máy</a>
</p>

<p align="center">
  <picture>
    <source media="(max-width: 540px)" srcset="docs/mobile.png">
    <img src="docs/desktop.png" width="100%" alt="Midnight Code đang phát 2 AM Debug Loop ở lượt đầu trong ba lượt. Tổng thời lượng tính cả lặp là 25:03.">
  </picture>
</p>

*Midnight Code* dài 21:07. Bấm vào `1×` cạnh *2 AM Debug Loop* rồi nhập `3`. Tổng thời lượng tăng lên **25:03**. Hết lượt thứ ba, DevTune tự chuyển sang *Last Train Home*.

Chọn **Tạo playlist** rồi dán các link YouTube, mỗi link một dòng. Bấm biểu tượng tệp nhạc cạnh ô nhập để thêm bài từ máy. Muốn đổi thứ tự, dùng hai mũi tên ngay trên từng hàng.

## Xếp nhạc cho 25 phút

Trong *Midnight Code*, mở Music Terminal bằng <kbd>Ctrl</kbd> + <kbd>K</kbd> (trên Mac dùng <kbd>⌘</kbd> + <kbd>K</kbd>). Gõ lệnh rồi nhấn <kbd>Enter</kbd>.

```text
focus 25m --end "Cursor After Midnight"
```

Focus chọn 6 trong 8 bài mẫu, xếp thành 9 lượt vừa tròn **25:00** và dành *Cursor After Midnight* cho lượt cuối. Nếu bạn bỏ qua một bài, Focus tính lại thời gian và xếp lại hàng đợi. Playlist gốc vẫn giữ số lượt bạn đã đặt.

<p align="center">
  <img src="docs/terminal.png" width="32%" alt="Music Terminal gợi ý ba kiểu sóng âm khi gõ wave">
  <img src="docs/focus.png" width="32%" alt="Focus Mode xếp sáu bài vừa đủ 25 phút, với Cursor After Midnight ở cuối">
  <img src="docs/room.png" width="32%" alt="Phòng nghe toàn màn hình với nền thành phố lúc hoàng hôn và sóng âm dạng dải">
</p>

| Lệnh | Kết quả |
| --- | --- |
| `play sunset` | Phát *Sunset Offbeat* trong danh sách mẫu |
| `repeat 3` | Phát 3 lượt, tính cả lượt đang nghe |
| `wave ribbon` | Đổi sang sóng âm dạng dải |
| `room` | Mở phòng nghe toàn màn hình (phím <kbd>F</kbd>) |
| `sleep 30m` | Tạm dừng sau 30 phút, kể cả giữa bài |

[Hướng dẫn](docs/guide.md) · [Phím tắt](docs/guide.md#phím-tắt) · [Khi chuyển tab](docs/guide.md#khi-chuyển-tab)

## Thư viện của bạn

Mặc định, DevTune lưu thư viện trong trình duyệt. Bạn có thể [ghép điện thoại với máy tính](docs/guide.md#đồng-bộ-thiết-bị) bằng mã QR để đồng bộ playlist, lượt phát và giao diện. Tệp nhạc trên máy không được tải lên máy chủ.

## Chạy trên máy

DevTune dùng React, TypeScript và Vite. Để chạy dự án, bạn cần Node.js 22.19 trở lên và npm.

```sh
git clone https://github.com/khanhduy2311/devtune.git
cd devtune
npm ci
npm run dev -- --host 127.0.0.1
```

Mở [127.0.0.1:5217](http://127.0.0.1:5217/). Trên Windows, bạn cũng có thể nhấp đúp [DevTune.cmd](DevTune.cmd) trong thư mục dự án.

`npm test` chạy bộ kiểm thử. `npm run build` kiểm tra TypeScript và tạo bản web trong `dist/`. Xem [hướng dẫn triển khai](docs/deployment.md) để cấu hình đồng bộ và GitHub Actions.

[![Trạng thái triển khai DevTune trên nhánh main](https://github.com/khanhduy2311/devtune/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/khanhduy2311/devtune/actions/workflows/deploy.yml)

## Nguồn nhạc và hình ảnh

Tám bản nhạc mẫu lấy từ [Open Lo-Fi của btahir](https://github.com/btahir/open-lofi) theo [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Video YouTube chạy qua [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference).

[Cảnh thành phố và chú mèo](src/city.ts) được vẽ bằng Canvas. [Ảnh bìa tĩnh](docs/artwork.md) được tạo bằng ImageGen.
