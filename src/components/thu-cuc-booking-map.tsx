import Image from "next/image";
import type { RestaurantTable } from "@/data/restaurant";
import type { ReservationArea } from "@/lib/thu-cuc-reservation-layout";
import styles from "@/app/spaces/thu-cuc-plan.module.css";

export function ThuCucBookingMap({ area, selectedCode, availableCodes, onSelect }: {
  area: ReservationArea;
  selectedCode?: string;
  availableCodes?: readonly string[];
  onSelect: (table: RestaurantTable) => void;
}) {
  if (!area.photo) return null;
  const path = (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/thu-cuc-plans/" + area.photo.image;
  return (
    <div className={styles.map} role="region" aria-label={`Sơ đồ đặt bàn · ${area.name}`}>
      <Image src={path} alt={area.photo.alt} width={1400} height={788} unoptimized />
      {area.tables.map(table => (
        <button
          key={table.code}
          type="button"
          className={styles.marker}
          style={{ left: table.planX + "%", top: table.planY + "%" }}
          aria-label={`Chọn bàn ${table.code} · ${table.capacity} chỗ`}
          aria-pressed={selectedCode === table.code}
          disabled={availableCodes !== undefined && !availableCodes.includes(table.code)}
          onClick={() => onSelect(table)}
        >
          {table.code}
        </button>
      ))}
    </div>
  );
}
