import "server-only";
import { localDate, reservationOptions } from "@/lib/reservation-options";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { thuCucReservationAreas } from "@/lib/thu-cuc-reservation-layout";

export function canReadThuCucLive() {
  const config = getSupabaseConfig();
  if (process.env.NEXT_PUBLIC_STATIC_DEMO === "true" || !config) return false;
  try {
    const url = new URL(config.url);
    if (url.origin === "https://unhybmmbgumyhzaftlli.supabase.co") return process.env.VERCEL_ENV === "production";
    return process.env.NODE_ENV === "development" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  } catch {
    return false;
  }
}

export async function getThuCucLiveAreas() {
  if (!canReadThuCucLive()) return null;
  try {
    const client = await createSupabaseServerClient();
    const [areas, tables, policy, hours, closures] = await Promise.all([
      client.from("areas").select("id,code,name").eq("is_active", true),
      client.from("tables").select("code,area_id,capacity,description").eq("is_active", true),
      client.from("restaurant_settings").select("max_guests,duration_minutes,buffer_minutes,min_notice_minutes,max_advance_days").eq("id", true).single(),
      client.from("business_hours").select("weekday,opens_at,closes_at"),
      client.from("closure_dates").select("closed_on").gte("closed_on", localDate(Date.now())).order("closed_on"),
    ]);
    if (areas.error || tables.error || policy.error || hours.error || closures.error) return null;
    const matched = thuCucReservationAreas.map(plan => {
      const area = areas.data.find(item => item.code === plan.areaCode);
      return { ...plan, tables: plan.tables.flatMap(table => {
        const matchedTable = tables.data.find(row => row.code === table.code && row.area_id === area?.id);
        return matchedTable ? [{ ...table, capacity: matchedTable.capacity, position: matchedTable.description || plan.name }] : [];
      }) };
    });
    // Only show active, matched records. Admin can temporarily hide an area or table.
    const selectable = matched.filter(area => area.tables.length > 0);
    return selectable.length ? {
      areas: selectable,
      options: reservationOptions(policy.data, hours.data, closures.data.map(row => row.closed_on), Date.now()),
    } : null;
  } catch {
    return null;
  }
}
