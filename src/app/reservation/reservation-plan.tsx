"use client";

import { useSearchParams } from "next/navigation";
import { ThuCucPlan } from "../spaces/thu-cuc-plan";

export function ReservationPlan() {
  const code = useSearchParams().get("ban") ?? undefined;
  return <ThuCucPlan key={code} initialCode={code} booking />;
}
