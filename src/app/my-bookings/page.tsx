import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { CancelBookingButton } from "@/components/cancel-booking-button";
import { CustomerNotifications } from "@/components/customer-notifications";
import { bookingStatusLabel, canCustomerCancel, formatBookingDate, getCustomerBookings, getCustomerNotifications } from "@/lib/customer-bookings";
import { IdentityError, requireRole } from "@/lib/identity";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Đặt bàn của tôi", robots: { index: false, follow: false } };

export default async function MyBookingsPage() {
  const demo = process.env.NEXT_PUBLIC_STATIC_DEMO === "true";
  if (demo) return <section className="section"><div className="site-container booking-container"><p className="eyebrow">Tài khoản Thu Cúc</p><h1>Đặt bàn của tôi</h1><p className="lead">Lịch sử đặt bàn chỉ có trên trang chính thức của nhà hàng.</p><Link className="button button-secondary" href="/reservation">Xem trang đặt bàn</Link></div></section>;
  await connection();
  let identity;
  try { identity = await requireRole(["customer"]); }
  catch (error) {
    if (error instanceof IdentityError && error.status === 401) redirect("/login");
    if (error instanceof IdentityError && error.status === 403) return <section className="section"><div className="site-container booking-container"><p className="eyebrow">Tài khoản Thu Cúc</p><h1>Đặt bàn của tôi</h1><p className="booking-error" role="alert">Vui lòng đăng nhập bằng tài khoản khách hàng.</p></div></section>;
    throw error;
  }
  const supabase = await createSupabaseServerClient();
  const [bookings, notifications] = await Promise.all([getCustomerBookings(supabase, identity.user.id), getCustomerNotifications(supabase, identity.user.id)]);
  return <section className="section"><div className="site-container booking-container"><div className="section-heading"><div><p className="eyebrow">Tài khoản Thu Cúc</p><h1>Đặt bàn của tôi</h1></div><Link className="back-link" href="/reservation">Đặt bàn mới ↗</Link></div><section className="booking-section" aria-labelledby="booking-list-title"><div className="booking-section-heading"><div><h2 id="booking-list-title">Lịch sử đặt bàn</h2></div></div>{bookings.length ? <div className="booking-list">{bookings.map((booking) => <article className="booking-row" key={booking.id}><div className="booking-row-main"><p className="meta-line">{booking.table ? `Bàn ${booking.table.code} · ${booking.table.capacity} chỗ` : "Bàn đang cập nhật"}</p><h3>{formatBookingDate(booking.starts_at)}</h3><p className="booking-reference">Mã đặt bàn: {booking.id}</p><p>{booking.guest_count} khách · <span className={`status status-${booking.status}`}>{bookingStatusLabel(booking.status)}</span></p></div><div className="booking-row-action"><Link className="text-link" href={`/my-bookings/${booking.id}`}>Chi tiết</Link>{booking.status !== "cancelled" && <CancelBookingButton bookingId={booking.id} disabled={!canCustomerCancel(booking)} />}</div></article>)}</div> : <div className="empty-state"><h3>Bạn chưa có đặt bàn nào.</h3><Link className="button button-primary" href="/reservation">Đặt bàn</Link></div>}</section><section className="booking-section" aria-labelledby="notification-title"><div className="booking-section-heading"><div><h2 id="notification-title">Thông báo</h2></div></div><CustomerNotifications initialItems={notifications} /></section></div></section>;
}
