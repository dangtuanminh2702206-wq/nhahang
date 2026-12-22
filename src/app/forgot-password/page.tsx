import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { IdentityForm } from "@/components/identity-form";
import { IdentityNotice } from "@/components/identity-notice";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Quên mật khẩu", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ recovery?: string; reason?: string }> }) {
  const demo = process.env.NEXT_PUBLIC_STATIC_DEMO === "true";
  if (!demo) await connection();
  const query = demo ? {} : await searchParams;
  const failed = query.recovery === "failed";
  const messages: Record<string,string> = {
    browser: "Hãy mở liên kết trong trình duyệt bạn đã dùng để yêu cầu đổi mật khẩu.",
    expired: "Liên kết đã hết hạn hoặc đã được dùng. Vui lòng yêu cầu liên kết mới.",
    account: "Tài khoản này chưa thể đổi mật khẩu. Vui lòng liên hệ nhà hàng.",
    service: "Chưa xác nhận được liên kết. Vui lòng thử lại sau.",
    invalid: "Liên kết không hợp lệ. Hãy mở email mới nhất.",
  };
  return <section className="section"><div className="site-container identity-container">
    <p className="eyebrow">Tài khoản Thu Cúc</p><h1>Quên mật khẩu</h1>

    {failed && <p role="alert">{messages[query.reason ?? ""] ?? "Hãy mở email mới nhất trong trình duyệt bạn đã dùng để yêu cầu đổi mật khẩu."}</p>}
    {!getSupabaseConfig() ? <IdentityNotice demo={demo} /> : <IdentityForm mode="forgot-password" />}
    <p><Link className="text-link" href="/login">Trở về đăng nhập</Link></p>
  </div></section>;
}
