import type { Metadata } from "next";
import { ThuCucMenu } from "@/components/thu-cuc-menu";
import { thuCucCategories, thuCucCombo, thuCucDishes } from "@/data/thu-cuc";

export const metadata: Metadata = { title: "Thực đơn", description: "Xem giá món Việt, các mâm dùng chung và món cần đặt trước." };

export default function MenuPage() {
  return <ThuCucMenu items={thuCucDishes} groups={thuCucCategories} combos={[thuCucCombo]} comboError={false} />;
}
