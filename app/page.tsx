import { getData } from "@/lib/db";
import Header from "@/components/Header";
import HeroSlider from "@/components/HeroSlider";
import CategoryTiles from "@/components/CategoryTiles";
import Catalog from "@/components/Catalog";
import Footer from "@/components/Footer";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import OffersBanner from "@/components/OffersBanner";
import ProductCard from "@/components/ProductCard";
import { addedNote, recentProducts } from "@/lib/recent";

export const revalidate = 60;

const features = [
  {
    title: "موديلات محدّثة كل أسبوع",
    text: "بنجيب القطع الجديدة أول بأول، وبنعرضها هون قبل ما توصل الرفوف.",
  },
  {
    title: "أسعار واضحة",
    text: "السعر مكتوب بالشيكل على كل قطعة، والتنزيلات بتظهر مع السعر القديم.",
  },
  {
    title: "اسأل واطلب من البيت",
    text: "اضغط على واتساب بجانب أي موديل وبنرد عليك بالمقاسات والألوان المتوفرة.",
  },
];

export default async function Home() {
  const db = await getData();
  const { settings, categories, products, slides } = db;

  const now = Date.now();
  const recent = recentProducts(products, now);
  const catName = Object.fromEntries(categories.map((c) => [c.id, c.name]));

  const counts: Record<string, number> = {};
  for (const p of products)
    counts[p.categoryId] = (counts[p.categoryId] ?? 0) + 1;

  return (
    <>
      <Header
        settings={settings}
        hasOffers={db.offers.length > 0}
        hasNew={recent.length > 0}
      />
      <main>
        <HeroSlider slides={slides} />
        <OffersBanner offers={db.offers} />

        {recent.length > 0 && (
          <section id="new" className="mx-auto max-w-6xl px-4 pt-14">
            <Reveal>
              <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
                <h2 className="text-3xl font-bold text-forest">وصل حديثاً</h2>
                <Link
                  href="/new"
                  className="text-sm text-forest underline underline-offset-4"
                >
                  {recent.length > 4
                    ? `عرض كل الجديد (${recent.length})`
                    : "صفحة الجديد"}
                </Link>
              </div>
            </Reveal>
            <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
              {recent.slice(0, 4).map((p, i) => (
                <ProductCard
                  key={p.id}
                  p={p}
                  i={i}
                  categoryName={catName[p.categoryId] ?? ""}
                  branches={db.branches}
                  whatsapp={settings.whatsapp}
                  note={addedNote(p.createdAt, now)}
                />
              ))}
            </ul>
          </section>
        )}

        <section id="categories" className="mx-auto max-w-6xl px-4 py-14">
          <Reveal>
            <h2 className="mb-6 text-3xl font-bold text-forest">
              تسوّق حسب التصنيف
            </h2>
            <CategoryTiles categories={categories} counts={counts} />
          </Reveal>
        </section>

        <section id="products" className="mx-auto max-w-6xl px-4 pb-16">
          <Reveal>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-3xl font-bold text-forest">الموديلات</h2>
              <p className="text-sm text-muted">
                ابحث بالاسم أو رتّب حسب السعر
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <Catalog
              products={products}
              categories={categories}
              branches={db.branches}
              whatsapp={settings.whatsapp}
            />
          </Reveal>
        </section>

        <section id="about" className="bg-forest text-paper">
          <Reveal className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1fr_1.4fr]">
            <div>
              <h2 className="text-3xl font-bold md:text-4xl">
                {settings.storeName}
              </h2>
              <p className="mt-4 max-w-sm text-paper/80">{settings.tagline}</p>
              <Link
                href="/about"
                className="mt-6 inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-paper duration-100 hover:scale-105"
              >
                تعرّف علينا
              </Link>
            </div>
            <ul className="grid gap-6 sm:grid-cols-3">
              {features.map((f) => (
                <li
                  key={f.title}
                  className="min-w-0 border-t border-gold/60 pt-4"
                >
                  <h3 className="text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-paper/75">
                    {f.text}
                  </p>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section id="contact" className="mx-auto max-w-6xl px-4 py-16">
          <Reveal className="flex flex-wrap flex-col sm:flex-row text-center sm:text-start items-center justify-between gap-4 rounded-2xl border border-line bg-white p-6 md:p-8">
            <div>
              <h2 className="text-2xl font-bold text-forest">
                عندك سؤال عن مقاس أو موديل؟
              </h2>
              <p className="mt-1 text-sm text-muted">
                راسلنا على واتساب وبنرد عليك بالتوفر والتفاصيل.
              </p>
            </div>
            <Link
              href="/contact"
              className="rounded-full bg-forest px-6 py-3 text-sm font-semibold text-paper transition hover:scale-105 hover:bg-ink"
            >
              تواصل معنا
            </Link>
          </Reveal>
        </section>
      </main>

      <Footer settings={settings} />
    </>
  );
}
