import "server-only";

import { menuCategories, restaurantMenu, type MenuCategoryId, type MenuItem } from "@/data/restaurant";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLiveCombos } from "@/lib/combos.server";
import { thuCucCategories, thuCucCombo, thuCucDishes } from "@/data/thu-cuc";

export type LiveMenuCategory = { id: MenuCategoryId; label: string };
export type LiveMenuResult = { mode: "snapshot" | "live" | "error"; items: readonly MenuItem[]; categories: readonly LiveMenuCategory[] };

export async function getPublicCatalogue() {
  if (!getSupabaseConfig() || (process.env.NODE_ENV === "development" && process.env.THU_CUC_MENU_PREVIEW === "true")) {
    return {
      thuCuc: true,
      live: { mode: "snapshot", items: thuCucDishes, categories: thuCucCategories } as LiveMenuResult,
      combos: { mode: "snapshot" as const, items: [thuCucCombo] },
    };
  }
  const [live, result] = await Promise.all([getLiveMenu(), getLiveCombos()]);
  const thuCuc = live.categories.some(group => group.id.startsWith("tc-"));
  // A disabled combo feature must not restore the previous restaurant's platter list.
  const combos = thuCuc && result.mode === "snapshot" ? { ...result, items: [] } : result;
  return { thuCuc, live, combos };
}

async function getLiveMenu(): Promise<LiveMenuResult> {
  try {
    const supabase = await createSupabaseServerClient();
    const [categoryResult, itemResult] = await Promise.all([
      supabase.from("menu_categories").select("id,code,name,sort_order").eq("is_active", true).order("sort_order").order("code"),
      supabase.from("menu_items").select("code,category_id,name,description,price,image_path,is_available,is_featured").eq("is_active", true).order("sort_order").order("code"),
    ]);
    if (categoryResult.error || itemResult.error) return { mode: "error", items: [], categories: [] };
    const categoryById = new Map((categoryResult.data ?? []).map((category) => [category.id as string, category]));
    const isThuCuc = [...categoryById.values()].some(category => category.code.startsWith("tc-"));
    const groups = isThuCuc ? thuCucCategories : menuCategories;
    const canonicalByCode = new Map((isThuCuc ? thuCucDishes : restaurantMenu).map((item) => [item.code, item]));
    const categories = (categoryResult.data ?? []).flatMap((category) => {
      const canonical = groups.find((item) => item.id === category.code);
      return canonical ? [{ id: canonical.id, label: category.name }] : [];
    });
    const items = (itemResult.data ?? []).flatMap((row) => {
      const canonical = canonicalByCode.get(row.code as string);
      const category = categoryById.get(row.category_id as string);
      const categoryId = groups.find((item) => item.id === category?.code)?.id;
      if (!canonical || !categoryId) return [];
      return [{ ...canonical, category: categoryId, name: String(row.name), description: String(row.description), price: Number(row.price), imagePath: row.image_path as string | null, available: Boolean(row.is_available), featured: Boolean(row.is_featured) }];
    });
    return { mode: "live", items, categories };
  } catch {
    return { mode: "error", items: [], categories: [] };
  }
}
