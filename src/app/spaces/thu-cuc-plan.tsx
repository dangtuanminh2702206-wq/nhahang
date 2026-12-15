"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { thuCucOverview, thuCucPlans } from "@/data/thu-cuc-plans";
import styles from "./thu-cuc-plan.module.css";

const imageBase = (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/thu-cuc-plans/";

export function ThuCucPlan({ initialCode, booking = false }: { initialCode?: string; booking?: boolean }) {
  const initialPlan = thuCucPlans.find(item => item.tables.some(table => table.code === initialCode));
  const [zone, setZone] = useState<string>(initialPlan?.key ?? "overview");
  const [selected, setSelected] = useState(initialPlan ? initialCode : undefined);
  const plan = thuCucPlans.find(item => item.key === zone);
  const picture = plan ?? thuCucOverview;
  const table = plan?.tables.find(item => item.code === selected);

  return (
    <section className={styles.section} aria-labelledby="thu-cuc-plan-title">
      <h2 id="thu-cuc-plan-title">Sơ đồ bàn Thu Cúc</h2>
      <p id="thu-cuc-plan-note">Mã bàn dùng để tham chiếu vị trí trên ảnh. Gọi nhà hàng để xác nhận bàn và giờ đến.</p>

      <div className={styles.switcher} role="group" aria-label="Chọn mặt bằng">
        {[{ key: "overview", label: "Tổng thể" }, ...thuCucPlans].map(item => (
          <button
            key={item.key}
            type="button"
            aria-pressed={zone === item.key}
            onClick={() => {
              if (zone !== item.key) setSelected(undefined);
              setZone(item.key);
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className={styles.map} role="region" aria-label={plan?.label ?? "Tổng thể nhà hàng"} aria-describedby="thu-cuc-plan-note">
        <Image src={imageBase + picture.image} alt={picture.alt} width={1400} height={788} unoptimized />
        {plan?.tables.map(item => (
          <button
            key={item.code}
            type="button"
            className={styles.marker}
            style={{ left: item.x + "%", top: item.y + "%" }}
            aria-label={`Bàn ${item.code}, ${item.seats} chỗ trên sơ đồ`}
            aria-pressed={selected === item.code}
            onClick={() => setSelected(item.code)}
          >
            {item.code}
          </button>
        ))}
      </div>

      {plan && (
        <div className={styles.tableList} role="group" aria-label="Danh sách bàn trong mặt bằng">
          {plan.tables.map(item => (
            <button key={item.code} type="button" aria-pressed={selected === item.code} onClick={() => setSelected(item.code)}>
              {item.code}
            </button>
          ))}
        </div>
      )}
      <p className={styles.selection} role="status">
        {table ? `Bàn ${table.code} · ${table.seats} chỗ · ${plan?.label}` : plan ? `${plan.tables.length} bàn trên mặt bằng` : "Chọn một mặt bằng để xem vị trí bàn."}
      </p>
      {table && (booking
        ? <div className={styles.switcher}>
            <a className="button button-primary" href={`tel:${siteConfig.hotline.replaceAll(" ", "")}`}>Gọi hỏi bàn {table.code}</a>
          </div>
        : <Link className="button button-primary" href={`/reservation?ban=${table.code}#thu-cuc-plan-title`}>Liên hệ hỏi bàn {table.code}</Link>)}
    </section>
  );
}
