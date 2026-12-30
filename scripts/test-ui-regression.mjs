import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import ts from 'typescript';

const jsx = (type, props, key) => ({ type, props, key });
async function load(file, modules = {}, globals = {}) {
  const exports = {};
  const source = await readFile(new URL('../' + file, import.meta.url), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    { exports, Intl, process, ...globals, require(name) { assert(name in modules, name); return modules[name]; } });
  return exports;
}
function harness() {
  let cursor = 0; const states = [];
  return { reset() { cursor = 0; }, unmount() { states.length = 0; cursor = 0; }, modules: {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    react: { Suspense: 'Suspense', useCallback: fn => fn,
      useState(initial) { const slot = cursor++; if (!(slot in states)) states[slot] = typeof initial === 'function' ? initial() : initial;
        return [states[slot], next => { states[slot] = typeof next === 'function' ? next(states[slot]) : next; }]; },
      useRef(initial) { const slot = cursor++; if (!(slot in states)) states[slot] = { current: initial }; return states[slot]; } },
    'next/link': { default: 'a' }, 'next/navigation': { useRouter: () => ({ refresh() {} }) },
  } };
}
function nodes(n) { if (Array.isArray(n)) return n.flatMap(nodes); return n?.props ? [n, ...nodes(n.props.children)] : []; }
const data = await load('src/data/restaurant.ts');
const admin = await load('src/lib/admin.ts', { 'server-only': {} }, { Error });
assert.equal(admin.adminErrorMessage(new Error('AREA_UNAVAILABLE')), 'Không thể lưu bàn vì khu vực của bàn đã ngừng hoạt động.');
const label = await load('src/lib/floor-label.ts');
assert.equal(label.floorLabel(1, 'Mộc Gia'), 'Tầng 1 · Mộc Gia');
assert.equal(label.floorLabel(1, 'Tầng 1 · Mộc Gia'), 'Tầng 1 · Mộc Gia');
assert.equal(label.floorLabel(2, 'Khu họp mặt'), 'Tầng 2 · Khu họp mặt');

const plans = await load('src/data/thu-cuc-plans.ts');
const layouts = await load('src/lib/thu-cuc-reservation-layout.ts', { '@/data/thu-cuc-plans': plans });
const groups = await load('src/lib/staff-table-groups.ts', { '@/data/restaurant': data, '@/lib/thu-cuc-reservation-layout': layouts });
const staff = harness();
const board = await load('src/components/staff-table-board.tsx', { ...staff.modules, '@/components/floor-plan': { FloorPlan: 'FloorPlan' }, '@/lib/staff-table-groups': groups });
const live = [{ id: 'fixture', code: 'T1-B01', capacity: 3, description: 'Live description', status: 'available', is_active: true },
  { id: 'hidden', code: 'T1-B02', capacity: 2, description: 'Hidden', status: 'available', is_active: false }];
const floor = nodes(board.StaffTableBoard({ initialTables: live })).find(n => n.type === 'FloorPlan').props.floor;
assert.equal(floor.tables.length, 1); assert.equal(floor.tables[0].capacity, 3); assert.equal(floor.tables[0].position, 'Live description');
assert.equal(floor.tables[0].planX, data.restaurantFloors[0].tables[0].planX);
staff.reset();
assert.equal(nodes(board.StaffTableBoard({ initialTables: [] })).find(n => n.type === 'FloorPlan').props.floor.tables.length, 0);

staff.unmount();
const thuCucBoard = nodes(board.StaffTableBoard({ initialTables: [
  { id: 'glass', code: 'N04', capacity: 6, description: 'Nhà kính', status: 'cleaning', is_active: true },
  { id: 'hidden', code: 'N05', capacity: 6, description: 'Inactive', status: 'available', is_active: false },
] }));
assert(thuCucBoard.some(node => node.type === 'button' && node.props.children === 'Nhà kính'));
assert(thuCucBoard.some(node => node.type === 'button' && node.props.children === 'Đã dọn xong'));
assert(!JSON.stringify(thuCucBoard).includes('N05'));
assert.deepEqual(Array.from(groups.staffTableGroups([{ code: 'C02' }, { code: 'S16' }, { code: 'N06' }]), group => group.value), ['tc-choi','tc-san-go','tc-nha-kinh']);

