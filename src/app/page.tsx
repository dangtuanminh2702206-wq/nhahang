import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { isThuCucLocalDatabase } from "@/lib/thu-cuc-reservation-live";
import { getPublicCatalogue } from "@/lib/menu-live";

import { ThuCucHighlights } from "@/components/thu-cuc-menu";
import type { MenuCombo, MenuItem } from "@/data/restaurant";
import { thuCucCombo, thuCucDishes } from "@/data/thu-cuc";
import styles from "./home.module.css";

const spaces = [
  { name: "Chòi ven sông", description: "Ngồi ngoài trời, đón gió và ngắm bờ sông trong lúc dùng bữa." },
  { name: "Sàn gỗ", description: "Cả nhà quây quần bên mâm cơm, cùng chia một nồi lẩu nóng." },
  { name: "Nhà kính", description: "Phòng riêng cho những cuộc trò chuyện thân tình. Khu vực không hút thuốc." },
];

export default async function Home() {
  let items: readonly MenuItem[] = thuCucDishes;
  let combos: readonly MenuCombo[] = [thuCucCombo];
  if (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_STATIC_DEMO !== "true" && isThuCucLocalDatabase()) {
    await connection();
    const catalogue = await getPublicCatalogue();
    if (catalogue.thuCuc && catalogue.live.mode === "live") {
      items = catalogue.live.items;
      combos = catalogue.combos.items;
    } else if (catalogue.live.mode === "error") {
      items = [];
      combos = [];
    }
  }
  const featured = items.filter(item => item.featured).slice(0, 3);

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.copy}>
          <p className="eyebrow">Thu Cúc · Hưng Yên</p>
          <h1>Vị quê nhà,<br /><em>giữa lòng thiên nhiên</em></h1>
          <p className={styles.lead}>Hẹn nhau bên sông ở Phú Cường, cùng thưởng thức cá chép om dưa, gà hấp lá chanh và những món quê thân thuộc.</p>
          <div className="action-row">
            <Link className="button button-primary" href="/reservation">Đặt bàn ngay</Link>
            <Link className="button button-secondary" href="/menu">Xem thực đơn</Link>
          </div>
        </div>
        <div className={styles.photo}>
          <Image src={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/images/restaurant/thu-cuc-gate.jpg"}
            alt="Biển hiệu Thu Cúc và lối đi xuống bờ sông lúc hoàng hôn" fill unoptimized preload />
        </div>
      </section>
      <section className={styles.spaces} aria-labelledby="spaces-title">
        <div className="site-container">
          <h2 id="spaces-title">Không gian tại Thu Cúc</h2>
          <div className={styles.areas}>
            {spaces.map(space => (
              <article key={space.name}>
                <h3>{space.name}</h3>
                <p>{space.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <ThuCucHighlights items={featured} combos={combos} />
    </>
  );
}
