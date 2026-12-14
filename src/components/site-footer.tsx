import { siteConfig } from "@/config/site";
import Link from "next/link";
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-container">
        <div className="footer-grid">
          <div>
            <Link className="footer-brand" href="/">{siteConfig.shortName}</Link>
            <p className="footer-note">{siteConfig.address}</p>
          </div>
          <nav className="footer-nav" aria-label="Điều hướng chân trang">
            <Link href="/menu">Thực đơn</Link>
            <Link href="/spaces">Không gian</Link>
            <Link href="/reservation">Đặt bàn</Link>
            <Link href="/contact">Liên hệ</Link>
          </nav>
          <div>
            <p className="eyebrow">Giờ mở cửa</p>
            <p>{siteConfig.hours}</p>
            <a href={`tel:${siteConfig.hotline.replaceAll(" ", "")}`}>{siteConfig.hotline}</a>
          </div>
        </div>
        <div className="footer-bottom">
          <p>{siteConfig.name}</p>
          <p>Đặt bàn qua điện thoại</p>
        </div>
      </div>
    </footer>
  );
}