const h = harness(); let payload;
const thuCuc = await load('src/data/thu-cuc.ts');
const panel = await load('src/components/customer-order-panel.tsx', { ...h.modules, '@/data/thu-cuc': thuCuc, '@/lib/order-shared': { orderStatusLabel: s => s } },
  { crypto: { randomUUID: () => 'fixture-key' }, fetch: async (_url, options) => { payload = JSON.parse(options.body); return { ok: true, json: async () => ({ order: { status: 'pending' } }) }; } });
const snapshot = (version, quantity) => ({ id: 'order', version, status: 'pending', total_amount: quantity * 89000, history: [],
  items: [{ id: 'line', item_type: 'dish', item_code: 'MV-KV01', item_name: 'Fixture', quantity, unit_price: 89000, line_total: quantity * 89000 }] });
const props = { bookingId: 'booking', bookingStatus: 'confirmed', enabled: true, catalogue: [{ kind: 'dish', code: 'MV-KV01', name: 'Fixture', price: 89000, available: true }] };
const v1 = panel.CustomerOrderPanel({ ...props, initialOrder: snapshot(1, 1) });
let tree = v1.type(v1.props);
nodes(tree).find(n => n.type === 'input' && n.props.type === 'number').props.onChange({ target: { value: '3' } });
h.reset(); tree = v1.type(v1.props);
assert.equal(nodes(tree).find(n => n.type === 'input' && n.props.type === 'number').props.value, 3, 'Unchanged version retains edits');
const v2 = panel.CustomerOrderPanel({ ...props, initialOrder: snapshot(2, 2) });
assert.notEqual(v1.key, v2.key, 'New server version must remount the draft');
h.unmount(); tree = v2.type(v2.props);
assert.equal(nodes(tree).find(n => n.type === 'input' && n.props.type === 'number').props.value, 2);
await nodes(tree).find(n => n.type === 'button' && n.props.children === 'Cập nhật đơn món').props.onClick();
assert.equal(payload.expectedVersion, 2); assert.equal(payload.items[0].quantity, 2);
const newBooking = panel.CustomerOrderPanel({ ...props, bookingId: 'other-booking', initialOrder: null });
assert.notEqual(v2.key, newBooking.key);

h.unmount();
const newOrder = panel.CustomerOrderPanel({ ...props, initialOrder: null,
  catalogue: thuCuc.thuCucDishes.map(d => ({ ...d, kind: 'dish' })) });
function renderOrder() {
  h.reset();
  return nodes(newOrder.type(newOrder.props));
}
function searchOrder(value) {
  renderOrder().find(n => n.props.type === 'search').props.onChange({ target: { value } });
}
searchOrder('lau ga');
const results = renderOrder().filter(n => n.props.type === 'number');
assert.equal(results.length, 1);
assert.equal(results[0].props['aria-label'], 'Số lượng Lẩu gà');
results[0].props.onChange({target: {value:'2'}});
searchOrder('dau ran');
assert.equal(renderOrder().find(n => n.props.type === 'number').props['aria-label'], 'Số lượng Đậu rán');
await renderOrder().find(n => n.type === 'button' && n.props.children === 'Gửi đơn món').props.onClick();
assert.deepEqual(payload.items, [{ kind: 'dish', code: 'MV-TC-LA02', quantity: 2 }], 'Search keeps selected quantities');

