// Node 22.18+. Prints a reviewable SQL transaction, never connects to a database.
// Default is a rehearsal ending in ROLLBACK. --commit-sql only changes the text.
import assert from "node:assert/strict";
import { menuCategories, menuCombos, restaurantMenu } from "../src/data/restaurant.ts";
import { platterDishes, thuCucCategories, thuCucCombo as combo, thuCucDishes } from "../src/data/thu-cuc.ts";

assert.equal(thuCucDishes.length, 54);
assert.equal(platterDishes.length, 8);
const quote = value => "'" + value.replaceAll("'", "''") + "'";
const codes = items => items.map(item => quote(item.code)).join(", ");
const categories = thuCucCategories.map((c, i) => [quote(c.id), quote(c.label), i+1]);
const dishes = thuCucDishes.map((d, i) => [
  quote(d.code), quote(d.category), quote(d.name), quote(d.description),
  d.price, d.featured === true, i + 1,
]);
const components = platterDishes.map(d => ({ label: d.name, quantity: null, menuCode: d.code }));
const tuples = rows => rows.map(row => "(" + row.join(", ") + ")").join(",\n  ");

console.log(`begin;
set local lock_timeout = '5s';
set local statement_timeout = '15s';
set local standard_conforming_strings = on;
select private.lock_booking_writes();
lock table public.menu_categories, public.menu_items, public.menu_combos, public.orders in share row exclusive mode;

do $guard$
begin
  if exists (select 1 from public.orders where status in ('pending','confirmed','preparing')) then
    raise exception 'OPEN_ORDERS';
  end if;
  if exists (select 1 from public.menu_categories where is_active and code not in (${menuCategories.map(c => quote(c.id)).join(", ")}))
     or exists (select 1 from public.menu_items where is_active and code not in (${codes(restaurantMenu)}))
     or exists (select 1 from public.menu_combos where is_active and code not in (${codes(menuCombos)})) then
    raise exception 'REVIEW_CUSTOM_CATALOGUE';
  end if;
end;
$guard$;

-- Archive only the prior canonical catalogue. Never rewrite orders or snapshots.
update public.menu_combos set is_active=false, version=version+1 where is_active and code in (${codes(menuCombos)});
update public.menu_items set is_active=false where is_active and code in (${codes(restaurantMenu)});
update public.menu_categories set is_active=false where is_active and code in (${menuCategories.map(c => quote(c.id)).join(", ")});

insert into public.menu_categories(code,name,sort_order) values
  ${tuples(categories)};
insert into public.menu_items(code,category_id,name,description,price,is_featured,sort_order)
select v.code,c.id,v.name,v.description,v.price,v.featured,v.position
from (values
  ${tuples(dishes)}
) as v(code,category_code,name,description,price,featured,position)
join public.menu_categories c on c.code=v.category_code and c.is_active;
select private.validate_combo(${quote(JSON.stringify(components))}::jsonb);
insert into public.menu_combos(code,name,description,guest_count,price,components,sort_order)
values (${quote(combo.code)},${quote(combo.name)},${quote(combo.description)},${combo.guestCount},${combo.price},${quote(JSON.stringify(components))}::jsonb,1);

do $check$
begin
  if (select count(*) from public.menu_items where is_active) <> ${dishes.length}
    or (select count(*) from public.menu_categories where is_active) <> ${categories.length}
    or (select count(*) from public.menu_combos where is_active) <> 1 then
    raise exception 'MENU_COUNT_MISMATCH';
  end if;
end;
$check$;
select code, name, price from public.menu_items where is_active order by sort_order;
select code, name, price, guest_count from public.menu_combos where is_active;
${process.argv[2] === "--commit-sql" ? "commit;" : "rollback;"}`);
