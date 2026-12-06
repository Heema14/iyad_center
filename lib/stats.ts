import { isLive } from "./offers";
import { isLow, isSoldOut, isTracked, LOW_STOCK, sumStock } from "./types";
import type { DB, Product } from "./types";

// إحصائيات لوحة التحكم. دوال نقية تحسب من بيانات DB فقط، بلا أي طلب شبكة.

export type OfferStatus = "live" | "upcoming" | "ended" | "off";

export type Stats = {
  totals: { products: number; categories: number; branches: number; slides: number; offers: number; newProducts: number };
  prices: { avg: number; min: number; max: number };
  offers: { live: number; upcoming: number; ended: number; off: number };
  inventory: {
    tracked: number;
    untracked: number;
    units: number; // مجموع القطع في كل الفروع (للموديلات المتتبَّعة)
    soldOutProducts: Product[]; // كل مقاساتها نفدت
    soldOutSizes: number; // عدد (موديل، مقاس) النافد
    lowSizes: number; // عدد (موديل، مقاس) المتبقي منه قليل
  };
  byCategory: { id: string; name: string; count: number; avgPrice: number; units: number; newCount: number }[];
  byBranch: { id: string; name: string; models: number; units: number; soldOut: number; low: number; hasMap: boolean }[];
  lowStock: { id: string; name: string; size: string; quantity: number }[];
  offerRows: { id: string; title: string; discount: number; status: OfferStatus; startsAt: number; endsAt: number; products: number }[];
  attention: { id: string; name: string; issues: string[] }[]; // موديلات ينقصها شيء
};

export const OFFER_STATUS_LABEL: Record<OfferStatus, string> = {
  live: "فعّال الآن",
  upcoming: "قادم",
  ended: "منتهٍ",
  off: "متوقف",
};

export function offerStatus(o: DB["offers"][number], now: number): OfferStatus {
  if (!o.active) return "off";
  if (isLive(o, now)) return "live";
  return o.startsAt > now ? "upcoming" : "ended";
}

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);

export function computeStats(db: DB, now = Date.now()): Stats {
  const { products, categories, branches, slides, offers } = db;
  const prices = products.map((p) => p.price);
  const unitsOf = (p: Product) => p.inventory.reduce((n, r) => n + r.quantity, 0);

  const soldOutProducts: Product[] = [];
  const lowStock: Stats["lowStock"] = [];
  let soldOutSizes = 0;
  for (const p of products) {
    if (!isTracked(p) || p.sizes.length === 0) continue;
    const stock = sumStock(p.sizes, p.inventory);
    if (p.sizes.every((s) => isSoldOut(stock, s))) soldOutProducts.push(p);
    for (const s of p.sizes) {
      if (isSoldOut(stock, s)) soldOutSizes++;
      else if (isLow(stock, s)) lowStock.push({ id: p.id, name: p.name, size: s, quantity: stock[s] });
    }
  }
  lowStock.sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name, "ar"));

  const byBranch = branches.map((b) => {
    const rows = products.flatMap((p) => p.inventory.filter((r) => r.branchId === b.id));
    return {
      id: b.id,
      name: b.name,
      models: new Set(products.filter((p) => p.inventory.some((r) => r.branchId === b.id && r.quantity > 0)).map((p) => p.id)).size,
      units: rows.reduce((n, r) => n + r.quantity, 0),
      soldOut: rows.filter((r) => r.quantity === 0).length,
      low: rows.filter((r) => r.quantity > 0 && r.quantity <= LOW_STOCK).length,
      hasMap: b.lat !== null && b.lng !== null,
    };
  });

  const byCategory = categories.map((c) => {
    const ps = products.filter((p) => p.categoryId === c.id);
    return {
      id: c.id,
      name: c.name,
      count: ps.length,
      avgPrice: avg(ps.map((p) => p.price)),
      units: ps.reduce((n, p) => n + unitsOf(p), 0),
      newCount: ps.filter((p) => p.isNew).length,
    };
  });
  const orphan = products.filter((p) => !categories.some((c) => c.id === p.categoryId));
  if (orphan.length) byCategory.push({ id: "_none", name: "بدون تصنيف", count: orphan.length, avgPrice: avg(orphan.map((p) => p.price)), units: orphan.reduce((n, p) => n + unitsOf(p), 0), newCount: orphan.filter((p) => p.isNew).length });

  const status = offers.map((o) => offerStatus(o, now));
  const offerRows = offers
    .map((o, i) => ({ id: o.id, title: o.title, discount: o.discount, status: status[i], startsAt: o.startsAt, endsAt: o.endsAt, products: o.productIds.length }))
    .sort((a, b) => ["live", "upcoming", "off", "ended"].indexOf(a.status) - ["live", "upcoming", "off", "ended"].indexOf(b.status));

  const attention = products
    .map((p) => {
      const issues: string[] = [];
      if (!p.image) issues.push("بلا صورة");
      if (p.sizes.length === 0) issues.push("بلا مقاسات");
      if (!p.description.trim()) issues.push("بلا وصف");
      if (p.colors.some((c) => !c.image)) issues.push("لون بلا صورة");
      if (p.sizes.length > 0 && !isTracked(p)) issues.push("مخزون غير مسجّل");
      return { id: p.id, name: p.name, issues };
    })
    .filter((x) => x.issues.length > 0);

  return {
    totals: { products: products.length, categories: categories.length, branches: branches.length, slides: slides.length, offers: offers.length, newProducts: products.filter((p) => p.isNew).length },
    prices: { avg: avg(prices), min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 },
    offers: { live: status.filter((s) => s === "live").length, upcoming: status.filter((s) => s === "upcoming").length, ended: status.filter((s) => s === "ended").length, off: status.filter((s) => s === "off").length },
    inventory: {
      tracked: products.filter(isTracked).length,
      untracked: products.filter((p) => !isTracked(p)).length,
      units: products.reduce((n, p) => n + unitsOf(p), 0),
      soldOutProducts,
      soldOutSizes,
      lowSizes: lowStock.length,
    },
    byCategory,
    byBranch,
    lowStock,
    offerRows,
    attention,
  };
}
