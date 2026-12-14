import type { MenuCombo, MenuItem } from "./restaurant";

// Ghi theo thực đơn giấy Thu Cúc. Mã không phụ thuộc vào thứ tự hiển thị.
export const thuCucCategories = [
  { id: "tc-starters", label: "Khai vị" },
  { id: "tc-pork", label: "Lợn & xôi" },
  { id: "tc-chicken", label: "Gà" },
  { id: "tc-bird", label: "Chim" },
  { id: "tc-fish", label: "Cá & tôm" },
  { id: "tc-hotpot", label: "Lẩu" },
  { id: "tc-rice", label: "Cơm & canh" },
] as const;

type Category = (typeof thuCucCategories)[number]["id"];
type Unit = "đĩa" | "bát" | "con" | "nồi";
function dish(id: string, category: Category, name: string, price: number, unit: Unit): MenuItem {
  return {
    code: "MV-TC-" + id, category, name, price, unit, available: true,
    description: "Tính theo " + unit,
    featured: ["GA01", "CA04", "LA01"].includes(id),
  };
}

export const thuCucDishes = [
  dish("KV01", "tc-starters", "Salad rong biển trứng cua", 55000, "đĩa"),
  dish("KV02", "tc-starters", "Salad cà chua dưa chuột", 40000, "đĩa"),
  dish("KV03", "tc-starters", "Salad hoa quả", 55000, "đĩa"),
  dish("KV04", "tc-starters", "Rau luộc", 40000, "đĩa"),
  dish("KV05", "tc-starters", "Rau xào", 40000, "đĩa"),
  dish("KV06", "tc-starters", "Khoai tây chiên", 45000, "đĩa"),
  dish("KV07", "tc-starters", "Ngô chiên", 45000, "đĩa"),
  dish("KV08", "tc-starters", "Đậu rán", 40000, "đĩa"),
  dish("KV09", "tc-starters", "Đậu sốt cà chua tóp mỡ", 70000, "đĩa"),
  dish("KV10", "tc-starters", "Dưa chuột chẻ", 25000, "đĩa"),
  dish("KV11", "tc-starters", "Dưa muối", 30000, "đĩa"),
  dish("KV12", "tc-starters", "Nộm hoa chuối tai heo", 50000, "đĩa"),
  dish("KV13", "tc-starters", "Rau củ quả luộc", 55000, "đĩa"),
  dish("KV14", "tc-starters", "Mướp đắng ruốc", 50000, "đĩa"),
  dish("KV15", "tc-starters", "Dưa góp", 30000, "đĩa"),

  dish("LO01", "tc-pork", "Lợn rừng hấp", 170000, "đĩa"),
  dish("LO02", "tc-pork", "Lợn rừng xào", 170000, "đĩa"),
  dish("LO03", "tc-pork", "Lợn giả cầy", 170000, "đĩa"),
  dish("LO04", "tc-pork", "Lợn rừng nướng", 170000, "đĩa"),
  dish("LO05", "tc-pork", "Lòng lợn rừng", 150000, "đĩa"),
  dish("LO06", "tc-pork", "Chả lợn rừng", 50000, "đĩa"),
  dish("LO07", "tc-pork", "Canh xương", 50000, "đĩa"),
  dish("LO08", "tc-pork", "Xôi Mường", 50000, "đĩa"),
  dish("LO09", "tc-pork", "Cháo gạo nếp đỗ xanh", 80000, "bát"),

  dish("GA01", "tc-chicken", "Gà hấp lá chanh", 450000, "con"),
  dish("GA02", "tc-chicken", "Gà chiên mắm", 450000, "con"),
  dish("GA03", "tc-chicken", "Gà mẹt", 650000, "con"),
  dish("GA04", "tc-chicken", "Gà rang muối", 450000, "con"),
  dish("GA05", "tc-chicken", "Gà quay", 450000, "con"),
  dish("GA06", "tc-chicken", "Gà nướng", 450000, "con"),
  dish("GA07", "tc-chicken", "Cháo gà", 500000, "con"),

  dish("CH01", "tc-bird", "Chim câu xúc phồng tôm", 220000, "con"),
  dish("CH02", "tc-bird", "Chim quay", 220000, "con"),
  dish("CH03", "tc-bird", "Chim nướng", 220000, "con"),
  dish("CH04", "tc-bird", "Chim xào cà", 220000, "con"),
  dish("CH05", "tc-bird", "Chim xào hành răm", 220000, "con"),
  dish("CH06", "tc-bird", "Xôi chim", 270000, "con"),

  dish("CA01", "tc-fish", "Cá bống sông chiên", 85000, "đĩa"),
  dish("CA02", "tc-fish", "Tôm sông chao", 135000, "đĩa"),
  dish("CA03", "tc-fish", "Tôm sông nướng", 135000, "đĩa"),
  dish("CA04", "tc-fish", "Cá chép om dưa", 410000, "nồi"),
  dish("CA05", "tc-fish", "Cá rô phi nướng", 295000, "con"),
  dish("CA06", "tc-fish", "Cá quả nướng", 350000, "con"),

  dish("LA01", "tc-hotpot", "Lẩu riêu cua bắp bò", 550000, "nồi"),
  dish("LA02", "tc-hotpot", "Lẩu gà", 650000, "nồi"),
  dish("LA03", "tc-hotpot", "Lẩu cháo chim", 550000, "nồi"),
  dish("LA04", "tc-hotpot", "Lẩu chim đông trùng", 550000, "nồi"),
  dish("LA05", "tc-hotpot", "Lẩu cá ngạnh thường", 850000, "nồi"),

  dish("CC01", "tc-rice", "Cơm trắng", 30000, "bát"),
  dish("CC02", "tc-rice", "Cơm rang đĩa nhỏ", 50000, "đĩa"),
  dish("CC03", "tc-rice", "Cơm rang đĩa to", 100000, "đĩa"),
  dish("CC04", "tc-rice", "Thịt rang cháy cạnh", 55000, "bát"),
  dish("CC05", "tc-rice", "Canh thịt chua", 55000, "bát"),
  dish("CC06", "tc-rice", "Canh chua cá ngạnh", 55000, "bát"),
];

export const platterDishes = ["LO01","LO02","LO03","LO04","LO05","LO06","LO07","LO08"].map(id =>
  thuCucDishes.find(item => item.code === "MV-TC-" + id)!
);
export const thuCucCombo: MenuCombo = {
  code: "MV-CB0601", name: "Lợn rừng đủ món", guestCount: 6, price: 960000,
  description: "Mâm 8 món cho 6 người", available: true,
  items: platterDishes.map(item => item.name),
};

// These are enquiries only. Never turn an unknown price into a zero-priced SKU.
export const enquiries = [
  { name: "Lẩu cá ngạnh sông", note: "Cần đặt trước", price: 1200000, unit: "nồi" },
  { name: "Cá ngạnh nướng", note: "Liên hệ để xác nhận giá" },
  { name: "Cá tầm", note: "Súp, nộm, rang muối, om chuối đậu hoặc lẩu" },
  { name: "Cá trinh", note: "Nướng, hấp xì dầu, lẩu hoặc canh chua" },
  { name: "Cá chép giòn", note: "Nộm, nướng, xào nấm hoặc lẩu" },
  { name: "Thỏ", note: "Tiết canh, hấp, nướng hoặc nấu cà ri" },
  { name: "Mèo", note: "Lòng xào, hấp nguyên con, xương nấu cháo hoặc lẩu" },
  { name: "Ba ba", note: "Tiết mật, rang muối, om chuối đậu hoặc lẩu" },
];

export function normalizeMenuText(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();
}
