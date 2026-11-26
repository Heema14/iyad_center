import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getData } from "@/lib/db";
import { SEASONS } from "@/lib/types";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductView from "@/components/ProductView";
import { ChevronIcon } from "@/components/Icons";

export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

// generateMetadata والصفحة كلاهما يحتاج البيانات: cache تخلّي الطلب يتنفذ مرة واحدة فقط
const load = cache(() => getData());

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const { products, settings } = await load();
  const p = products.find((x) => x.id === id);
  return { title: p ? `${p.name} | ${settings.storeName}` : settings.storeName };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const db = await load();

  const product = db.products.find((p) => p.id === id);
  if (!product) notFound(); // يعرض صفحة 404

  const category = db.categories.find((c) => c.id === product.categoryId);
  const season = SEASONS.find((s) => s.id === product.season);

  return (
    <>
      <Header settings={db.settings} hasOffers={db.offers.length > 0} />
      <main className="mx-auto max-w-6xl px-4 py-8 md:py-12">
        <nav aria-label="مسار التصفح" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted">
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
        />
      </main>
      <Footer settings={db.settings} />
    </>
  );
}
