import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import styles from "./spaces.module.css";

export const metadata: Metadata = { title: "Không gian" };

// Survey previews must stay local until third-party image rights are cleared.
const previewPhotos = process.env.NODE_ENV === "development" && process.env.LOCAL_SPACE_PHOTOS === "true";

const areas = [
  {
    name: "Chòi ven sông",
    photo: { file: "thu-cuc-choi.webp", alt: "Bàn ăn và ghế tre dưới mái lá ở khu Chòi ven sông", width: 1536, height: 1024 },
    codes: "C01–C10",
    description: "Dùng bữa ngoài trời, đón gió và ngắm cảnh sông nước.",
  },
  {
    name: "Sàn gỗ",
    photo: { file: "thu-cuc-san-go.webp", alt: "Đèn lồng đỏ dọc hiên nhà gỗ buổi tối", width: 1536, height: 1024 },
    codes: "S01–S10",
    description: "Không gian gần gũi cho bữa cơm gia đình và những dịp sum họp.",
  },
  {
    name: "Nhà kính",
    photo: { file: "thu-cuc-nha-kinh-ngoai.webp", alt: "Nhà kính mái ngói đỏ nhìn từ lối đi trong vườn", width: 1536, height: 1024 },
    interior: "thu-cuc-nha-kinh.webp",
    codes: "N01–N10",
    description: "Phòng riêng cho những buổi gặp mặt cần sự riêng tư. Khu vực không hút thuốc.",
  },
];

export default function SpacesPage() {
  return (
    <section className={styles.spaces}>
      <div className="site-container">
        <p className="eyebrow">Nhà hàng sinh thái Thu Cúc</p>
        <h1>Không gian <em>Thu Cúc</em></h1>
        <p className="lead">Mỗi khu có 10 bàn, mỗi bàn 6 chỗ.</p>
        <div className={styles.areas}>
          {areas.map(area => (
            <article key={area.codes}>
              {previewPhotos && (
                <figure>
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
                  <figcaption>Ảnh minh họa phục dựng</figcaption>
                </figure>
              )}
              <h2>{area.name}</h2>
              <p>{area.description}</p>
              <p className={styles.codes}>
                Mã bàn {area.codes}
                {previewPhotos && area.interior && (
                  <a className="ml-3 inline-block underline underline-offset-4" href={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/images/restaurant/" + area.interior}>
                    Xem bên trong
                  </a>
                )}
              </p>
            </article>
          ))}
        </div>
        <Link href="/reservation" className="button button-primary">Đặt bàn ngay</Link>
      </div>
    </section>
  );
}
