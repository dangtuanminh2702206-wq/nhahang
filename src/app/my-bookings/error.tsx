"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="section"><div className="site-container booking-container"><p className="eyebrow">Chưa thể tải dữ liệu</p><h1>Đặt bàn của tôi</h1><p className="booking-error" role="alert">Chưa tải được lịch sử đặt bàn. Vui lòng thử lại.</p><button className="button button-secondary" type="button" onClick={reset}>Thử lại</button></div></section>;
}
