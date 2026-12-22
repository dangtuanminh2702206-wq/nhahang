import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { IdentityError, requireRole } from "@/lib/identity";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getStaffBooking, getStaffHistory, getStaffTables, staffStatusLabel, formatBookingDate } from "@/lib/staff-operations";
import { getStaffOrder, orderMutationsEnabled } from "@/lib/order";
import { StaffActionPanel } from "@/components/staff-action-panel";
import { StaffOrderPanel } from "@/components/staff-order-panel";
export const metadata: Metadata = { title: "Chi tiết đặt bàn", robots: { index: false, follow: false } };
export function generateStaticParams(): { id: string }[] { return [{ id: "preview" }]; }
export default async function StaffBookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const demo = process.env.NEXT_PUBLIC_STATIC_DEMO === "true"; const { id } = await params;
  if (demo) return <section className="section"><div className="site-container staff-container"><p className="eyebrow">Nhân viên</p><h1>Chi tiết đặt bàn</h1><p className="lead">Trang nhân viên chỉ có trên website chính thức.</p><Link className="button button-secondary" href="/">Về trang chính</Link></div></section>;
  await connection();
  try { await requireRole(["staff", "admin"]); }
  catch (error) { if (error instanceof IdentityError && error.status === 401) redirect("/login"); if (!(error instanceof IdentityError) || error.status === 503) throw error; return <section className="section"><div className="site-container staff-container"><h1>Không có quyền truy cập.</h1><p className="booking-error" role="alert">Khu vực dành cho nhân viên và quản trị viên.</p></div></section>; }
  const supabase = await createSupabaseServerClient();
  const [booking, tables] = await Promise.all([getStaffBooking(supabase, id), getStaffTables(supabase)]);
  if (!booking) notFound();
  const history = await getStaffHistory(supabase, id);
  const orderEnabled = orderMutationsEnabled();
  const order = orderEnabled ? await getStaffOrder(supabase, id) : null;
  return <section className="section"><div className="site-container staff-container"><Link className="back-link" href="/staff">← Danh sách vận hành</Link><div className="booking-detail-heading"><div><p className="eyebrow">Chi tiết đặt bàn</p><h1>{booking.contact_name}.</h1><p className="lead">{formatBookingDate(booking.starts_at)} · {booking.guest_count} khách</p></div><span className={`status status-${booking.status}`}>{staffStatusLabel(booking.status)}</span></div><div className="booking-detail-grid"><section className="booking-detail-section" aria-labelledby="staff-info-title"><h2 id="staff-info-title">Thông tin đặt bàn</h2><dl className="booking-facts"><div><dt>Mã đặt bàn</dt><dd>{booking.id}</dd></div><div><dt>Bàn</dt><dd>{booking.table ? `${booking.table.code} · ${booking.table.capacity} chỗ` : "Đang cập nhật"}</dd></div><div><dt>Khách thực tế</dt><dd>{booking.actual_guest_count ?? "Chưa check-in"}</dd></div><div><dt>Nguồn</dt><dd>{booking.source}</dd></div><div><dt>Điện thoại</dt><dd>{booking.contact_phone}</dd></div><div><dt>Email</dt><dd>{booking.contact_email || "Khách vãng lai"}</dd></div><div><dt>Ghi chú</dt><dd>{booking.notes || "Không có"}</dd></div></dl><StaffActionPanel bookingId={booking.id} status={booking.status} tableId={booking.table_id} tables={tables.map((table) => ({ id: table.id, code: table.code, capacity: table.capacity, status: table.status }))} /></section><section className="booking-detail-section" aria-labelledby="staff-history-title"><h2 id="staff-history-title">Lịch sử xử lý.</h2>{history.length ? <ol className="booking-history">{history.map((event) => <li key={event.id}><p className="meta-line">{formatBookingDate(event.created_at)}</p><p>{event.from_status ? `${staffStatusLabel(event.from_status)} → ` : ""}{staffStatusLabel(event.to_status)}</p><span>{event.source === "staff" ? "Nhân viên" : event.source === "system" ? "Hệ thống" : "Khách"}{event.reason ? ` · ${event.reason}` : ""}</span></li>)}</ol> : <p className="empty-state">Chưa có lịch sử.</p>}</section></div><StaffOrderPanel initialOrder={order} enabled={orderEnabled} /></div></section>;
}
