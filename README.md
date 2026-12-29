# Nhà hàng sinh thái Thu Cúc

**Đặt bàn theo sơ đồ và đặt món trước tại Hưng Yên**

[Trang chủ](https://thu-cuc-restaurant.vercel.app/) · [Xem sơ đồ bàn](https://thu-cuc-restaurant.vercel.app/spaces) · [Thực đơn](https://thu-cuc-restaurant.vercel.app/menu) · [Đặt bàn](https://thu-cuc-restaurant.vercel.app/reservation)

Khách muốn biết mình sẽ ngồi ở đâu và có thể gọi món trước khi đến quán. Website cho phép khách chọn đúng mã bàn trên sơ đồ, kiểm tra lịch theo giờ và gửi yêu cầu. Sau khi nhân viên xác nhận bàn, khách có thể đặt món để nhà hàng chủ động chuẩn bị. Khách thanh toán tại quầy.

[![Sơ đồ tổng thể nhà hàng Thu Cúc với khu chòi ven sông, sàn gỗ và nhà kính](public/thu-cuc-plans/tong-the.webp)](https://thu-cuc-restaurant.vercel.app/spaces)

## Không gian và quy trình phục vụ

Sơ đồ gồm **30 bàn trên 4 mặt bằng**. Khu Sàn gỗ có hai mặt bằng với mã bàn liên tiếp. Theo bố trí khảo sát, mỗi bàn có 6 chỗ.

| Khu vực | Mã bàn | Số bàn |
| --- | --- | ---: |
| Chòi ven sông | C01–C06 | 6 |
| Sàn gỗ, nền gạch | S01–S12 | 12 |
| Sàn gỗ, nền gỗ | S13–S18 | 6 |
| Nhà kính | N01–N06 | 6 |

1. **Tìm bàn.** Khách chọn ngày, giờ và số người. Hệ thống đối chiếu sức chứa, giờ phục vụ và các lượt đặt đang giữ chỗ.
2. **Đặt bàn.** Khách đăng nhập và gửi yêu cầu cho một bàn. Hệ thống kiểm tra lại lịch trước khi lưu. Nhân viên xác nhận hoặc từ chối yêu cầu.
3. **Đặt món.** Khách chọn món lẻ hoặc mâm, xem tổng tiền dự kiến và có thể sửa hoặc hủy đơn đang chờ. Hệ thống lưu đơn giá tại thời điểm đặt.
4. **Phục vụ.** Nhân viên theo dõi món, nhận khách, hoàn tất lượt phục vụ và xác nhận đã dọn bàn. Quản trị viên quản lý bàn, thực đơn, giá, tài khoản và nhật ký thay đổi.

## Cấu trúc và công nghệ

Ứng dụng dùng **Next.js và TypeScript** cho cả giao diện và API. **Supabase Auth** xác thực tài khoản. **PostgreSQL** lưu dữ liệu, kiểm tra lịch trùng và tính tiền món. **Vercel** triển khai ứng dụng từ GitHub.

| Thành phần | Mã nguồn |
| --- | --- |
| Giao diện React và Tailwind CSS | [Các trang](src/app) · [Thành phần giao diện](src/components) |
| Sơ đồ tương tác | [Mã bàn và tọa độ](src/data/thu-cuc-plans.ts) · [Cách chọn bàn](src/components/thu-cuc-booking-map.tsx) |
| API Next.js | [Tìm bàn](src/app/api/availability/route.server.ts) · [Đặt bàn](src/app/api/bookings/route.server.ts) · [Đặt món](src/app/api/orders/route.server.ts) |
| Xác thực và phân quyền | [Kiểm tra tài khoản và vai trò](src/lib/identity.ts) |
| Cơ sở dữ liệu | [Các tệp SQL](supabase/migrations) · [Quy tắc chống trùng bàn](supabase/migrations/202609300001_foundation.sql#L131) |
| Kiểm thử | [Kịch bản kiểm thử](scripts) · [Quy trình GitHub Actions](.github/workflows/ci.yml) |

## Chạy trên máy cá nhân

Dùng **Git**, **Node.js 24** và **pnpm 11.25.0** để đồng bộ với môi trường kiểm thử của dự án.

```bash
git clone https://github.com/dangtuanminh2702206-wq/nhahang.git
cd nhahang
pnpm install --frozen-lockfile
pnpm dev
```

Mở [localhost:3000](http://localhost:3000). Khi chưa cấu hình Supabase, bạn có thể xem thực đơn, thử chọn bàn trên sơ đồ và xem tóm tắt đặt bàn bằng dữ liệu mẫu.

### Chạy với dữ liệu thử

Đăng nhập và các thao tác ghi cần một môi trường Supabase thử nghiệm có tài khoản, bảng và dữ liệu Thu Cúc phù hợp. Dùng [mẫu biến môi trường](.env.example) để tạo `.env.local`, đặt địa chỉ ứng dụng, URL Supabase và khóa công khai của môi trường thử. Các thao tác ghi có điều kiện kích hoạt riêng trong [đặt bàn](src/lib/booking.ts) và [đặt món](src/lib/order.ts). Giữ khóa bí mật và thông tin kết nối riêng ngoài Git.

Xem [hướng dẫn kiểm thử cơ sở dữ liệu](docs/database-testing.md) và [kịch bản ca làm việc Thu Cúc](docs/thu-cuc-menu.md) để chuẩn bị dữ liệu cô lập.

## Kiểm tra mã nguồn

```bash
pnpm typecheck
pnpm lint
node scripts/test-thu-cuc-menu.mjs
pnpm test:ui-regression
pnpm test:order
```

Để chạy `pnpm test:db`, đặt `TEST_DATABASE_URL` trỏ tới một cơ sở dữ liệu PostgreSQL trống trên máy, có tên bắt đầu bằng `mocvi_test_`. Tên này được giữ từ phiên bản nguyên mẫu để bộ kiểm thử nhận diện đúng cơ sở dữ liệu thử.

## Nhóm thực hiện

**Bài tập lớn Kỹ thuật phần mềm ứng dụng (ET3260)** · Lớp 173819

Trường Điện – Điện tử, Đại học Bách khoa Hà Nội

Giảng viên hướng dẫn **Phạm Doãn Tĩnh**

| STT | Thành viên |
| ---: | --- |
| 1 | Nguyễn Hoàng Dương |
| 2 | Hoàng Minh Đức |
| 3 | Đặng Tuấn Minh |
| 4 | Vương Toàn Tới |
| 5 | Nguyễn Tiến Đạt |
| 6 | Nguyễn Mai Thanh Tùng |

## Tài liệu

- [Hướng dẫn vận hành và bàn giao Thu Cúc](docs/thu-cuc-handover.md)
- [Thực đơn, dữ liệu khảo sát và kết quả nghiệm thu](docs/thu-cuc-menu.md)
- [Lịch sử kiểm thử tự động trên GitHub Actions](https://github.com/dangtuanminh2702206-wq/nhahang/actions/workflows/ci.yml)
- [Hồ sơ nguyên mẫu Mộc Vị và lịch sử phát triển](https://github.com/dangtuanminh2702206-wq/nhahang/blob/9804ce5d6e25a9530c353687a42cd9beb1ab8d1d/README.md#hồ-sơ-nền-tảng-mộc-vị)
