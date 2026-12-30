"use client";
import { Suspense, useCallback, useRef, useState } from "react";
import { FloorPlan } from "@/components/floor-plan";
import { ReservationQuerySelection } from "@/components/reservation-query-selection";
import { restaurantFloors as canonicalFloors, type RestaurantFloor, type RestaurantTable } from "@/data/restaurant";
import type { ReservationArea } from "@/lib/thu-cuc-reservation-layout";
import { ThuCucBookingMap } from "@/components/thu-cuc-booking-map";
import Link from "next/link";
import type { AvailableTable } from "@/lib/booking-input";
import { floorLabel } from "@/lib/floor-label";
import { siteConfig } from "@/config/site";
import { bookingTimes, localDate, type ReservationOptions } from "@/lib/reservation-options";

export function ReservationPreview({ demo = true, mutationsEnabled = false, floors = canonicalFloors, options }: {
  demo?: boolean; mutationsEnabled?: boolean; floors?: readonly ReservationArea[]; options?: ReservationOptions;
}) {
  const restaurantFloors = floors;
  const [floorSlug, setFloorSlug] = useState<string>(restaurantFloors[0].slug);
  const [tableCode, setTableCode] = useState<string>(restaurantFloors[0].tables[0].code);
  const [date, setDate] = useState("");
  const [preferredTime, setTime] = useState("18:00");
  const times = bookingTimes(date, options);
  const time = times.includes(preferredTime) ? preferredTime : (times[0] ?? "");
  const maxGuests = Math.min(options?.maxGuests ?? 8, Math.max(...floors.flatMap(f => f.tables.map(t => t.capacity))));
  const [guests, setGuests] = useState(String(Math.min(2, maxGuests)));
  const [confirmed, setConfirmed] = useState(false);
  const [available, setAvailable] = useState<AvailableTable[] | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [created, setCreated] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);
  const requestKey = useRef<string | null>(null);
  const busy = useRef(false);
  const revision = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const floor = restaurantFloors.find((item) => item.slug === floorSlug) ?? restaurantFloors[0];
  const selected = available?.find(table => table.table_code === tableCode && table.area_code === floor.areaCode);
  const invalidate = useCallback(() => {
    revision.current++;
    setAvailable(null);
    setMessage("");
    setCreated(false);
    setCreatedBookingId(null);
    requestKey.current = null;
  }, []);
  const applyQuerySelection = useCallback((selection: { floorSlug: string; tableCode: string }) => {
    setFloorSlug(selection.floorSlug);
    setTableCode(selection.tableCode);
    setConfirmed(false);
    invalidate();
  }, [invalidate]);
  function notify(text: string, error = false) {
    setMessage(text); setFailed(error);
    requestAnimationFrame(() => summaryRef.current?.focus());
  }
  async function findTables() {
    if (busy.current || !date || !time) { if (!busy.current) notify("Vui lòng chọn ngày và giờ để kiểm tra bàn.", true); return; }
    const current = revision.current;
    busy.current = true; setPending(true); setAvailable(null); setMessage("");
    try {
      const query = new URLSearchParams({ startsAt: `${date}T${time}:00+07:00`, guests });
      const response = await fetch(`/api/availability?${query}`, { cache: "no-store" });
      const result = await response.json();
      if (current !== revision.current) return;
      if (!response.ok) { notify(result.message || "Chưa thể kiểm tra bàn.", true); return; }
      setAvailable(result.tables);
      notify(result.tables.length ? "Chọn bàn trống trên sơ đồ." : "Không có bàn phù hợp. Hãy đổi thời gian hoặc số khách.");
    } catch { if (current === revision.current) notify("Chưa kiểm tra được bàn trống. Vui lòng thử lại.", true); }
    finally { busy.current = false; setPending(false); }
  }
  async function submitBooking() {
    if (busy.current || created || !formRef.current?.reportValidity()) return;
    if (!mutationsEnabled) { notify("Nhà hàng tạm ngừng nhận đặt bàn trực tuyến.", true); return; }
    if (!selected) { notify("Vui lòng chọn một bàn trống.", true); return; }
    busy.current = true; setPending(true); setNeedsLogin(false);
    requestKey.current ??= crypto.randomUUID();
    const fields = new FormData(formRef.current);
    try {
      const response = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startsAt: `${date}T${time}:00+07:00`, guests: Number(guests), tableId: selected.table_id, idempotencyKey: requestKey.current, name: fields.get("name"), phone: fields.get("phone"), notes: fields.get("notes") }) });
      const result = await response.json();
      if (!response.ok) {
        setNeedsLogin(response.status === 401);
        if (response.status === 409 || response.status === 422) setAvailable(null);
        notify(result.message || "Chưa xác nhận kết quả. Thử lại cùng thông tin.", true); return;
      }
      setCreated(true);
      setCreatedBookingId(result.booking.id);
      notify(result.booking.status === "pending" ? `Đang chờ nhà hàng xác nhận. Hạn chờ: ${new Date(result.booking.expiresAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}.` : result.booking.status === "cancelled" ? "Yêu cầu trước đã hủy hoặc hết hạn." : "Nhà hàng đã xử lý yêu cầu trước đó.");
    } catch { notify("Chưa nhận được phản hồi. Vui lòng thử lại với cùng thông tin.", true); }
    finally { busy.current = false; setPending(false); }
  }
  function confirmPreview() {
    if (!formRef.current?.reportValidity()) return;
    setConfirmed(true);
    requestAnimationFrame(() => summaryRef.current?.focus());
  }
  function selectTable(table: RestaurantTable) {
    setTableCode(table.code);
    setConfirmed(false);
    setCreated(false);
    requestKey.current = null;
  }
  return <>
    {!demo && !mutationsEnabled && <p role="status">Nhà hàng tạm ngừng nhận đặt bàn trực tuyến.</p>}
    <form ref={formRef} method="post" action="/api/bookings" className="reservation-form" onSubmit={(event) => { event.preventDefault(); if (!demo) void submitBooking(); }} autoComplete="off" aria-busy={pending} onChange={() => { setConfirmed(false); setCreated(false); requestKey.current = null; }}>
      <Suspense fallback={null}><ReservationQuerySelection floors={restaurantFloors} onSelect={applyQuerySelection} /></Suspense>
      <fieldset disabled={pending}><legend><span>01</span> Thời gian & số khách</legend><div className="form-grid" onChange={invalidate}>
        <label htmlFor="preview-date">Ngày<input id="preview-date" type="date" required min={options && localDate(options.earliest)} max={options && localDate(options.latest)} value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <label htmlFor="preview-time">Giờ<select id="preview-time" value={time} disabled={!time} onChange={(event) => setTime(event.target.value)}>
          {!time && <option value="">Không có giờ phù hợp</option>}
          {times.map(item => <option key={item}>{item}</option>)}
        </select></label>
        <label htmlFor="preview-guests">Số khách<select id="preview-guests" value={guests} onChange={(event) => setGuests(event.target.value)}>
          {Array.from({ length: maxGuests }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1} người</option>)}
        </select></label>
      </div>
      {!time && <p role="status">Vui lòng chọn ngày khác.</p>}
      {!demo && <p className="small-note">Đoàn trên {maxGuests} khách vui lòng <a className="text-link" href={`tel:${siteConfig.hotline.replaceAll(" ", "")}`}>gọi {siteConfig.hotline}</a> để được sắp xếp bàn.</p>}
      {!demo && <button type="button" className="button button-secondary" onClick={() => void findTables()} disabled={pending || !time}>{pending ? "Đang xử lý…" : "Kiểm tra bàn"}</button>}</fieldset>
      {!demo && <div ref={summaryRef} tabIndex={-1} role={failed ? "alert" : "status"} className={message ? "preview-confirmation" : ""}>{message && <p>{message}</p>}{created && createdBookingId && <Link className="text-link" href={`/my-bookings/${createdBookingId}`}>Xem chi tiết đặt bàn</Link>}{failed && !date && message && <a href="#preview-date">Chọn ngày đặt bàn</a>}{needsLogin && <Link href="/login">Đăng nhập</Link>}</div>}
      <fieldset disabled={pending} aria-describedby={demo ? "sample-plan-note" : undefined}>
        <legend><span>02</span> Không gian & bàn</legend>
        {demo && <p id="sample-plan-note" className="mb-5 border-l-4 border-[#845431] bg-[#eee8da] p-4 font-semibold text-[#203e32]">
          {floor.photo ? "Bản xem thử. Bạn chưa đặt bàn." : "Dữ liệu xem thử, không phải sơ đồ bàn Thu Cúc"}
        </p>}
        <div className="form-grid form-grid-two"><label htmlFor="preview-floor">{floor.photo ? "Khu vực" : "Tầng"}<select id="preview-floor" value={floorSlug} onChange={(event) => { const next = restaurantFloors.find((item) => item.slug === event.target.value)!; setFloorSlug(next.slug); setTableCode(next.tables[0].code); }}>{restaurantFloors.map((item) => <option key={item.slug} value={item.slug}>{item.photo ? item.name : floorLabel(item.level, item.name)}</option>)}</select></label><label htmlFor="preview-table">Bàn đang xem<select id="preview-table" value={tableCode} onChange={(event) => setTableCode(event.target.value)}>{floor.tables.map((table) => <option key={table.code} value={table.code} disabled={available !== null && !available.some(item => item.table_code === table.code)}>{table.code} · {table.capacity} chỗ · {table.position}{available !== null && !available.some(item => item.table_code === table.code) ? " · không khả dụng" : ""}</option>)}</select></label></div>
        {floor.photo
          ? <ThuCucBookingMap key={floor.slug} area={floor} selectedCode={tableCode} availableCodes={available?.filter(table => table.area_code === floor.areaCode).map(table => table.table_code)} onSelect={selectTable} />
          : <FloorPlan key={floor.slug} floor={floor as RestaurantFloor} selectedCode={tableCode} availableCodes={available?.map(table => table.table_code)} onTableSelect={selectTable} />}
      </fieldset>
      <fieldset disabled={pending || (!demo && !mutationsEnabled)}><legend><span>03</span> {demo ? "Thông tin khách · Dữ liệu thử" : "Thông tin khách"}</legend><div className="form-grid form-grid-two"><label htmlFor="preview-name">Tên khách<input id="preview-name" name="name" required maxLength={120} placeholder={demo ? "Ví dụ: Khách demo" : "Họ và tên của bạn"} /></label><label htmlFor="preview-phone">Điện thoại<input id="preview-phone" name="phone" type="tel" required pattern="[0-9+ ().-]{8,32}" maxLength={32} placeholder={demo ? "Ví dụ: 0900000000" : "Số điện thoại liên hệ"} /></label></div><label htmlFor="preview-note">Ghi chú (không bắt buộc)<textarea id="preview-note" name="notes" maxLength={1000} rows={3} placeholder={demo ? "Ghi chú thử nghiệm" : "Ví dụ: Cần ghế cho trẻ em"} /></label></fieldset>
      <div className="reservation-confirm">{demo ? <button type="button" className="button button-primary" onClick={confirmPreview}>Xem xác nhận mô phỏng ↗</button> : <button type="submit" className="button button-primary" disabled={!mutationsEnabled || !selected || pending || created}>{pending ? "Đang xử lý…" : "Gửi yêu cầu đặt bàn"}</button>}</div>
      {demo && <div ref={summaryRef} tabIndex={-1} role="status" className={confirmed ? "preview-confirmation" : ""}>{confirmed && <><p className="eyebrow">Tóm tắt lựa chọn · Chưa tạo đặt bàn</p><h2>{floor.name} · {tableCode}</h2><p>{date.split("-").reverse().join("/")} · {time} · {guests} khách</p><p>Bản xem thử chưa gửi yêu cầu đến nhà hàng.</p></>}</div>}
    </form>
  </>;
}
