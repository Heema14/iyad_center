import { isSoldOut, type Product } from "./types";

// موديلات مشابهة: نفس التصنيف أولاً، ثم نفس الموسم (الموسم «كل المواسم» لا يُعدّ تشابهاً).
// نستبعد الموديل نفسه وما نفدت كل مقاساته، والتعادل يحسمه الأحدث. لا عشوائية: النتيجة ثابتة مع الكاش
export function relatedProducts(product: Product, all: Product[], limit = 4): Product[] {
  const score = (p: Product) =>
    (p.categoryId === product.categoryId ? 2 : 0) + (p.season !== "all" && p.season === product.season ? 1 : 0);
  const soldOut = (p: Product) => p.sizes.length > 0 && p.sizes.every((s) => isSoldOut(p.stock, s));

  return all
    .filter((p) => p.id !== product.id && score(p) > 0 && !soldOut(p))
    .sort((a, b) => score(b) - score(a) || b.createdAt - a.createdAt)
    .slice(0, limit);
}
