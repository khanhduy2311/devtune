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
  <a href="https://devtune-six.vercel.app/?focus=1">Mở Focus</a> ·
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

## Một phiên tập trung

[Mở phòng Focus](https://devtune-six.vercel.app/?focus=1), viết một việc rồi nhấn <kbd>Enter</kbd>. Ghim việc muốn làm trước. Khi bạn đánh dấu xong dưới đồng hồ, DevTune hiện việc tiếp theo.

<p align="center">
  <a href="https://devtune-six.vercel.app/?focus=1">
    <img src="docs/focus-space.png" width="100%" alt="Đồng hồ đếm ngược trên cửa sổ nhìn ra bến cảng. Bên phải là danh sách việc và sổ ghi chú, bên dưới là thanh phát nhạc.">
  </a>
</p>

Mặc định mỗi phiên dài **25 phút**. Bấm vào đồng hồ để đổi thời lượng, bật chuông hoặc cho chạy liền bốn phiên xen kẽ giờ nghỉ. Chọn **Xếp nhạc** nếu muốn nghe một danh sách vừa với khoảng thời gian còn lại.

Chưa biết cần bao lâu để sửa xong một lỗi? Chọn **Flowtime** để đếm từ 0. Khi bấm **Xong**, DevTune trừ thời gian đã tạm dừng rồi gợi ý một khoảng nghỉ. **Mini Focus** giữ đồng hồ, việc đang làm và nút phát nhạc trong một cửa sổ nhỏ.

<p align="center">
  <img src="docs/ambient-mixer.png" width="30%" alt="Ba kênh tiếng mưa, bàn phím và lò sưởi cùng phát">
  <img src="docs/focus-analytics.png" width="34%" alt="Bản đồ 365 ngày và thống kê Pomodoro, Flowtime với dữ liệu minh họa">
  <img src="docs/pixel-garden.png" width="32%" alt="Pet đi giữa năm chậu cây đã trưởng thành trong Pixel Garden">
</p>

Gõ `mode coding` ở Music Terminal để mở bàn làm việc buổi tối, hoặc tự phối năm âm nền rồi lưu cả phòng bằng `workspace save midnight`. Mỗi phiên hoàn tất giúp cả vườn lớn thêm một bước.

Ghi chú và việc tự lưu theo tài khoản trên máy. Để dùng chung sổ tay, bật **Focus → Đồng bộ → Bật đồng bộ sổ tay** trên từng thiết bị. Nhật ký ngày có tệp Markdown riêng. [Hướng dẫn Focus](docs/guide.md#focus-mode)

## Xếp nhạc cho 25 phút

Trong *Midnight Code*, mở Music Terminal bằng <kbd>Ctrl</kbd> + <kbd>K</kbd> (trên Mac dùng <kbd>⌘</kbd> + <kbd>K</kbd>). Gõ lệnh rồi nhấn <kbd>Enter</kbd>.

```text
focus 25m --end "Cursor After Midnight"
```

Focus chọn 6 trong 8 bài mẫu, xếp thành 9 lượt vừa tròn **25:00** và dành *Cursor After Midnight* cho lượt cuối. Nếu bạn bỏ qua một bài, Focus tính lại thời gian và xếp lại hàng đợi. Playlist gốc vẫn giữ số lượt bạn đã đặt.

<p align="center">
  <img src="docs/terminal.png" width="32%" alt="Music Terminal gợi ý ba kiểu sóng âm khi gõ wave">
  <img src="docs/focus.png" width="32%" alt="Xếp nhạc Focus chọn sáu bài vừa đủ 25 phút, với Cursor After Midnight ở cuối">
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

## Từ lịch nghe đến playlist

Gõ `analytics` để xem tuần này bạn nghe gì nhiều nhất. Chọn **Tạo Smart Playlist** ngay trên bảng xếp hạng để lưu 25 bài đứng đầu. Mỗi ngày danh sách sẽ tính lại theo 7 ngày gần nhất. Đổi sang 30 hoặc 365 ngày nếu bạn muốn nhìn xa hơn.

<p align="center">
  <img src="docs/analytics.png" width="43%" alt="Music Analytics với lịch nghe 365 ngày và bảng xếp hạng theo số phút">
  <img src="docs/smart-playlist.png" width="54%" alt="Bộ lọc Top 25 trong 7 ngày, xếp theo thời gian nghe và xem trước 8 bài">
</p>

*Ảnh minh họa dùng lịch nghe mẫu.* [Music Analytics](docs/guide.md#music-analytics) bắt đầu ghi khi bạn nghe trên trình duyệt này. Có thể tạm ngừng, tải CSV theo ngày hoặc xóa thống kê.

Gõ `smart` để tự ghép điều kiện. Thử chọn **Đã thích**, đặt **Tối đa** là `4:00` rồi thêm tâm trạng **Thư giãn**. Lần sau bạn thả tim một bài phù hợp, [Smart Playlist](docs/guide.md#smart-playlist) sẽ tự thêm bài đó.

## Mang thư viện sang máy khác

Mở **YouTube → Đăng nhập bằng Google** để lưu playlist, bài yêu thích, lượt lặp và giao diện theo tài khoản. Chọn **Đăng nhập và liên kết YouTube** nếu muốn mở thêm playlist của kênh và *Video đã thích*. Bấm **Lưu bản sao để sửa** để sắp xếp lại các bài trong DevTune. [Cách nhập từ YouTube](docs/guide.md#google-và-youtube)

Muốn giữ một bản riêng? Gõ `backup` để tải [tệp SQLite](docs/guide.md#sao-lưu-sqlite) có link, tiêu đề, thời lượng và thứ tự bài. Bạn có thể đặt mật khẩu cho tệp. Thư viện khách vẫn dùng được [mã QR](docs/guide.md#đồng-bộ-thiết-bị). Video và tệp nhạc cá nhân không được tải lên kho đồng bộ.

## Góc nghe nhạc

<p align="center">
  <img src="docs/theme-studio.png" width="46%" alt="Theme Studio với nền thành phố neon, mã màu HEX, lựa chọn phông chữ và ba kiểu sóng">
  <img src="docs/pixel-pet.png" width="49%" alt="Bảng chọn 12 thú cưng của Pixel Pet, với cáo Maple đội mầm non và đeo khăn quàng đỏ">
</p>

Gõ `studio` để thử 12 bảng màu, chỉnh màu nhấn, độ trong suốt, phông chữ, nền và sóng âm.

Gõ `pet` hoặc bấm vào thú cưng trên mái nhà để mở [Pixel Pet](docs/guide.md#pixel-pet). Cả 12 thú cưng và 18 phụ kiện đều miễn phí, dùng được ngay cả khi nghe ở chế độ khách. Mỗi con nhớ tên, màu và bộ đồ riêng.

Gõ `universe` để mời tối đa 4 bạn vào [Pet Universe](docs/guide.md#pet-universe). Kéo để đổi chỗ, chọn **Chuyền bóng** hoặc mở toàn cảnh để nghe nhạc cùng cả nhóm. Mỗi phòng nhớ riêng ba món bạn đặt trên kệ.

<p align="center">
  <img src="docs/pet-universe.png" width="78%" alt="Mèo, cáo, axolotl và rồng nghe nhạc trong vườn anh đào của Pet Universe">
</p>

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

[Cảnh thành phố](src/city.ts) được vẽ bằng Canvas. [Thú cưng](src/PetSprite.tsx) và [phụ kiện](src/PetGear.tsx) dùng SVG trên lưới 40 × 40. [Ảnh bìa tĩnh và góc học tập trong Focus](docs/artwork.md) được tạo bằng ImageGen.

[Pixel Garden](src/desk/landscape.ts) kết hợp Canvas với [cây vẽ bằng SVG](src/desk/Plant.tsx). Năm [âm nền](public/ambience) được tạo bằng Sound, cân âm lượng và nối vòng để phát trong trình duyệt.
