import { restaurantFloors } from "@/data/restaurant";
import { thuCucReservationAreas } from "@/lib/thu-cuc-reservation-layout";

const thuCucGroups = thuCucReservationAreas.map(area => ({
  value: area.areaCode, label: area.name, legacyFloor: null,
  codes: new Set(area.tables.map(table => table.code)),
}));

const legacyGroups = restaurantFloors.map(floor => ({
  value: String(floor.level), label: `Tầng ${floor.level} · ${floor.name}`, legacyFloor: floor,
  codes: new Set(floor.tables.map(table => table.code)),
}));

const groups = [...thuCucGroups, ...legacyGroups];

export function staffTableGroups(tables: readonly { code: string }[]) {
  const present = groups.filter(group => tables.some(table => group.codes.has(table.code)));
  const otherCodes = tables.filter(table => !groups.some(group => group.codes.has(table.code))).map(table => table.code);
  if (otherCodes.length) {
    present.push({ value: "other", label: "Bàn khác", legacyFloor: null, codes: new Set(otherCodes) });
  }
  return present.length ? present : legacyGroups;
}
