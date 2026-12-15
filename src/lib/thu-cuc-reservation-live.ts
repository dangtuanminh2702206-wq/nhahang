import "server-only";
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
    const [areas, tables] = await Promise.all([
      client.from("areas").select("id,code,name").eq("is_active", true),
      client.from("tables").select("code,area_id,capacity,description").eq("is_active", true),
    ]);
    if (areas.error || tables.error) return null;
    const matched = thuCucReservationAreas.map(plan => {
      const area = areas.data.find(item => item.code === plan.areaCode);
      return { ...plan, tables: plan.tables.flatMap(table => {
        const matchedTable = tables.data.find(row => row.code === table.code && row.area_id === area?.id);
        return matchedTable ? [{ ...table, capacity: matchedTable.capacity, position: matchedTable.description || plan.name }] : [];
      }) };
    });
    // Only show active, matched records. Admin can temporarily hide an area or table.
    const selectable = matched.filter(area => area.tables.length > 0);
    return selectable.length ? selectable : null;
  } catch {
    return null;
  }
}
