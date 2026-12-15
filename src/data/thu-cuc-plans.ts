// Coordinates are percentages on the corresponding 1400 × 788 render of Chòi lá.pdf.
const ch = [[11.8,50.5],[27.4,50.5],[42.8,50.5],[57.5,50.5],[73,50.5],[88.7,50.5]];
const tiledColumns = [22.5, 33.8, 44.8, 56, 67, 78];
const tiled = [30.5, 64].flatMap(y => tiledColumns.map(x => [x, y]));
const wood = [[31,32.7],[50.6,32.7],[70,32.7],[31,69.3],[50.6,69.3],[70,69.3]];
const glass = [[21.3,30.5],[32.6,30.5],[57.6,30.5],[69,30.5],[39.7,76],[50.6,76]];

function tables(prefix: string, positions: number[][], start = 1) {
  return positions.map(([x, y], index) => ({
    code: prefix + String(index + start).padStart(2, "0"),
    x,
    y,
    seats: 6,
  }));
}

// Page 2 and page 3 are shown separately. The PDF does not name their physical levels.
export const thuCucPlans = [
  {
    key: "choi",
    label: "Chòi lá",
    image: "choi-la.webp",
    alt: "Sáu chòi lá nối tiếp nhau trên sàn ven sông, với cầu thang xuống vườn ở bên phải",
    tables: tables("C", ch),
  },
  {
    key: "san-gach",
    label: "Sàn gỗ · Nền gạch",
    image: "san-go-nen-gach.webp",
    alt: "Mười hai bàn thành hai dãy trên nền gạch, cầu thang bên trái",
    tables: tables("S", tiled),
  },
  {
    key: "san-go",
    label: "Sàn gỗ · Nền gỗ",
    image: "san-go-nen-go.webp",
    alt: "Sáu bàn thành hai dãy trong nhà gỗ, cầu thang bên trái",
    tables: tables("S", wood, 13),
  },
  {
    key: "nha-kinh",
    label: "Nhà kính",
    image: "nha-kinh.webp",
    alt: "Ba phòng kính có hai bàn mỗi phòng, nối bởi lối đi sân vườn",
    tables: tables("N", glass),
  },
] as const;

export const thuCucOverview = {
  image: "tong-the.webp",
  alt: "Toàn cảnh với dãy chòi ven sông, ba nhà kính giữa vườn và nhà gỗ bên phải",
};
