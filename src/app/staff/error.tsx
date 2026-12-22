"use client";

export default function StaffError({ retry }: { retry: () => void }) {
  return <section className="section"><div className="site-container staff-container"><h1>Chưa thể tải dữ liệu.</h1><p role="alert">Vui lòng tải lại trang để kiểm tra trạng thái mới nhất.</p><button className="button button-secondary" type="button" onClick={retry}>Thử tải lại</button></div></section>;
}
