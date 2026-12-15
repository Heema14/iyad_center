import type { Metadata } from "next";
import Link from "next/link";
import { getData } from "@/lib/db";
import { hasRecent } from "@/lib/recent";
import { endsIn, gazaDate } from "@/lib/offers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import ProductCard from "@/components/ProductCard";

export const revalidate = 60;
export const metadata: Metadata = { title: "العروض والخصومات" };

export default async function OffersPage() {
  const { settings, offers, products, categories, branches } = await getData();
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  return (
    <>
      <Header
        settings={settings}
        hasOffers={offers.length > 0}
        hasNew={hasRecent(products)}
      />
      <main className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <Reveal>
          <h1 className="text-3xl sm:text-4xl font-bold text-forest">العروض والخصومات</h1>
          <p className="mt-3 max-w-prose text-muted">
            الأسعار المعروضة هنا بعد الخصم، وتنتهي العروض في تاريخها المحدد.
          </p>
        </Reveal>

        {offers.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
            <p className="font-display text-xl">ما في عروض حالياً</p>
            <p className="mt-2 text-sm text-muted">
              تابعنا على فيسبوك وإنستغرام لتصلك العروض الجديدة أول بأول.
            </p>
            <Link
              href="/#products"
              className="mt-5 inline-flex rounded-full bg-forest px-5 py-2 text-sm text-paper"
            >
              تصفّح الموديلات
            </Link>
          </div>
        ) : (
          offers.map((o) => {
            const items = products.filter((p) => o.productIds.includes(p.id));
            return (
              <section key={o.id} className="mt-12" aria-label={o.title}>
                <Reveal className="mb-5 rounded-2xl bg-forest px-5 py-5 text-paper md:px-7">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="num rounded-full bg-gold px-3 py-1 text-sm font-bold text-ink">
                      خصم {o.discount}%
                    </span>
                    <h2 className="text-2xl font-bold">{o.title}</h2>
                  </div>
                  {o.description && (
                    <p className="mt-2 max-w-prose text-paper/80">
                      {o.description}
                    </p>
                  )}
                  <p className="num mt-2 text-sm text-gold">
                    {endsIn(o.endsAt)} · حتى {gazaDate(o.endsAt)}
                  </p>
                </Reveal>
                <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
                  {items.map((p, i) => (
                    <ProductCard
                      key={p.id}
                      p={p}
                      i={i}
                      categoryName={catName[p.categoryId] ?? ""}
                      branches={branches}
                      whatsapp={settings.whatsapp}
                    />
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </main>
      <Footer settings={settings} />
    </>
  );
}
