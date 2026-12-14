"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice, type MenuCombo, type MenuItem } from "@/data/restaurant";
import { enquiries, normalizeMenuText } from "@/data/thu-cuc";
import styles from "./thu-cuc-menu.module.css";

type MenuProps = {
  items: readonly MenuItem[];
  combos: readonly MenuCombo[];
  groups: readonly { id: string; label: string }[];
  comboError: boolean;
};

function PhoneLink() {
  return <a className={styles.phone} href="tel:0988178118">Gọi 0988 178 118</a>;
}

function Platter({ combo }: { combo: MenuCombo }) {
  return (
    <article className={styles.platter}>
      <div>
        <p className={styles.kicker}>Mâm {combo.guestCount} người · {combo.items.length} món</p>
        <h2>{combo.name}</h2>
        <strong>{formatPrice(combo.price)} / mâm</strong>
        {combo.available === false && <p>Tạm hết</p>}
      </div>
      <ul>{combo.items.map((name, i) => <li key={i}>{name}</li>)}</ul>
    </article>
  );
}

function DishList({ items }: Pick<MenuProps, "items">) {
  return (
    <ul className={styles.list}>
      {items.map(item => (
        <li key={item.code}>
          <span>{item.name}{!item.available && <small>Tạm hết</small>}</span>
          <span className={styles.dots} aria-hidden="true" />
          <strong>{formatPrice(item.price)} <span>/ {item.unit}</span></strong>
        </li>
      ))}
    </ul>
  );
}

export function ThuCucHighlights({ items, combos }: Pick<MenuProps, "items" | "combos">) {
  return (
    <section id="combos" className="section section-tint">
      <div className="site-container">
        <div className="section-heading">
          <h2>Thực đơn Thu Cúc</h2>
          <Link className="text-link" href="/menu">Xem tất cả món ↗</Link>
        </div>
        {combos.slice(0, 1).map(combo => <Platter combo={combo} key={combo.code} />)}
        <DishList items={items} />
      </div>
    </section>
  );
}

export function ThuCucMenu({ groups, items, combos, comboError }: MenuProps) {
  const [group, setGroup] = useState("all");
  const [search, setSearch] = useState("");
  const term = normalizeMenuText(search);
  const matches = (value: string) => normalizeMenuText(value).includes(term);
  const filters = [
    { id: "all", label: "Tất cả" },
    ...(combos.length ? [{ id: "combo", label: "Mâm" }] : []),
    ...groups,
    { id: "contact", label: "Đặt trước" },
  ];
  const visible = (id: string) => group === "all" || group === id;
  const platters = combos.filter(c => visible("combo") && matches([c.name, ...c.items].join(" ")));
  const sections = groups.filter(g => visible(g.id)).map(g => ({
    ...g, dishes: items.filter(item => item.category === g.id && matches(item.name)),
  })).filter(g => g.dishes.length);
  const special = enquiries.filter(item => {
    if (group === "tc-hotpot") return item.name.startsWith("Lẩu");
    if (group === "tc-fish") return item.name.startsWith("Cá") || item.name.startsWith("Lẩu cá");
    return visible("contact") && matches(item.name + " " + item.note);
  });
  const count = platters.length + sections.reduce((n, g) => n + g.dishes.length, 0) + special.length;

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <div>
          <p className="eyebrow">Nhà hàng sinh thái Thu Cúc</p>
          <h1>Thực đơn <em>Thu Cúc</em></h1>
        </div>
        <label className={styles.search}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <circle cx="10" cy="10" r="7" /><path d="M15 15l6 6" />
          </svg>
          <input type="search" aria-label="Tìm món trong thực đơn" placeholder="Tìm món, ví dụ lẩu gà" value={search}
            onChange={event => { setSearch(event.target.value); setGroup("all"); }} />
        </label>
      </header>
      <div className={styles.filters} role="group" aria-label="Lọc theo nhóm món">
        {filters.map(tab => (
          <button type="button" key={tab.id} aria-pressed={group === tab.id}
            onClick={() => { setGroup(tab.id); setSearch(""); }}>{tab.label}</button>
        ))}
      </div>
      <p className="sr-only" role="status">{count} kết quả</p>
      {comboError && <p role="alert">Chưa tải được các mâm. Vui lòng thử lại sau.</p>}
      {platters.map(combo => <Platter combo={combo} key={combo.code} />)}
      {sections.map(section => (
        <section key={section.id} className={styles.section}>
          <h2>{section.label}</h2>
          <DishList items={section.dishes} />
        </section>
      ))}
      {special.length > 0 && (
        <section className={styles.section}>
          <h2>Món cần liên hệ trước</h2>
          <div className={styles.contact}>
            <p>Gọi nhà hàng để xác nhận giá, cách chế biến và thời gian chuẩn bị trước khi đến.</p>
            <PhoneLink />
          </div>
          <ul className={styles.list}>
            {special.map(row => (
              <li key={row.name}>
                <span>{row.name}<small>{row.note}</small></span>
                <strong>{row.price ? formatPrice(row.price) + " / " + row.unit : "Hỏi giá"}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
      {count === 0 && (
        <div className={styles.empty}>
          <p>Chưa tìm thấy món phù hợp.</p>
          <button type="button" className="text-link" onClick={() => { setGroup("all"); setSearch(""); }}>Xem lại toàn bộ thực đơn</button>
        </div>
      )}
      <p className="small-note">Thanh toán trực tiếp tại quầy nhà hàng.</p>
    </div>
  );
}
