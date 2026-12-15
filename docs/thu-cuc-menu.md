# Thực đơn Thu Cúc

Nguồn ngày 13/12/2026 gồm [8 trang thực đơn](https://drive.google.com/drive/folders/1ZuFtRylyVt0jO6pGfPdtVc9WzGR6jua-) và [thông tin liên hệ](https://docs.google.com/spreadsheets/d/1WaSJBq8BTv6zBXoz_Gp2umdtoVIr2rJpEm-YDTued04/edit?gid=468906652#gid=468906652).

- 54 món lẻ có đơn giá và đơn vị, một mâm lợn rừng 8 món giá 960.000đ cho 6 người. Lẩu gà chỉ có một mã. Các món lẩu được gom chung.
- 8 mục liên hệ qua điện thoại tách riêng khỏi đơn trực tuyến. Lẩu cá ngạnh sông 1.200.000đ/nồi cần đặt trước. Bảy mục khác chưa có giá rõ ràng, gồm cá ngạnh nướng và sáu nhóm chế biến theo yêu cầu. Không suy ra giá từ món bên cạnh.
- Cần hỏi lại quán cách viết “Cá trinh”, đơn vị của canh xương (đĩa), cháo gà và xôi chim (con), thời gian báo bếp và danh mục đồ uống. Chưa thay hình món mới bằng ảnh của thực đơn cũ.

## Kiểm tra bản thử

Chạy `node scripts/test-thu-cuc-menu.mjs`. Bản tĩnh và môi trường không cấu hình Supabase dùng danh mục Thu Cúc ở trang chủ và `/menu`. Khi chạy Next dev với Supabase cũ, biến `THU_CUC_MENU_PREVIEW=true` chỉ đổi phần giới thiệu và trang thực đơn. Không gửi đơn thử vào cơ sở dữ liệu đang hoạt động.

## Chuyển danh mục có kiểm soát

Môi trường có dữ liệu thật đọc danh mục đang hoạt động. Chỉ khi có nhóm `tc-*` đang hoạt động thì giao diện Thu Cúc mới được dùng ở đó. Đơn vẫn tính giá theo dữ liệu máy chủ.

1. Kiểm tra cấu hình đọc combo và quyền sử dụng thông tin quán. Sao lưu danh mục cũ, đối chiếu mọi thay đổi của quản trị viên và xử lý xong đơn đang mở.
2. Dùng Node 22.18+ chạy `node scripts/prepare-thu-cuc-menu.mjs` để xem SQL. Script không kết nối cơ sở dữ liệu. Mặc định văn bản kết thúc bằng ROLLBACK. Kiểm thử trên bản sao biệt lập đã có các migration và dữ liệu mẫu trước khi phát hành.
3. Chỉ sau khi duyệt thay đổi mới dùng tùy chọn `--commit-sql` để xuất nội dung kết thúc bằng COMMIT. Giao dịch lưu các mã cũ ở trạng thái ẩn, thêm mã mới, không ghi lại đơn cũ. Dừng khi gặp mã tùy biến đang hoạt động, đơn đang xử lý hoặc trùng mã. Không chạy lại seed Mộc Vị sau khi chuyển.
4. Đối chiếu thực đơn, danh sách khách chọn món và trang quản trị. Kiểm tra 2 mâm có tổng dự kiến 1.920.000đ, món liên hệ không thể vào đơn và món tạm hết không chọn được.

## Nghiệm thu ca làm Thu Cúc trên PostgreSQL local

Chạy `TEST_THU_CUC_SHIFT=true` cùng `TEST_DATABASE_URL` trỏ đến PostgreSQL loopback trống có tên
`mocvi_test_*`, rồi chạy `node scripts/test-database.mjs`. Bộ thử áp các migration hiện có,
nạp 30 bàn theo 4 mặt bằng và danh mục Thu Cúc vào database thử, rồi dùng các RPC đặt bàn,
đặt món, Staff và Admin hiện có. Hai lượt tranh bàn chạy trên hai kết nối riêng.
Số bàn và mã theo PDF là fixture, cần đối chiếu với nhà hàng trước khi nhập dữ liệu vận hành.
Các vai trò trong bộ SQL là fixture cho quyền database. Đăng nhập bằng Supabase Auth và thao tác
Staff/Admin trên trình duyệt cần một dự án Supabase local có dữ liệu bàn, món và tài khoản thử.

Trên bản local kết nối dữ liệu Thu Cúc, trang chủ và thực đơn đọc giá từ danh mục đang hoạt động.
Các đơn đã tạo giữ tên và giá đã chốt khi khách gửi đơn.
