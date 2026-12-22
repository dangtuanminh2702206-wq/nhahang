import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/admin-console";
import { getAdminSnapshot } from "@/lib/admin";
import { IdentityError, requireRole } from "@/lib/identity";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { liveCombosEnabled } from "@/lib/combos.server";

export const metadata: Metadata = { title: "Quản trị hệ thống", robots: { index: false, follow: false } };
type Props = { searchParams: Promise<{ from?: string; to?: string }> };

function datePart(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(date);
}

export default async function AdminPage({ searchParams }: Props) {
  if (process.env.NEXT_PUBLIC_STATIC_DEMO === "true") return <section className="section"><div className="site-container admin-container"><p className="eyebrow">Quản trị</p><h1>Trang quản trị chỉ có trên website chính thức.</h1><Link className="button button-secondary" href="/">Về trang chính</Link></div></section>;
  await connection();
  try {
    await requireRole(["admin"]);
  } catch (error) {
    if (error instanceof IdentityError && error.status === 401) redirect("/login");
    if (error instanceof IdentityError && error.status === 403) return <section className="section"><div className="site-container admin-container"><p className="eyebrow">Quản trị</p><h1>Không có quyền truy cập.</h1><p className="booking-error" role="alert">Khu vực dành cho quản trị viên.</p><Link className="text-link" href="/staff">Về trang nhân viên</Link></div></section>;
    throw error;
  }
  const query = await searchParams;
  const today = datePart(new Date());
  const validDate = (value?: string) => value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  const from = validDate(query.from) ? query.from as string : today;
  const to = validDate(query.to) ? query.to as string : today;
  const span = Date.parse(to) - Date.parse(from);
  if (span < 0 || span > 92 * 86400000) return <section className="section"><div className="site-container"><h1>Khoảng ngày chưa hợp lệ.</h1><p role="alert">Chọn ngày kết thúc không trước ngày bắt đầu, tối đa 93 ngày.</p><Link href="/admin">Về quản trị</Link></div></section>;
  const rangeFrom = `${from}T00:00:00+07:00`;
  const nextDay = new Date(Date.parse(to) + 86400000).toISOString().slice(0, 10);
  const rangeTo = `${nextDay}T00:00:00+07:00`;
  let snapshot;
  try { snapshot = await getAdminSnapshot(await createSupabaseServerClient(), { from: rangeFrom, to: rangeTo }); } catch {
    return <section className="section"><div className="site-container admin-container"><p className="eyebrow">Quản trị</p><h1>Chưa thể tải dữ liệu quản trị.</h1><p className="booking-error" role="alert">Vui lòng tải lại trang hoặc đăng nhập lại.</p><Link className="text-link" href="/staff">Về trang nhân viên</Link></div></section>;
  }
  return <AdminConsole snapshot={snapshot} range={{ from, to }} combosEnabled={liveCombosEnabled()} />;
}
