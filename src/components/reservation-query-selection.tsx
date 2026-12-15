"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { ReservationArea } from "@/lib/thu-cuc-reservation-layout";
import { resolveReservationSelection } from "@/lib/reservation-selection";

export function ReservationQuerySelection({ floors, onSelect }: {
  floors: readonly ReservationArea[];
  onSelect: (selection: { floorSlug: string; tableCode: string }) => void;
}) {
  const searchParams = useSearchParams();
  const requestedTable = searchParams.get("table") ?? searchParams.get("ban");
  const requestedFloor = searchParams.get("floor") ?? floors.find(area => area.tables.some(table => table.code === requestedTable))?.slug ?? null;

  useEffect(() => {
    const selection = resolveReservationSelection(floors, requestedFloor, requestedTable);
    if (selection) onSelect(selection);
  }, [floors, onSelect, requestedFloor, requestedTable]);

  return null;
}
