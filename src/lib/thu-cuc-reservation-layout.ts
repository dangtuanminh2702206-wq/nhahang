import type { RestaurantFloor } from "@/data/restaurant";
import { thuCucPlans } from "@/data/thu-cuc-plans";

export type ReservationArea = Omit<RestaurantFloor, "slug" | "areaCode"> & {
  slug: string;
  areaCode: string;
  photo?: { image: string; alt: string };
};

export const thuCucReservationAreas: readonly ReservationArea[] = thuCucPlans.map((plan, index) => ({
  slug: plan.key,
  areaCode: "tc-" + plan.key,
  level: index + 1,
  name: plan.label,
  subtitle: "",
  description: "",
  features: [],
  planLandmarks: [],
  photo: { image: plan.image, alt: plan.alt },
  tables: plan.tables.map(table => ({
    code: table.code, capacity: table.seats, position: plan.label,
    planX: table.x, planY: table.y, nearbyLandmarks: [],
  })),
}));
