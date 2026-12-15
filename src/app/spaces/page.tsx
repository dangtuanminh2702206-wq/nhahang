import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { ThuCucPlan } from "./thu-cuc-plan";
import styles from "./spaces.module.css";

export const metadata: Metadata = { title: "Không gian" };

const areas = [
  {
    name: "Chòi ven sông",
    photo: { file: "thu-cuc-choi.webp", alt: "Bàn ăn và ghế tre dưới mái lá ở khu Chòi ven sông", width: 1536, height: 1024 },
    codes: "C01–C06",
    description: "Dùng bữa ngoài trời, đón gió và ngắm cảnh sông nước.",
  },
  {
    name: "Sàn gỗ",
    photo: { file: "thu-cuc-san-go.webp", alt: "Đèn lồng đỏ dọc hiên nhà gỗ buổi tối", width: 1536, height: 1024 },
    codes: "S01–S18",
    description: "Không gian gần gũi cho bữa cơm gia đình và những dịp sum họp.",
  },
  {
    name: "Nhà kính",
    photo: { file: "thu-cuc-nha-kinh-ngoai.webp", alt: "Nhà kính mái ngói đỏ nhìn từ lối đi trong vườn", width: 1536, height: 1024 },
    codes: "N01–N06",
    description: "Phòng riêng cho những buổi gặp mặt cần sự riêng tư. Khu vực không hút thuốc.",
  },
];

export default function SpacesPage() {
  return (
    <section className={styles.spaces}>
      <div className="site-container">
        <p className="eyebrow">Nhà hàng sinh thái Thu Cúc</p>
        <h1>Không gian <em>Thu Cúc</em></h1>
        <p className="lead">Sơ đồ hiển thị 30 bàn theo ảnh mặt bằng, mỗi bàn 6 chỗ.</p>
        <div className={styles.areas}>
          {areas.map(area => (
            <article key={area.codes}>
              <a
                className={styles.photo}
                href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/restaurant/${area.photo.file}`}
                aria-label={`Xem ảnh lớn khu ${area.name}`}
              >
                <Image
                  src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/images/restaurant/${area.photo.file}`}
                  alt={area.photo.alt}
                  width={area.photo.width}
                  height={area.photo.height}
                  loading="lazy"
                  unoptimized
                />
                <span aria-hidden="true">↗</span>
              </a>
              <h2>{area.name}</h2>
              <p>{area.description}</p>
              <p className={styles.codes}>Mã bàn {area.codes}</p>
            </article>
          ))}
        </div>
        <ThuCucPlan />
        <Link href="/reservation" className="button button-primary">Đặt bàn ngay</Link>
      </div>
    </section>
  );
}
