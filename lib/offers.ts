import type { Offer, Product } from "./types";

const TZ = "Asia/Gaza";

// ---------- التواريخ بتوقيت غزة ----------
// المحل في غزة، فـ "ينتهي يوم 20" يعني نهاية ذلك اليوم بتوقيت غزة (مع مراعاة التوقيت الصيفي)،
// وليس بتوقيت الخادم.

// فرق التوقيت (بالميلي ثانية) بين غزة وUTC عند لحظة معيّنة
function offsetAt(ts: number): number {
  const p = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ts));
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - ts;
}

/** "2026-11-20" → لحظة بداية اليوم (أو نهايته 23:59:59) بتوقيت غزة. NaN إذا التاريخ غير صالح */
export function fromGazaDate(date: string, endOfDay: boolean): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return NaN;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return NaN; // مثل 2026-02-31
  const wall = Date.UTC(y, mo - 1, d, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0);
  // نصحّح الفرق مرتين لأن التوقيت الصيفي قد يتغير داخل الفترة
  return wall - offsetAt(wall - offsetAt(wall));
}

/** لحظة → "2026-11-20" بتوقيت غزة (لحقل التاريخ في الأدمن) */
export const gazaDate = (ts: number) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: TZ });

// ---------- العروض ----------

/** هل العرض فعّال الآن؟ مفعّل من الأدمن + بدأ + لم ينتهِ */
export const isLive = (o: Offer, now = Date.now()) => o.active && o.startsAt <= now && o.endsAt > now;

/**
 * يطبّق العروض الفعّالة على الأسعار: السعر الجديد = السعر × (1 - الخصم)، ويصير السعر الأصلي "قبل الخصم".
 * إذا كان الموديل في أكثر من عرض يُطبَّق الأكبر. لا يغيّر المصفوفة الأصلية.
 */
export function applyOffers(products: Product[], offers: Offer[], now = Date.now()): Product[] {
  const best = new Map<string, number>(); // رقم الموديل -> أكبر نسبة خصم
  for (const o of offers) {
    if (!isLive(o, now)) continue;
    for (const id of o.productIds) best.set(id, Math.max(best.get(id) ?? 0, o.discount));
  }
  return products.map((p) => {
    const d = best.get(p.id);
    if (!d) return p;
    return { ...p, price: Math.round(p.price * (1 - d / 100)), oldPrice: p.price };
  });
}

// جمع عربي مبسّط: 1 مفرد، 2 مثنّى، 3 إلى 10 جمع، 11 فأكثر مفرد منصوب
const plural = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`;

/** نص "ينتهي بعد ..." للزائر */
export function endsIn(endsAt: number, now = Date.now()): string {
  const hours = Math.max(1, Math.ceil((endsAt - now) / 3_600_000));
  if (hours <= 24) return `ينتهي خلال ${plural(hours, "ساعة", "ساعتين", "ساعات", "ساعة")}`;
  return `ينتهي بعد ${plural(Math.ceil(hours / 24), "يوم", "يومين", "أيام", "يوماً")}`;
}
