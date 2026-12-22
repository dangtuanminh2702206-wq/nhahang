import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { IdentityForm } from "@/components/identity-form";
import { IdentityNotice } from "@/components/identity-notice";
import { getSupabaseConfig } from "@/lib/supabase/config";
export const metadata: Metadata = { title: "Đăng nhập", robots: { index: false, follow: false } };
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ confirmation?: string; password?: string }> }) {
  const demo = process.env.NEXT_PUBLIC_STATIC_DEMO === "true";
  if (!demo) await connection();
  const confirmationFailed = !demo && (await searchParams).confirmation === "failed";
  const passwordUpdated = !demo && (await searchParams).password === "updated";
  return <section className="section"><div className="site-container identity-container"><p className="eyebrow">Tài khoản Thu Cúc</p><h1>Đăng nhập</h1>{confirmationFailed && <p role="alert">Chưa xác nhận được email. Hãy mở liên kết mới nhất trong trình duyệt bạn đã dùng để đăng ký.</p>}{passwordUpdated && <p role="status">Mật khẩu đã được cập nhật. Hãy đăng nhập bằng mật khẩu mới.</p>}{!getSupabaseConfig() ? <IdentityNotice demo={demo} /> : <><IdentityForm mode="login" /><p><Link className="text-link" href="/forgot-password">Quên mật khẩu?</Link></p><p>Chưa có tài khoản? <Link className="text-link" href="/signup">Đăng ký</Link></p></>}</div></section>;
}
