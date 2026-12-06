"use client";

import Link from "next/link";
import { useFavorites } from "@/lib/favorites";
import type { Branch, Product } from "@/lib/types";
import ProductCard from "./ProductCard";

export default function FavoritesList({
  products,
  categories,
  branches,
  whatsapp,
}: {
  products: Product[];
  categories: Record<string, string>;
  branches: Branch[];
  whatsapp: string;
}) {
  const { ids, ready } = useFavorites();
  const byId = new Map(products.map((p) => [p.id, p]));
  const items = ids.map((id) => byId.get(id)).filter((p): p is Product => !!p); // المحذوف من الأدمن يختفي

  if (!ready) return <div className="mt-10 h-40" aria-hidden />;

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
        <p className="font-display text-xl">ما عندك موديلات محفوظة بعد</p>
        <p className="mt-2 text-sm text-muted">
          اضغطي على القلب في أي موديل يعجبك لتجديه هنا لاحقاً.
        </p>
        <Link
          href="/#products"
          className="mt-5 inline-flex rounded-full bg-forest px-5 py-2 text-sm text-paper duration-100 hover:scale-105"
        >
          تصفّحي الموديلات
        </Link>
      </div>
    );
  }

  return (
    <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
      {items.map((p, i) => (
        <ProductCard
          key={p.id}
          p={p}
          i={i}
          categoryName={categories[p.categoryId] ?? ""}
          branches={branches}
          whatsapp={whatsapp}
        />
      ))}
    </ul>
  );
}
