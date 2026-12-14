import type { Metadata } from "next";
import Link from "next/link";
import { ReservationPreview } from "@/components/reservation-preview";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Đặt bàn" };

export default function ReservationPage() {
  // The current floor catalogue contains only the legacy demo layout.
  const demo = process.env.NODE_ENV === "development" && process.env.LOCAL_TABLE_PREVIEW === "true";
  return (
    <>
      <section className="page-hero reservation-hero">
        <div className="site-container">
          <p className="eyebrow">Nhà hàng sinh thái Thu Cúc</p>
          <h1>Đặt bàn <em>tại Thu Cúc</em></h1>
          {demo ? (
            <p className="lead">Chọn ngày, giờ đến và số khách để xem cách chọn bàn trên sơ đồ mẫu.</p>
          ) : (
            <>
              <p className="lead">
                Sơ đồ bàn Thu Cúc đang được xác minh. Vui lòng gọi nhà hàng để chọn khu vực và xác nhận giờ đến.
              </p>
              <div className="action-row mt-8">
                <a className="button button-primary" href={`tel:${siteConfig.hotline.replaceAll(" ", "")}`}>
                  Gọi {siteConfig.hotline}
                </a>
                <Link className="button button-secondary" href="/spaces">Xem không gian</Link>
              </div>
            </>
          )}
        </div>
      </section>
      {demo && (
        <section className="section">
          <div className="site-container"><ReservationPreview demo mutationsEnabled={false} /></div>
        </section>
      )}
    </>
  );
}
