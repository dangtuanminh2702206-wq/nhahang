"use client";

export default function AdminError({ reset }: { reset: () => void }) {
  return <section className="section"><div className="site-container admin-container"><p className="eyebrow">Quản trị</p><h1>Không thể tải khu vực quản trị.</h1><p className="booking-error" role="alert">Vui lòng thử lại hoặc đăng nhập lại.</p><button className="button button-secondary" type="button" onClick={() => reset()}>Thử lại</button></div></section>;
}