const reservation = harness();
const schedule = await load('src/lib/reservation-options.ts');
const preview = await load('src/components/reservation-preview.tsx', { ...reservation.modules, '@/components/floor-plan': { FloorPlan: 'FloorPlan' },
  '@/lib/reservation-options': schedule, '@/config/site': await load('src/config/site.ts'),
  '@/components/thu-cuc-booking-map': { ThuCucBookingMap: 'ThuCucBookingMap' }, '@/components/reservation-query-selection': { ReservationQuerySelection: 'QuerySelection' }, '@/data/restaurant': data, '@/lib/floor-label': label });
const liveFloors = data.restaurantFloors.map(f => ({ ...f, name: `Tầng ${f.level} · ${f.name}` }));
const liveTree = preview.ReservationPreview({ demo: false, mutationsEnabled: true, floors: liveFloors });
assert.doesNotMatch(JSON.stringify(liveTree), /database|tài khoản Customer|Kết quả tìm bàn chưa giữ chỗ|Thông tin liên hệ chỉ được gửi/i);
assert.equal(nodes(liveTree).filter(n => n.type === 'button' && n.props.type === 'submit').length, 1);
assert(!JSON.stringify(liveTree).includes('Dữ liệu thử')); assert(!JSON.stringify(liveTree).includes('Khách demo'));
assert.equal(nodes(liveTree).find(n => n.type === 'input' && n.props.name === 'name').props.placeholder, 'Họ và tên của bạn');
assert.equal(nodes(liveTree).find(n => n.type === 'option' && n.props.value === 'floor-1').props.children, 'Tầng 1 · Mộc Gia');
reservation.unmount();
assert(JSON.stringify(preview.ReservationPreview({ demo: true })).includes('Dữ liệu thử'), 'Pages must retain demo distinction');
reservation.unmount();
const policy = { max_guests: 8, duration_minutes: 120, buffer_minutes: 15, min_notice_minutes: 30, max_advance_days: 3 };
const hours = Array.from({length: 7}, (_, weekday) => ({ weekday, opens_at: '10:00:00', closes_at: '22:00:00' }));
const now = Date.parse('2027-01-02T17:45:00+07:00');
const options = schedule.reservationOptions(policy, hours, ['2027-01-03'], now);
assert.deepEqual([...schedule.bookingTimes('2027-01-02', options)], ['19:00']);
assert.equal(schedule.bookingTimes('2027-01-05', options).at(-1), '16:00');
assert.equal(schedule.bookingTimes('2027-01-06', options).length, 0);
assert.equal(schedule.localDate(Date.parse('2027-01-02T18:00Z')), '2027-01-03');
const later = schedule.reservationOptions(policy, [{weekday: 0, opens_at:'18:00', closes_at:'22:15'}], [], now);
assert.equal(schedule.bookingTimes('2027-01-03', later).at(-1), '20:00');
const renderBooking = (config = options) => {
  reservation.reset();
  return nodes(preview.ReservationPreview({ demo:false, mutationsEnabled:true, floors:layouts.thuCucReservationAreas, options:config }));
};
const control = (id, config) => renderBooking(config).find(n => n.props.id === 'preview-' + id);
assert.equal(nodes(control('guests')).filter(n => n.type === 'option').length, 6);
assert.equal(nodes(control('guests', {...options, maxGuests:4})).filter(n => n.type === 'option').length, 4);
assert(!JSON.stringify(control('time')).includes('20:00'));
assert(renderBooking().some(n => n.props.href === 'tel:0988178118'));
control('date').props.onChange({target:{value:'2027-01-03'}});
assert.equal(control('time').props.disabled, true);
assert.equal(renderBooking().find(n => n.props.children === 'Kiểm tra bàn').props.disabled, true);
control('date').props.onChange({target:{value:'2027-01-04'}});
assert.equal(control('time').props.value, '18:00');
console.log('PASS Thu Cuc capacity, group hotline, service window, closing buffer, closure, notice and advance limits.');
console.log('PASS synthetic UI regressions: Staff live capacity/description/active/empty; version-keyed order draft; live/demo copy and floor labels. NOT browser/JWT/SQL integration.');
