type Policy = {
  max_guests: number;
  duration_minutes: number;
  buffer_minutes: number;
  min_notice_minutes: number;
  max_advance_days: number;
};
type Window = { weekday: number; opens_at: string; closes_at: string };

// Vietnam time, matching the offset used by the booking API.
export function localDate(timestamp: number) {
  return new Date(timestamp + 7 * 3600000).toISOString().slice(0, 10);
}

function seconds(time: string) {
  const [hour, minute, second = 0] = time.split(":").map(Number);
  return hour * 3600 + minute * 60 + second;
}

// Only derive service hours. Availability and booking still require server validation.
export function reservationOptions(policy: Policy, hours: Window[], closed: string[], now: number) {
  const earliest = now + policy.min_notice_minutes * 60000;
  const latest = now + policy.max_advance_days * 86400000;
  const occupied = (policy.duration_minutes + policy.buffer_minutes) * 60;
  const slots = ["10:00", "12:00", "14:00", "16:00", "18:00", "19:00", "20:00"];
  const byDay = Array.from({ length: 7 }, (_, weekday) =>
    slots.filter(slot => {
      const start = seconds(slot);
      const end = start + occupied;
      return end < 86400 && hours.some(h => h.weekday === weekday &&
        seconds(h.opens_at) <= start && seconds(h.closes_at) >= end);
    })
  );
  return { byDay, closed, earliest, latest, maxGuests: policy.max_guests };
}

export type ReservationOptions = ReturnType<typeof reservationOptions>;

export function bookingTimes(date: string, options?: ReservationOptions) {
  if (!options) return ["10:00", "12:00", "14:00", "16:00", "18:00", "19:00"];
  if (!date) return [...new Set(options.byDay.flat())].sort();
  if (options.closed.includes(date)) return [];
  const weekday = new Date(date + "T00:00:00Z").getUTCDay();
  return options.byDay[weekday].filter(time => {
    const start = Date.parse(date + "T" + time + ":00+07:00");
    return start >= options.earliest && start <= options.latest;
  });
}
