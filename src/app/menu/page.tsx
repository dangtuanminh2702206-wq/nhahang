import type { Metadata } from "next";
import { connection } from "next/server";
import { getPublicCatalogue } from "@/lib/menu-live";
import { isThuCucLocalDatabase } from "@/lib/thu-cuc-reservation-live";
import { ThuCucMenu } from "@/components/thu-cuc-menu";
import { thuCucCategories, thuCucCombo, thuCucDishes } from "@/data/thu-cuc";

export const metadata: Metadata = { title: "Thực đơn", description: "Xem giá món Việt, các mâm dùng chung và món cần đặt trước." };

export default async function MenuPage() {
  if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_STATIC_DEMO !== "true" && isThuCucLocalDatabase()) {
    await connection();
    const catalogue = await getPublicCatalogue();
    if (catalogue.thuCuc && catalogue.live.mode === "live") {
      return <ThuCucMenu items={catalogue.live.items} groups={catalogue.live.categories} combos={catalogue.combos.items} comboError={catalogue.combos.mode === "error"} />;
    }
    if (catalogue.live.mode === "error") {
      return <p className="site-container" role="alert">Chưa tải được danh mục Thu Cúc từ cơ sở dữ liệu local.</p>;
    }
  }
  return <ThuCucMenu items={thuCucDishes} groups={thuCucCategories} combos={[thuCucCombo]} comboError={false} />;
}
