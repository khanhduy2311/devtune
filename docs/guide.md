[DevTune](../README.md) / Hướng dẫn sử dụng

# Nghe nhạc với DevTune

[Mở ứng dụng](https://devtune-six.vercel.app/) · [Music Terminal](#music-terminal) · [Phím tắt](#phím-tắt) · [Đồng bộ thiết bị](#đồng-bộ-thiết-bị)

**Midnight Code** có sẵn 8 bản lo-fi để nghe thử. [Playlist test](https://devtune-six.vercel.app/?playlist=test) gồm 9 video YouTube, tổng cộng 40:09. Mở liên kết để xem danh sách rồi nhấn **Phát tất cả** khi muốn nghe.

DevTune thêm *test* vào thư viện một lần. Nếu bạn đổi tên, sắp xếp lại hoặc xóa playlist, lần mở sau sẽ giữ thay đổi đó. [Danh sách công khai](../src/test-playlist.json) lưu mã video và thông tin từng bài.

## Thêm nhạc

Chọn **Tạo playlist**, đặt tên và chọn ảnh bìa. Dán một hoặc nhiều link vào ô YouTube. Bạn có thể tách các link bằng dấu cách, dấu phẩy hoặc xuống dòng. Nếu tất cả đều hợp lệ, DevTune thêm các bài vào đầu playlist theo đúng thứ tự đã dán. Khi gõ link thủ công, nhấn <kbd>Enter</kbd> hoặc nút **+**.

DevTune nhận link video thông thường, youtu.be, YouTube Music, Shorts, live và embed. Nếu địa chỉ có cả mã video lẫn mã playlist, ứng dụng chỉ thêm video đó. Để nhập nhiều bài, hãy dán từng link video thay vì đường dẫn chung của playlist YouTube.

Nút **Thêm tệp nhạc từ máy** mở trình chọn tệp. DevTune lưu một bản sao trong IndexedDB của trình duyệt. Nếu xóa dữ liệu trang, bạn sẽ mất thư viện cục bộ và các bản sao này. Tệp gốc trên máy vẫn còn.

## Lượt phát và thứ tự

| Bạn muốn | Thao tác |
| --- | --- |
| Nghe một bài nhiều lần | Bấm **+**, **−** hoặc bấm vào số lượt để nhập từ 1 đến 99. Mức `3×` tính cả lần phát đầu. |
| Đưa bài lên trên hoặc xuống dưới | Bấm mũi tên ngay trên hàng của bài đó. |
| Dừng ở cuối danh sách | Tắt **Lặp cả danh sách** trên thanh phát. DevTune ghi nhớ lựa chọn này trên thiết bị. |
| Đổi tên, gỡ bài hoặc thêm vào playlist khác | Mở menu **⋯** của bài. Xóa khỏi **Thư viện** sẽ gỡ bài khỏi mọi playlist. |

Số lượt bạn đặt cho một bài áp dụng cho mọi playlist chứa bài đó. Focus tự tính lượt phát cho từng phiên.

**Tổng** tính mỗi bài một lần. **Gồm lặp** tính cả các lượt phát thêm và chỉ hiện khi hai con số khác nhau. Khi nhận link, DevTune lấy tên video qua oEmbed và đọc thời lượng từ trình phát YouTube. Nhấn vào số bài chưa rõ thời lượng để thử lại. Với video trực tiếp, trình phát chờ buổi phát kết thúc rồi mới chuyển lượt.

## Khi chuyển tab

Chọn bài hoặc nhấn **Phát tất cả**, chờ nhạc bắt đầu rồi chuyển tab. Giữ tab DevTune mở. Nút **Nổi** dành cho lúc bạn muốn xem video trong một cửa sổ nhỏ trên trình duyệt có hỗ trợ.

DevTune gửi các video YouTube liên tiếp cùng số lượt đã đặt vào [một hàng đợi của YouTube](https://developers.google.com/youtube/iframe_api_reference#loadPlaylist). Tệp nhạc trên máy và nhạc mẫu dùng trình phát âm thanh riêng.

- Khi chuyển từ tệp âm thanh sang YouTube hoặc khởi động lại sau lỗi, [khung video cần hiển thị](https://developers.google.com/youtube/terms/required-minimum-functionality#autoplay_and_scripted_playbacks). Bấm vào tên bài trên thanh phát để trở về khung video.
- Nếu trình duyệt chặn lần phát đầu, chọn **Nhấn Phát** trên thanh tiêu đề video. [Một số video bị gỡ, đặt riêng tư hoặc tắt quyền nhúng](https://developers.google.com/youtube/iframe_api_reference#onError). Quyền xem cũng có thể phụ thuộc vào khu vực hoặc tài khoản.
- YouTube cần kết nối mạng. Chế độ tiết kiệm pin, khóa màn hình hoặc cho máy ngủ có thể tạm dừng trình duyệt.

## Focus Mode

Mở playlist, chọn **Focus**, đặt thời gian từ 1 đến 180 phút và chọn bài kết nếu muốn. Có sẵn các mốc 15, 25, 45 và 50 phút. Bỏ chọn **Tối đa 2 lượt/bài** để mỗi bài chỉ xuất hiện một lần.

Focus chọn các bài trọn vẹn có tổng thời lượng gần nhất với thời gian đã đặt mà vẫn nằm trong giới hạn đó. Nếu hai cách xếp dài bằng nhau, [thuật toán](../src/focus.ts) ưu tiên cách ít lặp hơn. Mỗi lần bạn chuyển sang bài tiếp theo, Focus tính lại phần nhạc còn lại. Nhạc dừng ở cuối phiên.

Thời lượng dự kiến chỉ tính thời gian của các bài hát. Quảng cáo, thời gian tải và các lần tạm dừng có thể khiến phiên kết thúc muộn hơn.

## Music Terminal

Nhấn <kbd>Ctrl</kbd> + <kbd>K</kbd> hoặc <kbd>⌘</kbd> + <kbd>K</kbd>. Trên điện thoại, chạm vào dấu nhắc `>_` ở ô tìm kiếm. Dùng <kbd>↑</kbd> <kbd>↓</kbd> để chọn gợi ý, <kbd>Tab</kbd> để điền và <kbd>Enter</kbd> để chạy.

| Lệnh | Tác dụng |
| --- | --- |
| `play An Thần` | Tìm và phát theo tên bài hoặc playlist. Có thể gõ không dấu. |
| `shuffle test` | Phát trộn playlist *test*. |
| `repeat 5` | Đặt tổng số lượt của bài đang nghe thành 5. |
| `focus 25m --end "Vết Mưa"` | Dành bài cuối cho *Vết Mưa* khi đang mở *test*. |
| `focus 50m --no-repeat` | Xếp tối đa một lượt mỗi bài cho phiên 50 phút. |
| `focus stop` | Kết thúc phiên Focus. |
| `sleep 30m`, `sleep off` | Hẹn giờ tạm dừng hoặc hủy hẹn giờ. |
| `volume 65`, `prev`, `next`, `pause` | Chỉnh âm lượng, về bài trước, chuyển bài, tạm dừng. |
| `theme cyberpunk`, `wallpaper rain`, `wave pixel` | Đổi màu chủ đạo, bật cảnh mưa đêm hoặc chuyển sang sóng pixel. |
| `room`, `sync`, `help` | Mở phòng nghe, bảng đồng bộ hoặc danh sách lệnh. |

Terminal lưu tối đa 12 lệnh gần đây trên máy. Bấm biểu tượng thùng rác trong Terminal để xóa lịch sử.

## Phím tắt

Nếu đang gõ trong ô tìm kiếm, nhấn <kbd>Esc</kbd> trước khi dùng phím tắt.

| Phím | Thao tác |
| --- | --- |
| <kbd>Space</kbd> | Phát hoặc tạm dừng |
| <kbd>←</kbd> <kbd>→</kbd> | Tua lùi hoặc tiến 5 giây |
| <kbd>Shift</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Bài trước hoặc bài tiếp theo |
| <kbd>↑</kbd> <kbd>↓</kbd> | Tăng hoặc giảm âm lượng 5% |
| <kbd>M</kbd> | Tắt hoặc bật tiếng |
| <kbd>W</kbd> | Đổi giữa sóng cột, dải và pixel |
| <kbd>F</kbd> | Mở hoặc thoát phòng nghe toàn màn hình |

Trong **Tùy chỉnh**, bạn có thể đổi tên, ảnh đại diện, màu, kiểu sóng âm và hình nền. DevTune tích hợp sẵn hai phông chữ JetBrains Mono và Inter. Chọn **Theo giờ** để bầu trời đổi màu theo giờ địa phương. Các cảnh khác gồm thành phố neon, mưa đêm và ảnh tĩnh.

Với nhạc mẫu và tệp trên máy, [sóng âm](../src/wave.ts) phản hồi theo tín hiệu qua Web Audio. [Danh mục nhạc mẫu](../src/demo.json) lưu sẵn biên độ RMS theo từng đoạn. Với YouTube, sóng là hoạt ảnh minh họa. Vị trí phát và thao tác tua vẫn theo thời gian của video. Có thể tắt chuyển động trong ứng dụng hoặc chọn giảm chuyển động trong hệ điều hành.

## Đồng bộ thiết bị

**Giữ kín mã ghép và ảnh QR.** Người có mã có thể đọc, sửa hoặc xóa bản đồng bộ. Nếu mất mã và không còn thiết bị nào đã ghép, máy chủ không thể khôi phục mã.

1. Trên máy có thư viện bạn muốn dùng, chọn **Đồng bộ thiết bị** rồi **Bật đồng bộ trên máy này**.
2. Nhấn **Hiện mã ghép và QR**. Trên máy thứ hai, quét QR bằng camera hoặc dán mã vào **Đồng bộ thiết bị**.
3. Xác nhận **Ghép và gộp thư viện**. Chỉ dùng mã của chính bạn.

| Đồng bộ giữa các máy | Giữ riêng trên từng máy |
| --- | --- |
| Playlist, thứ tự, lượt phát từng bài, mục yêu thích, thông tin bài mẫu và video YouTube | Tệp nhạc cá nhân, lịch sử nghe, lịch sử lệnh |
| Tên, ảnh đại diện, phông chữ, màu, sóng âm, hình nền và tùy chọn chuyển động | Âm lượng, chế độ lặp cả danh sách, vị trí nghe, hẹn giờ, phiên Focus |

DevTune gửi thay đổi sau khoảng hai giây. Ứng dụng kiểm tra khi mở trang, khi quay lại tab, khi có mạng trở lại và định kỳ khi tab đang hiện. Nhấn **Đồng bộ ngay** trên máy thứ hai để lấy bản mới nhất.

Nếu hai máy cùng chỉnh sửa, DevTune so sánh từng bản với lần đồng bộ gần nhất để gộp các thay đổi độc lập. Hai lần sửa cùng một trường có thể ghi đè nhau.

**Ngắt kết nối** quên mã trên máy hiện tại. **Xóa bản trên mây** cần xác nhận, ngừng đồng bộ trên các máy đã ghép và giữ nguyên từng thư viện cục bộ.

[Quay lại README](../README.md) · [Cấu hình máy chủ đồng bộ](deployment.md#đồng-bộ-trên-vercel)
