import type { Metadata } from "next";
import Link from "next/link";
import { getData } from "@/lib/db";
import { addedNote, hasRecent, RECENT_DAYS, recentProducts } from "@/lib/recent";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import ProductCard from "@/components/ProductCard";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "وصل حديثاً",
  description: "أحدث الموديلات التي وصلت إلى سنتر اياد ابو غالي.",
};

export default async function NewArrivalsPage() {
  const { settings, offers, products, categories, branches } = await getData();
  const now = Date.now();
  const recent = recentProducts(products, now);
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  return (
    <>
      <Header settings={settings} hasOffers={offers.length > 0} hasNew={hasRecent(products, now)} />
      <main className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <Reveal>
          <h1 className="text-4xl font-bold text-forest">وصل حديثاً</h1>
          <p className="mt-3 max-w-prose text-muted">الموديلات التي أُضيفت خلال آخر {RECENT_DAYS} يوماً، الأحدث أولاً.</p>
        </Reveal>

        {recent.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
            <p className="font-display text-xl">ما في موديلات جديدة حالياً</p>
            <p className="mt-2 text-sm text-muted">تابعينا، بنضيف القطع الجديدة أول بأول.</p>
            <Link href="/#products" className="mt-5 inline-flex rounded-full bg-forest px-5 py-2 text-sm text-paper">
              تصفّحي كل الموديلات
            </Link>
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {recent.map((p, i) => (
              <ProductCard
                key={p.id}
                p={p}
                i={i}
                categoryName={catName[p.categoryId] ?? ""}
                branches={branches}
                whatsapp={settings.whatsapp}
                note={addedNote(p.createdAt, now)}
              />
            ))}
          </ul>
        )}
      </main>
      <Footer settings={settings} />
    </>
  );
}
