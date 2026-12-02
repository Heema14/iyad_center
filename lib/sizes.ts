// دليل المقاسات. جداول إرشادية عامة وليست قياسات قطع المحل نفسها.
//
// المصادر:
//  - عبايات (المقاس = الطول، يقابله طول الجسم): Hawaa Clothing، Abaya Sizing Guide
//      https://hawaaclothing.com/pages/abaya-sizing-guide
//    وللمقارنة: Aab Collection https://us.aabcollection.com/pages/aab-size-guide
//    وSouq Annisa: «مقاس العباية غالباً = الطول بالإنش»، وأضيفي 2-3 إنش مع الكعب.
//  - ملابس (S-XL): Merrell، Women's Clothing Size Chart (قياسات الجسم بالسنتيمتر)
//      https://www.merrell.com/CA/en_CA/size-charts/womens-clothing.html
//  - القاعدة المشتركة بين المصادر: بين مقاسين يُختار الأكبر.
// الملابس الواسعة (عبايات، جلابيات) تحتاج عادةً زيادة 5-10 سم على قياسات الجسم (Souq Annisa: 2-4 إنش).

export type GuideKind = "length" | "body";

export const LENGTH_ROWS = [
  { size: "50", min: 149, max: 153 },
  { size: "52", min: 155, max: 157.5 },
  { size: "54", min: 160, max: 162 },
  { size: "56", min: 165, max: 167.5 },
  { size: "58", min: 170, max: 172 },
  { size: "60", min: 175, max: 177.5 },
] as const;

export const BODY_ROWS = [
  { size: "XS", bust: [76, 81], waist: [56, 61], hip: [87, 92] },
  { size: "S", bust: [81, 86], waist: [61, 66], hip: [92, 96] },
  { size: "M", bust: [91, 94], waist: [67, 71], hip: [97, 102] },
  { size: "L", bust: [96, 102], waist: [72, 79], hip: [103, 110] },
  { size: "XL", bust: [104, 109], waist: [80, 87], hip: [111, 117] },
] as const;

const LETTERS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

// أي دليل يناسب مقاسات الموديل؟ أرقام (50-64) = أطوال، حروف = قياسات جسم، غير ذلك = لا دليل
export function guideKind(sizes: string[]): GuideKind | null {
  if (sizes.length === 0) return null;
  if (sizes.every((s) => /^\d{2}$/.test(s) && Number(s) >= 46 && Number(s) <= 66)) return "length";
  if (sizes.every((s) => LETTERS.includes(s.toUpperCase()))) return "body";
  return null;
}

export const toInch = (cm: number) => Math.round((cm / 2.54) * 10) / 10;

export type Recommendation = {
  size: string; // المقاس بحسب الجدول
  pick: string | null; // أقرب مقاس متوفر في هذا الموديل (قد يختلف عن size)
  note: string;
} | null;

// أقرب مقاس متوفر: نفس المقاس، وإلا الأكبر منه، وإلا الأصغر المتاح
function nearest(order: string[], size: string, available: string[]): string | null {
  const have = new Set(available.map((s) => s.toUpperCase()));
  if (have.has(size)) return available.find((s) => s.toUpperCase() === size) ?? size;
  const i = order.indexOf(size);
  for (let j = i + 1; j < order.length; j++) if (have.has(order[j])) return available.find((s) => s.toUpperCase() === order[j]) ?? order[j];
  for (let j = i - 1; j >= 0; j--) if (have.has(order[j])) return available.find((s) => s.toUpperCase() === order[j]) ?? order[j];
  return null;
}

// الطول بالسنتيمتر -> مقاس العباية. بين مقاسين نصعد للأكبر
export function recommendLength(heightCm: number, available: string[]): Recommendation {
  if (!(heightCm > 0)) return null;
  const last = LENGTH_ROWS[LENGTH_ROWS.length - 1];
  if (heightCm > last.max + 0.0001 && heightCm > last.max) return null; // أطول من الجدول: يُسأل المحل
  const row = LENGTH_ROWS.find((r) => heightCm <= r.max)!;
  let note = "";
  if (heightCm < LENGTH_ROWS[0].min) note = "أقصر من الجدول، ممكن تقصير العباية.";
  else if (heightCm < row.min) note = "طولك بين مقاسين، اخترنا الأكبر كما ينصح عادةً.";
  const pick = nearest(LENGTH_ROWS.map((r) => r.size), row.size, available);
  if (pick && pick !== row.size) note = `${note} مقاس ${row.size} غير متوفر في هذا الموديل، الأقرب ${pick}.`.trim();
  return { size: row.size, pick, note };
}

// الصدر والورك (والخصر اختياري) بالسنتيمتر -> مقاس. نختار أصغر مقاس يتسع لأكبر قياس
export function recommendBody(bust: number, hip: number, waist: number | null, available: string[]): Recommendation {
  if (!(bust > 0) || !(hip > 0)) return null;
  const row = BODY_ROWS.find((r) => bust <= r.bust[1] && hip <= r.hip[1] && (waist === null || waist <= r.waist[1]));
  if (!row) return null; // أكبر من XL في الجدول: يُسأل المحل
  const note = "الجدول لقياسات الجسم، والملابس الواسعة تحتاج غالباً زيادة 5-10 سم.";
  const pick = nearest(BODY_ROWS.map((r) => r.size), row.size, available);
  return { size: row.size, pick, note: pick && pick !== row.size ? `مقاس ${row.size} غير متوفر في هذا الموديل، الأقرب ${pick}. ${note}` : note };
}
