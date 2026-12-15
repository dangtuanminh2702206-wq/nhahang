// Prints a single transaction. The caller chooses where to run it.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { restaurantFloors } from "../src/data/restaurant.ts";
import { thuCucPlans } from "../src/data/thu-cuc-plans.ts";

if (process.argv.slice(2).some(arg => arg !== "--commit-sql")) throw new Error("Unknown cutover option");
const commit = process.argv.includes("--commit-sql");
const quote = value => "'" + value.replaceAll("'", "''") + "'";
const list = values => values.map(quote).join(", ");
const tuple = values => "(" + values.join(", ") + ")";
const menuScript = fileURLToPath(new URL("./prepare-thu-cuc-menu.mjs", import.meta.url));
const menu = execFileSync(process.execPath, [menuScript], { encoding: "utf8" });
if (!menu.startsWith("begin;") || !/rollback;\s*$/.test(menu)) throw new Error("Unexpected menu transaction");
const oldAreas = restaurantFloors.map(floor => floor.areaCode);
const oldTables = restaurantFloors.flatMap(floor => floor.tables.map(table => table.code));
const areaRows = thuCucPlans.map(plan => tuple([quote("tc-" + plan.key), quote(plan.label)]));
const tableRows = thuCucPlans.flatMap(plan => plan.tables.map(table =>
  tuple([quote(table.code), quote("tc-" + plan.key), String(table.seats), quote(plan.label)])));
if (tableRows.length !== 30 || areaRows.length !== 4) throw new Error("Expected the approved four Thu Cuc plans");

console.log(`begin;
set local lock_timeout = '5s';
set local statement_timeout = '25s';
set local standard_conforming_strings = on;
select private.lock_booking_writes();
lock table public.areas, public.tables, public.bookings, public.menu_categories,
  public.menu_items, public.menu_combos, public.orders in share row exclusive mode;

do $guard$
begin
  if exists (select 1 from public.bookings where status in ('pending','confirmed','checked_in')) then
    raise exception 'OPEN_BOOKINGS';
  end if;
  if exists (select 1 from public.tables where is_active and status in ('occupied','cleaning')) then
    raise exception 'TABLES_IN_USE';
  end if;
  if exists (select 1 from public.areas where is_active and code not in (${list(oldAreas)}))
    or exists (select 1 from public.tables where is_active and code not in (${list(oldTables)})) then
    raise exception 'REVIEW_CUSTOM_TABLE_CATALOGUE';
  end if;
end;
$guard$;

-- Keep the old rows and their history references intact.
update public.tables set is_active = false where is_active and code in (${list(oldTables)});
update public.areas set is_active = false where is_active and code in (${list(oldAreas)});

insert into public.areas(code,name) values
  ${areaRows.join(",\n  ")};
insert into public.tables(code,area_id,capacity,description)
select v.code, a.id, v.capacity, v.description
from (values
  ${tableRows.join(",\n  ")}
) as v(code,area_code,capacity,description)
join public.areas a on a.code=v.area_code;

do $check$
begin
  if (select count(*) from public.areas where is_active) <> 4
     or (select count(*) from public.tables where is_active) <> 30
     or (select sum(capacity) from public.tables where is_active) <> 180 then
    raise exception 'TABLE_COUNT_MISMATCH';
  end if;
end;
$check$;

${menu.replace(/^begin;\s*/, "").replace(/rollback;\s*$/, "")}
select a.code, count(*)::int tables, sum(t.capacity)::int seats
from public.areas a join public.tables t on a.id=t.area_id
where a.is_active and t.is_active group by a.code order by a.code;
${commit ? "commit;" : "rollback;"}`);
