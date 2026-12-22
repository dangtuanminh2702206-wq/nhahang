import Link from "next/link";
export function IdentityNotice({ demo = false }: { demo?: boolean }) {
  return <aside className="demo-notice"><strong>{demo ? "Đăng nhập chỉ có trên trang chính thức." : "Dịch vụ tài khoản tạm thời gián đoạn."}</strong><Link className="text-link" href="/">Về trang chủ</Link></aside>;
}
