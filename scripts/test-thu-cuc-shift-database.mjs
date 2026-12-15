import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Called by the empty loopback PostgreSQL harness after migrations and actor fixtures.
export async function testThuCucShift({ admin, left, right, actor, check, compete, A, B, S, D, start }) {
  const one = async (client, sql, params) => (await client.query(sql, params)).rows[0];
  const staff = (action, bookingId, { table = null, reason = null, actual = null, consent = false } = {}) =>
    actor(right, S, async c => (await one(c, 'select public.staff_operation($1,$2,$3,$4,$5,$6,$7) result',
      [randomUUID(), action, bookingId, table, reason, actual, consent])).result);
  const slots = new Map();
  await check('Thu Cuc isolated fixture: 30 tables, 54 dishes and one combo', async () => {
    const script = fileURLToPath(new URL('./prepare-thu-cuc-cutover.mjs', import.meta.url));
    const createSql = (...args) => execFileSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    const legacy = await one(admin, "select id from public.tables where code='T1-B03'");
    const upcoming = await actor(left, A, c => one(c, 'select * from public.create_booking($1,$2,$3,4,$4,$5)',
      [randomUUID(), legacy.id, start, 'Cutover blocker QA', '0900000000']));
    await assert.rejects(admin.query(createSql()), /OPEN_BOOKINGS/);
    await admin.query('rollback');
    await staff('cancel', upcoming.id, { reason: 'Isolated cutover QA' });
    await admin.query(createSql());
    assert.equal((await one(admin, 'select count(*)::int n from public.tables where is_active')).n, 22);
    await admin.query(createSql('--commit-sql'));
    assert.equal((await one(admin, 'select status from public.bookings where id=$1', [upcoming.id])).status, 'cancelled');
    const codes = await admin.query('select code,id from public.tables where is_active');
    for (const row of codes.rows) slots.set(row.code,row.id);
    assert.equal((await one(admin, 'select count(*)::int n from public.menu_items where is_active')).n, 54);
    assert.equal((await one(admin, 'select count(*)::int n from public.tables where is_active')).n, 30);
    assert.equal((await one(admin, 'select price from public.menu_combos where is_active')).price, '960000');
  });

  const book = (client, customer, code, key = randomUUID()) =>
    actor(client, customer, c => one(c, 'select * from public.create_booking($1,$2,$3,4,$4,$5)',
      [key, slots.get(code), start, 'Thu Cuc local QA', '0900000000']));
  let booking;
  await check('One customer wins concurrent booking, and the other cannot read it', async () => {
    const aKey = randomUUID(), bKey = randomUUID();
    const result = await compete(left, right, () => book(left, A, 'N04', aKey), () => book(right, B, 'N04', bKey));
    assert.equal(result.filter(row => row.status === 'fulfilled').length, 1);
    const won = result.findIndex(row => row.status === 'fulfilled');
    booking = result[won].value;
    assert.equal(booking.status, 'pending');
    assert.match(result[1 - won].reason.code, /^23P01$/);
    const owner = won === 0 ? A : B;
    const other = won === 0 ? B : A;
    assert.equal((await book(left, owner, 'N04', won === 0 ? aKey : bKey)).id, booking.id);
    assert.equal(await actor(right, other, c => one(c, 'select id from public.bookings where id=$1', [booking.id])), undefined);
  });
  await check('Staff confirms, changes table with consent, and cancels a second booking', async () => {
    assert.equal((await staff('confirm', booking.id)).status, 'confirmed');
    await assert.rejects(staff('move', booking.id, { table: slots.get('N05'), reason: 'Thu Cuc QA' }), /CONSENT/i);
    const moved = await staff('move', booking.id, { table: slots.get('N05'), reason: 'Thu Cuc QA', consent: true });
    assert.equal(moved.table_id, slots.get('N05'));
    const cancelled = await book(left, booking.customer_id === A ? B : A, 'C01');
    assert.equal((await staff('cancel', cancelled.id, { reason: 'Thu Cuc QA' })).status, 'cancelled');
  });
  const items = [{ kind: 'dish', code: 'MV-TC-LA02', quantity: 1 }, { kind: 'combo', code: 'MV-CB0601', quantity: 2 }];
  let order;
  await check('Customer order snapshots trusted Thu Cuc prices; Staff reads and prepares', async () => {
    order = await actor(left, booking.customer_id, c => one(c, 'select * from public.create_order($1,$2::jsonb,$3)',
      [booking.id, JSON.stringify(items), randomUUID()]));
    assert.equal(Number(order.total_amount), 2_570_000);
    const asStaff = await actor(right, S, c => one(c, 'select count(*)::int n from public.order_items where order_id=$1', [order.id]));
    assert.equal(asStaff.n, 2);
    const changeOrder = action => actor(right, S, c => one(c,
      'select * from public.staff_order_operation($1,$2,$3,null,$4)', [randomUUID(), order.id, action, order.version]));
    order = await changeOrder('confirm');
    assert.equal(order.status, 'confirmed');
    order = await changeOrder('preparing');
    assert.equal(order.status, 'preparing');
  });
  await check('Staff checks in, serves, completes, and marks a cleaned table ready', async () => {
    // Bring this one isolated fixture into the existing check-in window.
    await admin.query(`update public.bookings set starts_at=clock_timestamp()-interval '1 minute',
      expires_at=null, ends_at=clock_timestamp()+interval '119 minutes', blocked_until=clock_timestamp()+interval '134 minutes' where id=$1`, [booking.id]);
    assert.equal((await staff('check_in', booking.id, { actual: 4 })).status, 'checked_in');
    const served = await actor(right, S, c => one(c,
      'select * from public.staff_order_operation($1,$2,$3,null,$4)', [randomUUID(), order.id, 'served', order.version]));
    assert.equal(served.status, 'served');
    assert.equal((await staff('complete', booking.id)).status, 'completed');
    assert.equal((await one(admin, 'select status from public.tables where id=$1', [slots.get('N05')])).status, 'cleaning');
    assert.equal((await staff('ready', null, { table: slots.get('N05') })).status, 'available');
  });

  await check('Admin changes table availability, menu item and price without rewriting order snapshots', async () => {
    const table = await one(admin, 'select * from public.tables where id=$1', [slots.get('C06')]);
    const args = [table.id, table.area_id, table.capacity, 'out_of_service', table.description, true, table, 'Thu Cuc QA'];
    const updateTable = user => actor(right, user, c => one(c, 'select * from public.admin_update_table($1,$2,$3,$4,$5,$6,$7,$8)', args));
    await assert.rejects(updateTable(S), /ADMIN_REQUIRED/);
    await updateTable(D);
    assert.equal((await one(admin, 'select status from public.tables where id=$1', [table.id])).status, 'out_of_service');
    const dish = await one(admin, "select * from public.menu_items where code='MV-TC-LA02'");
    dish.price = Number(dish.price);
    await actor(right, D, c => one(c, 'select * from public.admin_update_menu_item($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
      [dish.id, dish.category_id, 'Lẩu gà · QA', dish.description, 675000, dish.image_path, false, dish.is_active, dish.is_featured, dish.sort_order, dish, 'Thu Cuc QA']));
    const updated = await one(admin, 'select price,is_available from public.menu_items where id=$1', [dish.id]);
    assert.equal(Number(updated.price), 675000);
    assert.equal(updated.is_available, false);
    assert.equal(Number((await one(admin, 'select total_amount from public.orders where id=$1', [order.id])).total_amount), 2_570_000);
  });
}
