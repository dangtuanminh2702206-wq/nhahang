import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { connection } from "next/server";
import { ReservationPreview } from "@/components/reservation-preview";
import { bookingMutationsEnabled } from "@/lib/booking";
import { thuCucReservationAreas } from "@/lib/thu-cuc-reservation-layout";
import { getThuCucLiveAreas, canReadThuCucLive } from "@/lib/thu-cuc-reservation-live";
import { ReservationPlan } from "./reservation-plan";

export const metadata: Metadata = { title: "Đặt bàn" };

export default async function ReservationPage() {
  const local = process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_STATIC_DEMO !== "true";
  const readLive = canReadThuCucLive();
  if (local || readLive) await connection();
  const liveAreas = readLive ? await getThuCucLiveAreas() : null;
  const canBook = !!liveAreas && bookingMutationsEnabled();
  return (
    <>
      <section className="page-hero reservation-hero">
        <div className="site-container">
          <p className="eyebrow">Nhà hàng sinh thái Thu Cúc</p>
          <h1>Đặt bàn <em>tại Thu Cúc</em></h1>
          <p className="lead">{canBook ? "Chọn giờ và kiểm tra bàn, sau đó gửi yêu cầu để nhà hàng xác nhận." : "Tham khảo vị trí trên sơ đồ rồi gọi nhà hàng để xác nhận bàn và giờ đến."}</p>
          <div className="action-row mt-8">
            <a className="button button-primary" href={`tel:${siteConfig.hotline.replaceAll(" ", "")}`}>Gọi {siteConfig.hotline}</a>
            <Link className="button button-secondary" href="/spaces">Xem không gian</Link>
          </div>
        </div>
      </section>
      <div className="site-container">
        {canBook || local ? (
          <ReservationPreview floors={liveAreas ?? thuCucReservationAreas} demo={!liveAreas} mutationsEnabled={canBook} />
        ) : (
          <Suspense fallback={<p>Đang tải sơ đồ bàn.</p>}><ReservationPlan /></Suspense>
        )}
      </div>
    </>
  );
}
