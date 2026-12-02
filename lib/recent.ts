import type { Product } from "./types";

// «وصل حديثاً»: الموديلات المضافة خلال آخر RECENT_DAYS يوماً (من تاريخ الإضافة في قاعدة البيانات)
export const RECENT_DAYS = 30;
const DAY = 86_400_000;

export function recentProducts(products: Product[], now = Date.now()): Product[] {
  return products
    .filter((p) => p.createdAt > 0 && now - p.createdAt <= RECENT_DAYS * DAY)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export const hasRecent = (products: Product[], now = Date.now()) => recentProducts(products, now).length > 0;

// يُحسب على الخادم ويُمرَّر نصاً جاهزاً للبطاقة، فلا يختلف بين الخادم والمتصفح
export function addedNote(createdAt: number, now = Date.now()): string {
  const fmtDay = (t: number) =>
    new Intl.DateTimeFormat("ar", { day: "numeric", month: "long", timeZone: "Asia/Gaza", numberingSystem: "latn" }).format(t);
  // الفرق بالأيام حسب تقويم غزة لا بالساعات، حتى يكون «أمس» أمساً فعلاً
  const key = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Gaza" }).format(t);
  const days = Math.round((Date.parse(key(now)) - Date.parse(key(createdAt))) / DAY);
  const ago =
    days <= 0 ? "اليوم" : days === 1 ? "أمس" : days === 2 ? "منذ يومين" : days <= 10 ? `منذ ${days} أيام` : `منذ ${days} يوماً`;
  return `أُضيف ${ago} · ${fmtDay(createdAt)}`;
}
