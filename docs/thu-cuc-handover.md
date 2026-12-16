# Bàn giao vận hành website Thu Cúc

Website chính của nhà hàng phục vụ đặt bàn và đặt món trước. Khách thanh toán trực tiếp tại quầy. Hotline hỗ trợ đặt bàn là [0988 178 118](tel:0988178118), trong giờ mở cửa 10:00–22:00.

## Trong ca phục vụ

1. Mở [Vận hành nhà hàng](https://thu-cuc-restaurant.vercel.app/staff). Lọc theo ngày và trạng thái hoặc tìm theo mã bàn để xác định đúng yêu cầu.
2. Mở chi tiết booking. Xác nhận nếu nhà hàng có thể phục vụ hoặc ghi lý do khi từ chối. Khách đặt món trước sau khi booking được xác nhận.
3. Kiểm tra số lượng trong đơn món. Chuyển lần lượt sang **Đã xác nhận**, **Đang chuẩn bị** và **Đã phục vụ** theo tình trạng thực tế.
4. Khi khách đến, nhập số khách thực tế và chọn **Check-in**. Khi khách rời bàn, chọn **Hoàn tất phục vụ**. Sau khi dọn bàn, bấm **Đã dọn xong** để bàn trở lại **Sẵn sàng**.
5. Nếu khách gọi điện hoặc đến trực tiếp, dùng mục **Tạo booking tại nhà hàng** để ghi nhận. Khi cần đổi bàn hoặc hủy, mở đúng booking và nhập lý do theo yêu cầu của biểu mẫu.

## Quản trị thực đơn và bàn

1. Mở [Quản trị hệ thống](https://thu-cuc-restaurant.vercel.app/admin). Trong **Món và giá**, chọn đúng món, nhập giá theo đơn vị bán và điền **Lý do thay đổi**. Sau khi lưu, kiểm tra trên [thực đơn công khai](https://thu-cuc-restaurant.vercel.app/menu). Đơn đã gửi vẫn dùng giá tại thời điểm đặt.
2. Trong **Mặt bằng vận hành**, chọn bàn theo mã. Chòi lá dùng C01–C06, Sàn gỗ dùng S01–S18, Nhà kính dùng N01–N06. Kiểm tra mô tả, sức chứa và trạng thái sau khi lưu. Đối chiếu mục **Dấu vết quản trị gần đây** khi cần tìm lại lần chỉnh sửa.
3. Khi dữ liệu vừa được người khác cập nhật, tải lại trang và so sánh giá trị mới trước khi thử lưu lại. Với bàn thuộc khu vực đã ngừng hoạt động, hệ thống từ chối lưu để giữ lịch sử khu vực đó.

## Khi không đặt được qua web

Khách có thể gọi [0988 178 118](tel:0988178118). Nhân viên xác nhận thời gian, số khách và bàn, rồi ghi nhận bằng luồng đặt qua điện thoại. Nếu trang không phản hồi sau khi gửi, kiểm tra danh sách booking trước khi tạo lượt khác để tránh ghi trùng. Khách cần khôi phục tài khoản có thể dùng [Quên mật khẩu](https://thu-cuc-restaurant.vercel.app/forgot-password).

## Nghiệm thu Đợt 6 ngày 16/12/2026

- Admin đổi giá một món đã ẩn từ 29.000đ lên 30.000đ, tải lại để kiểm chứng, rồi phục hồi về 29.000đ. Món vẫn ẩn.
- Admin thử lưu mô tả bàn đã ẩn thuộc khu vực ngừng hoạt động. Hệ thống từ chối. Thông báo được sửa để chỉ rõ nguyên nhân. Ca lưu thành công được thử trên C06 bằng cách thêm dấu chấm cuối mô tả. Đã tải lại, phục hồi mô tả gốc và kiểm tra nhật ký thao tác. Bàn vẫn ở trạng thái Sẵn sàng và có sáu chỗ.
- Trang đặt bàn, thực đơn, Staff, chi tiết đơn món Staff và Admin đã được rà ở viewport 390 px. Không thấy tràn ngang cấp trang. Luồng Customer đặt và sửa món đã có bằng chứng trên web chính từ ca nghiệm thu trước.
- Các kết quả đổi giá, đặt bàn, đơn món và xác thực email đã được tổng hợp trong [tài liệu nghiệm thu Thu Cúc](thu-cuc-menu.md).
