import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import vm from "node:vm";

async function load(file, dependencies = {}, env = {}) {
  const code = ts.transpileModule(await readFile(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, process: { env }, require(key) {
    assert.ok(key in dependencies, "Missing dependency: " + key);
    return dependencies[key];
  }});
  return exports;
}

const data = await load("src/data/thu-cuc.ts");
const { thuCucDishes: dishes, thuCucCategories, thuCucCombo, enquiries, normalizeMenuText } = data;
const { parseOrderItems } = await load("src/lib/order-input.ts");
assert.equal(dishes.length, 54);
assert.equal(new Set(dishes.map(d => d.code)).size, dishes.length);
assert.equal(new Set(dishes.map(d => d.name)).size, dishes.length);
assert.ok(dishes.every(d => d.price > 0 && d.unit && thuCucCategories.some(g => g.id === d.category)));
const lines = dishes.map(d => ({ kind: "dish", code: d.code, quantity: 1 }));
lines.push({ kind: "combo", code: thuCucCombo.code, quantity: 2 });
assert.equal(parseOrderItems(lines).length, lines.length);
assert.equal(thuCucCombo.items.length, 8);
assert.equal(thuCucCombo.price * 2, 1920000);
assert.equal(dishes.find(d => d.name === "Lẩu gà").price, 650000);
assert.equal(dishes.find(d => d.name === "Cá quả nướng").price, 350000);
assert.equal(dishes.find(d => d.name === "Cháo gà").unit, "con");
assert.equal(normalizeMenuText("  Đậu SỐT "), "dau sot");
assert.equal(enquiries.length, 8);
assert.ok(enquiries.every(e => !e.code && !dishes.some(d => d.name === e.name)));
assert.equal(enquiries.filter(e => e.price).length, 1);
assert.equal(enquiries[0].price, 1200000);

let config = null;
const rows = { menu_categories: [], menu_items: [] };
let error = null;
const db = { from(table) {
  return { select(){ return this; }, eq(){ return this; }, order(){ return this; },
    get data(){ return rows[table]; }, get error(){ return error; } };
}};
const legacy = await load("src/data/restaurant.ts");
const { getPublicCatalogue } = await load("src/lib/menu-live.ts", {
  "server-only": {}, "@/data/restaurant": legacy, "@/data/thu-cuc": data,
  "@/lib/supabase/config": { getSupabaseConfig: () => config },
  "@/lib/supabase/server": { createSupabaseServerClient: async () => db },
  "@/lib/combos.server": { getLiveCombos: async () => ({mode:"snapshot", items:legacy.menuCombos}) },
});
const preview = await getPublicCatalogue();
assert.equal(preview.live.items.length, 54);
assert.equal(preview.combos.items[0].code, thuCucCombo.code);
config = {};
rows.menu_categories = [{id:1, code:"starters", name:"Khai vị"}];
rows.menu_items = [{code:"MV-KV01", category_id:1, name:"Mộc Vị", price:100}];
assert.equal((await getPublicCatalogue()).thuCuc, false);
rows.menu_categories = [{id:2, code:"tc-hotpot", name:"Lẩu"}];
rows.menu_items = [{code:"MV-TC-LA02", category_id:2, name:"Lẩu gà mới", price:"660000", is_available:false}];
const live = await getPublicCatalogue();
assert.equal(live.thuCuc, true);
assert.equal(live.live.items[0].unit, "nồi");
assert.equal(live.live.items[0].available, false);
assert.equal(live.live.items[0].price, 660000);
assert.equal(live.combos.items.length, 0);
error = {};
assert.equal((await getPublicCatalogue()).live.mode, "error");
assert.equal((await getPublicCatalogue()).live.items.length, 0);
console.log("PASS: Thu Cuc prices, units, combo, enquiries, order input, preview and live mapping.");
