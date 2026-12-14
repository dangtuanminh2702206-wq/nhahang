import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Liên hệ" };

export default function ContactPage() {
  return (
    <section className="site-container contact-grid py-10 md:py-16">
      <div className="contact-details">
        <p className="eyebrow mb-4">Liên hệ</p>
        <h1>Ghé <em>Thu Cúc</em></h1>
        <dl>
          <div>
            <dt>Địa chỉ</dt>
            <dd>{siteConfig.address}</dd>
          </div>
          <div>
            <dt>Giờ mở cửa</dt>
            <dd>{siteConfig.hours}</dd>
          </div>
          <div>
            <dt>Điện thoại</dt>
            <dd>
              <a className="text-link" href={`tel:${siteConfig.hotline.replaceAll(" ", "")}`}>
                {siteConfig.hotline}
              </a>
            </dd>
          </div>
        </dl>
        <Link className="button button-primary" href="/reservation">Đặt bàn</Link>
      </div>
      <Image
        src={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/images/restaurant/thu-cuc-gate.jpg"}
        alt="Biển hiệu Nhà hàng sinh thái Thu Cúc bên lối đi ra sông"
        className="w-full h-auto max-h-[38rem] object-cover"
        width={1536}
        height={2048}
        unoptimized
        preload
      />
    </section>
  );
}
