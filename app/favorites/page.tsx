import type { Metadata } from "next";
import { getData } from "@/lib/db";
import { hasRecent } from "@/lib/recent";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import FavoritesList from "@/components/FavoritesList";

export const revalidate = 60;
// المفضلة خاصة بكل عميلة، لا داعي لفهرستها
export const metadata: Metadata = { title: "المفضلة", robots: { index: false } };

export default async function FavoritesPage() {
  const { settings, offers, products, categories, branches } = await getData();
  return (
    <>
      <Header settings={settings} hasOffers={offers.length > 0} hasNew={hasRecent(products)} />
      <main className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <Reveal>
          <h1 className="text-4xl font-bold text-forest">المفضلة</h1>
          <p className="mt-3 max-w-prose text-muted">الموديلات التي حفظتِها على هذا الجهاز.</p>
        </Reveal>
        <FavoritesList
          products={products}
          categories={Object.fromEntries(categories.map((c) => [c.id, c.name]))}
          branches={branches}
          whatsapp={settings.whatsapp}
        />
      </main>
      <Footer settings={settings} />
    </>
  );
}
