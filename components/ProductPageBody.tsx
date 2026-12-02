import Link from "next/link";
import { notFound } from "next/navigation";
import { load } from "@/lib/load";
import { SEASONS } from "@/lib/types";
import Header from "./Header";
import Footer from "./Footer";
import ProductView from "./ProductView";
import ProductCard from "./ProductCard";
import Reveal from "./Reveal";
import { relatedProducts } from "@/lib/related";
import { hasRecent } from "@/lib/recent";
import { ChevronIcon } from "./Icons";

// محتوى صفحة الموديل، تستعمله /product/ID و/product/ID/c/N (اللون محدّد مسبقاً)
export default async function ProductPageBody({
  id,
  color,
}: {
  id: string;
  color?: number;
}) {
  const db = await load();

  const product = db.products.find((p) => p.id === id);
  if (!product) notFound(); // يعرض صفحة 404

  const category = db.categories.find((c) => c.id === product.categoryId);
  const season = SEASONS.find((s) => s.id === product.season);
  const related = relatedProducts(product, db.products);
  const catName = Object.fromEntries(db.categories.map((c) => [c.id, c.name]));
  const initialColor =
    color !== undefined && color < product.colors.length ? color : undefined; // رقم غير موجود: نتجاهله

  return (
    <>
      <Header
        settings={db.settings}
        hasOffers={db.offers.length > 0}
        hasNew={hasRecent(db.products)}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">
        <nav
          aria-label="مسار التصفح"
          className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted"
        >
          <Link href="/" className="hover:text-ink">
            الرئيسية
          </Link>
          <ChevronIcon className="h-4 w-4 rotate-180" />
          <Link href="/#products" className="hover:text-ink">
            الموديلات
          </Link>
          <ChevronIcon className="h-4 w-4 rotate-180" />
          <span className="text-ink">{product.name}</span>
        </nav>

        <ProductView
          product={product}
          categoryName={category?.name ?? ""}
          seasonLabel={season?.label}
          whatsapp={db.settings.whatsapp}
          branches={db.branches}
          initialColor={initialColor}
        />

        {related.length > 0 && (
          <section
            className="mt-16 border-t border-line pt-10"
            aria-label="موديلات مشابهة"
          >
            <Reveal>
              <h2 className="text-2xl font-bold text-forest">موديلات مشابهة</h2>
              <p className="mt-1 text-sm text-muted">
                من نفس التصنيف أو الموسم.
              </p>
            </Reveal>
            <ul className="mt-6 grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
              {related.map((p, i) => (
                <ProductCard
                  key={p.id}
                  p={p}
                  i={i}
                  categoryName={catName[p.categoryId] ?? ""}
                  branches={db.branches}
                  whatsapp={db.settings.whatsapp}
                />
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer settings={db.settings} />
    </>
  );
}
