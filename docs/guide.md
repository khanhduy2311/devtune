[DevTune](../README.md) / Hướng dẫn sử dụng

# Nghe nhạc với DevTune

[Mở ứng dụng](https://devtune-six.vercel.app/) · [Music Terminal](#music-terminal) · [Phím tắt](#phím-tắt) · [Đồng bộ thiết bị](#đồng-bộ-thiết-bị)

Trong thư viện khách, **Midnight Code** có sẵn 8 bản lo-fi để nghe thử. [Playlist test](https://devtune-six.vercel.app/?playlist=test) gồm 9 video YouTube, tổng cộng 40:09. Mở liên kết để xem danh sách rồi nhấn **Phát tất cả** khi muốn nghe.

DevTune thêm *test* vào thư viện một lần. Nếu bạn đổi tên, sắp xếp lại hoặc xóa playlist, lần mở sau sẽ giữ thay đổi đó. [Danh sách công khai](../src/test-playlist.json) lưu mã video và thông tin từng bài.

## Thêm nhạc

Chọn **Tạo playlist**, đặt tên và chọn ảnh bìa. Dán một hoặc nhiều link vào ô YouTube. Bạn có thể tách các link bằng dấu cách, dấu phẩy hoặc xuống dòng. Nếu tất cả đều hợp lệ, DevTune thêm các bài vào đầu playlist theo đúng thứ tự đã dán. Khi gõ link thủ công, nhấn <kbd>Enter</kbd> hoặc nút **+**.

DevTune nhận link video thông thường, youtu.be, YouTube Music, Shorts, live và embed. Nếu địa chỉ có cả mã video lẫn mã playlist, ứng dụng chỉ thêm video đó. Để nhập toàn bộ, chọn **YouTube → Nhập playlist** rồi dán đường dẫn chia sẻ.

Nút **Thêm tệp nhạc từ máy** mở trình chọn tệp. DevTune lưu một bản sao trong IndexedDB của trình duyệt. Nếu xóa dữ liệu trang, bạn sẽ mất thư viện cục bộ và các bản sao này. Tệp gốc trên máy vẫn còn.

## Google và YouTube

- **Đăng nhập bằng Google** mở thư viện DevTune riêng. Tài khoản mới bắt đầu trống. Muốn mang theo playlist khách, tải bản sao SQLite trước khi đăng nhập rồi gộp tệp vào tài khoản.
- **Đăng nhập và liên kết YouTube** xin thêm quyền chỉ đọc. Nếu đã đăng nhập, chọn **Liên kết YouTube** với cùng tài khoản. Mở playlist của kênh hoặc **Video đã thích**. Chọn **Lưu bản sao để sửa** nếu muốn đổi thứ tự. Khi lưu danh sách đã thích, bạn có thể đánh dấu thêm các bài vào **Yêu thích** trên DevTune.
- [YouTube trả về playlist do kênh sở hữu](https://developers.google.com/youtube/v3/docs/playlists/list#mine). Với playlist của kênh khác mà bạn đã lưu, dùng link chia sẻ. [Xem sau và lịch sử xem](https://developers.google.com/youtube/v3/docs/playlistItems/list#errors) không đọc được qua API. Nếu có tệp CSV của từng playlist từ [Google Takeout](https://takeout.google.com/), hãy chọn tệp đã giải nén trong **Nhập playlist**. DevTune bỏ qua video trùng, đã gỡ, đặt riêng tư hoặc chặn nhúng khi API báo trạng thái đó.

Trong bảng YouTube, bấm tên tài khoản để đăng xuất, đổi tài khoản, gỡ quyền hoặc xóa dữ liệu DevTune. Đăng xuất vẫn giữ dữ liệu riêng trên trình duyệt. Trên máy dùng chung, dùng cửa sổ riêng tư và đóng tất cả cửa sổ đó sau khi đồng bộ xong.

## Sao lưu SQLite

1. Vào **Cài đặt → Sao lưu SQLite** hoặc dùng lệnh `backup`. Kiểm tra số bài, số playlist và mục yêu thích. Các playlist YouTube chỉ đang xem cần được lưu thành bản sao trước.
2. Chọn **Tải tệp SQLite** để giữ tệp chuẩn SQLite 3. Nếu muốn bảo vệ thông tin riêng, bật **Đặt mật khẩu cho tệp**. Cất mật khẩu riêng với tệp `.sqlite.enc`. DevTune không thể cấp lại mật khẩu.
3. Mở **Khôi phục**, chọn tệp DevTune tối đa 16 MB, nhập mật khẩu nếu có và kiểm tra số bài. Chọn **Gộp vào thư viện**. Các bài hiện có được giữ nguyên. Playlist đã đổi nội dung được giữ ở cả hai phiên bản. Bạn có thể lấy cả tên, giao diện, Pixel Pet và Pet Universe trong tệp.

Tệp lưu link, thông tin bài hát, nhãn và quy tắc Smart Playlist. Video, tệp nhạc trên máy, lịch sử, thống kê và thông tin đăng nhập không nằm trong bản sao. Giữ riêng tệp âm thanh gốc. Nếu video ngừng cho phép phát trên YouTube, bản sao chỉ giúp bạn tra lại thông tin bài. Nên giữ hai bản ở hai nơi và thử khôi phục định kỳ.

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

[Mở phòng Focus](https://devtune-six.vercel.app/?focus=1) hoặc chọn **Focus** cạnh nút phát trên playlist. Trên màn hình hẹp, tìm biểu tượng đồng hồ bấm giờ. Bạn có thể mở phòng khi đang nghe nhạc hoặc khi thư viện trống.

### Đếm giờ

1. Chọn **Tập trung** rồi nhấn **Bắt đầu**. Mặc định bạn làm việc 25 phút, nghỉ ngắn 5 phút và nghỉ dài 15 phút sau mỗi 4 phiên tập trung.
2. Bấm vào dãy số để đổi từng mốc từ 1 đến 180 phút, bật tắt chuông hoặc **Tự chuyển phiên**. Khi bật, đồng hồ tự chạy qua các lượt làm việc và nghỉ rồi dừng sau lượt nghỉ dài. Khi tắt, bạn tự bắt đầu lượt tiếp theo.
3. **Tạm dừng** giữ lại thời gian còn lại. **Đặt lại** đưa đồng hồ về đầu lượt. **Bỏ qua phiên** chọn lượt kế tiếp. Chỉ các lượt tập trung hoàn thành đủ giờ mới được cộng vào **Hôm nay**, theo ngày kết thúc.

Dùng nút hình ảnh để đổi cảnh, nút sổ tay để ẩn hoặc hiện bảng bên cạnh. Nhấn <kbd>F</kbd> để chuyển toàn màn hình nếu trình duyệt hỗ trợ. Nhấn <kbd>Esc</kbd> để rời ô soạn thảo, thu gọn hoặc quay về thư viện.

Đồng hồ vẫn chạy khi bạn về thư viện. Bấm thời gian cạnh ô tìm kiếm để quay lại. Khi tải lại trang, DevTune tính thời gian còn lại từ mốc kết thúc đã lưu. Nếu trình duyệt tạm ngưng tab hoặc máy ngủ, chuông có thể trễ hoặc im lặng. Khi mở lại, đồng hồ sẽ cập nhật theo thời gian đã trôi qua.

### Việc và ghi chú

- Gõ một việc rồi nhấn <kbd>Enter</kbd>. Bấm tên để sửa, dùng mũi tên để đổi thứ tự và ghim việc muốn làm trước. Mục tiêu hiện ngay dưới đồng hồ.
- Đánh dấu xong tại mục tiêu hoặc trong danh sách. **Dọn** cất các việc đã xong khỏi danh sách. Bấm mũi tên hoàn tác để lấy lại việc vừa xóa trước khi tải lại trang.
- Chọn **Ghi chú** trên điện thoại. Trên máy tính, bấm biểu tượng mở rộng nếu muốn dành cả bảng bên phải để viết.
- Nút tải xuống trong **Ghi chú** tạo tệp Markdown gồm nội dung ghi chú và danh sách việc kèm dấu hoàn thành.

Sổ tay, cảnh của phòng, đồng hồ và số phiên đã hoàn thành được lưu riêng cho khách và mỗi tài khoản trên trình duyệt này. Các mục đó không đồng bộ qua thiết bị và không nằm trong bản sao SQLite. Hãy tải tệp Markdown trước khi xóa dữ liệu trang.

### Xếp nhạc trong phòng

Chọn **Xếp nhạc** với playlist có bài. DevTune gợi ý số phút còn lại trên đồng hồ, làm tròn lên phút tiếp theo. Bạn có thể đặt 1 đến 180 phút và chọn bài kết. Bỏ chọn **Tối đa 2 lượt/bài** để mỗi bài chỉ xuất hiện một lần.

Khi đồng hồ đang chờ bắt đầu và hai thời lượng bằng nhau, chọn **Bắt đầu đồng hồ cùng nhạc** để khởi động cả hai. Sau đó bạn có thể tạm dừng nhạc và đồng hồ riêng. Nếu bạn đang nghe playlist thông thường, việc vào hay rời Focus vẫn giữ bài đang phát.

Focus chọn các bài trọn vẹn có tổng thời lượng gần nhất với thời gian đã đặt mà vẫn nằm trong giới hạn đó. Nếu hai cách xếp dài bằng nhau, [thuật toán](../src/focus.ts) ưu tiên cách ít lặp hơn. Mỗi lần bạn chuyển sang bài tiếp theo, Focus tính lại phần nhạc còn lại. Nhạc dừng sau lượt cuối của hàng đợi này.

Thời lượng dự kiến chỉ tính thời gian của các bài hát. Quảng cáo, thời gian tải và các lần tạm dừng có thể khiến phiên kết thúc muộn hơn.

## Music Analytics

Mở **Music Analytics** từ thanh bên hoặc gõ `analytics` trong Terminal. Chọn **7 ngày**, **30 ngày** hoặc **365 ngày** để đổi khoảng thời gian trên biểu đồ và bảng xếp hạng. Biểu đồ năm cộng thời gian theo tháng. Lịch bên dưới luôn hiển thị 365 ngày gần nhất. Chạm một ô để xem tổng thời gian và lượt nghe trong ngày đó. Trên bàn phím, dùng ↑ ↓ để đổi ngày, ← → để đổi tuần.

DevTune đo thời gian khi bài đang phát và vị trí phát tiến lên. Tua qua một đoạn không cộng thời lượng của đoạn đó. Mỗi lần phát được tính một lượt khi nghe đủ 10 giây, hoặc đủ nửa bài nếu bài ngắn hơn 20 giây. Tạm dừng rồi nghe tiếp vẫn là cùng một lượt. Chuỗi ngày nghe liên tiếp được tính đến hôm nay hoặc hôm qua nếu hôm nay bạn chưa nghe.

Chọn **Bài hát**, **Nghệ sĩ / Kênh** hoặc **Yêu thích** để xem thứ hạng theo thời gian nghe. Bấm vào bài để phát. Ở mục bài hát và yêu thích, chọn **Tạo Smart Playlist** để lưu tối đa 25 bài đứng đầu trong khoảng thời gian đang xem. Bạn có thể chỉnh lại giới hạn trước khi lưu.

Thống kê bắt đầu từ khi dùng phiên bản này và lưu riêng cho mỗi tài khoản trên trình duyệt hiện tại. Video YouTube chỉ mở xem được cộng vào tổng theo ngày. Bảng xếp hạng chỉ hiện các bài còn trong thư viện. Mở **Quản lý thống kê** cạnh nút đóng để tạm ngừng ghi, tải CSV theo ngày hoặc xóa dữ liệu thống kê. Danh sách **Gần đây** vẫn hoạt động độc lập.

## Smart Playlist

1. Mở **Smart Playlist** từ thanh bên hoặc gõ `smart`. Chọn một mẫu để bắt đầu, chẳng hạn **Tập trung**, hoặc tự đặt các điều kiện.
2. Kết hợp tên bài, nghệ sĩ, thể loại, tâm trạng, nguồn nhạc, lịch sử, thời lượng và trạng thái yêu thích. Mỗi bài cần thỏa mọi điều kiện đã chọn. Nhập `3:30` hoặc `3,5` cho 3 phút 30 giây. Khi có giới hạn thời lượng, DevTune bỏ qua buổi phát trực tiếp và bài chưa biết độ dài.
3. Chọn thứ tự, số bài tối đa và ảnh bìa. Xem số bài và tổng thời lượng rồi chọn **Tạo playlist**. Có thể lưu một bộ lọc chưa khớp bài nào. Khi bạn thêm bài phù hợp, danh sách sẽ tự cập nhật.

DevTune gợi ý thể loại và tâm trạng từ tên bài và tác giả. Mở **⋯ → Nhãn bài hát** trên một bài đã lưu để tự chọn nhãn. Đặt lại **Tự động** nếu muốn dùng gợi ý. Khi chỉ mở xem playlist YouTube, hãy lưu bài vào thư viện trước.

Với danh sách đã lưu, chọn **Sửa bộ lọc** để chỉnh điều kiện. Muốn kéo dài danh sách bằng tay hoặc dùng mũi tên đổi thứ tự, chọn **Tùy chọn playlist → Lưu thành playlist thường**. Hàng đợi đang phát được giữ ổn định ngay cả khi bài vừa nghe rời khỏi danh sách. Bấm **Phát tất cả** ở lần nghe kế tiếp để lấy kết quả mới.

Khi đồng bộ, các thiết bị nhận quy tắc và nhãn của bài đã lưu trong thư viện đồng bộ. Kết quả được tính lại dựa trên bài, tệp và lịch sử nghe có trên từng máy. Bộ lọc **Gần đây** dùng tối đa 100 bài vừa mở. Bộ lọc theo ngày và thứ tự nghe nhiều nhất dùng dữ liệu Music Analytics.

## Music Terminal

Nhấn <kbd>Ctrl</kbd> + <kbd>K</kbd> hoặc <kbd>⌘</kbd> + <kbd>K</kbd>. Trên điện thoại, chạm vào dấu nhắc `>_` ở ô tìm kiếm. Dùng <kbd>↑</kbd> <kbd>↓</kbd> để chọn gợi ý, <kbd>Tab</kbd> để điền và <kbd>Enter</kbd> để chạy.

| Lệnh | Tác dụng |
| --- | --- |
| `play An Thần` | Tìm và phát theo tên bài hoặc playlist. Có thể gõ không dấu. |
| `shuffle test` | Phát trộn playlist *test*. |
| `repeat 5` | Đặt tổng số lượt của bài đang nghe thành 5. |
| `focus` | Mở phòng tập trung với đồng hồ và sổ tay. |
| `focus 25m --end "Vết Mưa"` | Dành bài cuối cho *Vết Mưa* khi đang mở *test*. |
| `focus 50m --no-repeat` | Xếp tối đa một lượt mỗi bài cho phiên 50 phút. |
| `focus stop` | Dừng danh sách nhạc Focus. Đồng hồ vẫn chạy. |
| `sleep 30m`, `sleep off` | Hẹn giờ tạm dừng hoặc hủy hẹn giờ. |
| `volume 65`, `prev`, `next`, `pause` | Chỉnh âm lượng, về bài trước, chuyển bài, tạm dừng. |
| `theme cyberpunk`, `wallpaper rain`, `wave pixel` | Đổi màu chủ đạo, bật cảnh mưa đêm hoặc chuyển sang sóng pixel. |
| `room`, `sync`, `help` | Mở phòng nghe, bảng đồng bộ hoặc danh sách lệnh. |
| `studio`, `pet` | Mở Theme Studio hoặc tùy chỉnh Pixel Pet. |
| `analytics`, `smart`, `universe` | Mở thống kê, trình tạo Smart Playlist hoặc phòng pet. |
| `youtube`, `backup` | Mở thư viện YouTube hoặc bảng sao lưu SQLite. |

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
| <kbd>F</kbd> | Trong thư viện, mở hoặc thoát phòng nghe. Trong Focus, bật hoặc tắt toàn màn hình. |

Trong **Tùy chỉnh**, bạn có thể đổi tên, ảnh đại diện, màu, kiểu sóng âm và hình nền. DevTune tích hợp sẵn hai phông chữ JetBrains Mono và Inter. Chọn **Theo giờ** để bầu trời đổi màu theo giờ địa phương. Các cảnh khác gồm thành phố neon, mưa đêm và ảnh tĩnh.

Với nhạc mẫu và tệp trên máy, [sóng âm](../src/wave.ts) phản hồi theo tín hiệu qua Web Audio. [Danh mục nhạc mẫu](../src/demo.json) lưu sẵn biên độ RMS theo từng đoạn. Với YouTube, sóng là hoạt ảnh minh họa. Vị trí phát và thao tác tua vẫn theo thời gian của video. Có thể tắt chuyển động trong ứng dụng hoặc chọn giảm chuyển động trong hệ điều hành.

## Pixel Pet

Bấm vào thú cưng trên thanh phát hoặc mái nhà. Nếu đã ẩn cả hai, mở **Cài đặt → Pixel Pet** hoặc gõ `pet` trong [Music Terminal](#music-terminal). Cả 12 thú cưng và 18 phụ kiện đều miễn phí từ lần mở đầu tiên, kể cả khi chưa đăng nhập.

- **Thú cưng** cho phép đặt tên và chọn một trong tám màu có sẵn hoặc dùng ống nhỏ giọt để chọn màu tùy ý. Khi đổi thú cưng, mỗi con vẫn giữ tên, màu và bộ đồ của mình.
- **Phụ kiện** cho phép phối cùng lúc một món trên đầu, một món trên mặt và một món quanh cổ. Bấm lại món đang đeo để tháo. Thử **Phối ngẫu nhiên** rồi bấm **Hoàn tác** nếu thích bộ trước hơn.
- **Cài đặt** cho phép chỉnh kích thước, chuyển động, chế độ ngủ và hiệu ứng nốt nhạc. Bạn có thể bật riêng thanh phát và mái nhà. Mái nhà xuất hiện trên các hình nền thành phố. Chuyển động tuân theo lựa chọn giảm chuyển động của hệ điều hành và cài đặt hiệu ứng trong Theme Studio.

Chạm vào hình xem trước để vuốt ve thú cưng. **Thử nhảy** và **Thử ngủ** chỉ thay đổi hình xem trước, nhạc đang nghe vẫn phát bình thường.

DevTune tự lưu Pixel Pet theo từng tài khoản trong trình duyệt hiện tại. Chế độ khách có thiết lập riêng. Để chuyển thú cưng sang thiết bị khác, hãy [sao lưu SQLite](#sao-lưu-sqlite) rồi chọn **Dùng tên, giao diện, Pixel Pet và Pet Universe trong tệp** khi khôi phục. Các bản sao cũ vẫn giữ tên, màu và phụ kiện của mèo.

## Pet Universe

Mở **Pet Universe** ở thanh bên, trong Pixel Pet hoặc bằng lệnh `universe`. Tất cả pet, phòng và đồ trang trí đều miễn phí. Chọn một trong 12 loài ở dãy dưới để mời vào hoặc cho nghỉ. Phòng chứa tối đa 4 bạn, gồm pet chính.

- Chạm vào pet trong cảnh để vuốt ve và chọn bạn đó. Kéo sang vị trí của bạn khác hoặc dùng hai mũi tên để đổi chỗ. **Thay đồ** chỉ thay phụ kiện cho pet đang chọn. Dùng nút vương miện để chọn pet chính.
- Thử **Chuyền bóng**, **Ăn nhẹ** hoặc **Cùng nhảy**. Khi nhạc phát, cả nhóm thức dậy. Mở **Toàn cảnh** để ẩn bảng chỉnh sửa và dùng các nút phát, tạm dừng, chuyển bài.
- Đổi giữa **Gác mái**, **Vườn anh đào**, **Nhà bên biển** và **Arcade**. Chạm một kệ để đặt đồ hoặc chọn **Trang trí**. Mỗi phòng nhớ ba kệ riêng. **Mặc định** chỉ đặt lại các kệ trong phòng đang mở. **Hoàn tác** khôi phục thay đổi vừa thực hiện.

## Đồng bộ thiết bị

Nếu đã đăng nhập, dùng cùng tài khoản Google trên thiết bị kia. Thư viện DevTune tự đồng bộ. [Pixel Pet](#pixel-pet) lưu riêng trên mỗi thiết bị.

Nếu dùng tài khoản khách, hãy ghép hai thiết bị bằng mã.

**Giữ kín mã ghép và ảnh QR.** Người có mã có thể đọc, sửa hoặc xóa bản đồng bộ. Nếu mất mã và không còn thiết bị nào đã ghép, máy chủ không thể khôi phục mã.

1. Trên máy có thư viện bạn muốn dùng, chọn **Đồng bộ thiết bị** rồi **Bật đồng bộ trên máy này**.
2. Nhấn **Hiện mã ghép và QR**. Trên máy thứ hai, quét QR bằng camera hoặc dán mã vào **Đồng bộ thiết bị**.
3. Xác nhận **Ghép và gộp thư viện**. Chỉ dùng mã của chính bạn.

| Đồng bộ giữa các máy | Giữ riêng trên từng máy |
| --- | --- |
| Playlist, thứ tự, lượt phát từng bài, mục yêu thích, thông tin bài mẫu và video YouTube | Tệp nhạc cá nhân, lịch sử nghe, lịch sử lệnh |
| Tên, ảnh đại diện, phông chữ, màu, sóng âm, hình nền và tùy chọn chuyển động | Âm lượng, chế độ lặp cả danh sách, vị trí nghe, hẹn giờ, đồng hồ và sổ tay Focus |

DevTune lưu trên trình duyệt ngay khi bạn sửa, rồi gộp các thay đổi để gửi sau khoảng 8 giây với tài khoản Google hoặc 3 giây với mã ghép. Chờ trạng thái **Đã đồng bộ** trước khi đóng tab. Nhấn **Đồng bộ ngay** trên máy thứ hai để lấy bản mới nhất.

Nếu hai máy cùng chỉnh sửa, DevTune so sánh từng bản với lần đồng bộ gần nhất để gộp các thay đổi độc lập. Hai lần sửa cùng một trường có thể ghi đè nhau.

**Ngắt kết nối** quên mã trên máy hiện tại. **Xóa bản trên mây** cần xác nhận, ngừng đồng bộ trên các máy đã ghép và giữ nguyên từng thư viện cục bộ.

[Quay lại README](../README.md) · [Cấu hình máy chủ đồng bộ](deployment.md#đồng-bộ-trên-vercel)
