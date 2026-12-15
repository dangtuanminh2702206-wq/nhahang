import "server-only";
import type { NextRequest } from "next/server";

const publicHosts = new Set(["moc-vi-restaurant.vercel.app", "thu-cuc-restaurant.vercel.app"]);

export function getApplicationOrigin(request: NextRequest) {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const requestHost = request.headers.get("host")?.toLowerCase() || request.nextUrl.host;
  if (configured) {
    const url = new URL(configured);
    if (url.protocol === "https:" && !url.port && publicHosts.has(url.hostname) && publicHosts.has(requestHost)) {
      return "https://" + requestHost;
    }
    return url.origin;
  }
  // Next.js can normalize loopback addresses. Use the actual local request host.
  return new URL(request.nextUrl.protocol + "//" + requestHost).origin;
}
