import type { Metadata } from "next";
import Link from "next/link";
import { getData } from "@/lib/db";
import { hasRecent } from "@/lib/recent";
import { FAQ } from "@/lib/policy";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "الأسئلة الشائعة",
  description: "إجابات على أكثر الأسئلة شيوعاً: الطلب، التوصيل، المقاسات والتبديل.",
};

export default async function FaqPage() {
  const { settings, offers, products } = await getData();
  return (
    <>
      <Header settings={settings} hasOffers={offers.length > 0} hasNew={hasRecent(products, Date.now())} />
      <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <Reveal>
          <h1 className="text-4xl font-bold text-forest">الأسئلة الشائعة</h1>
        </Reveal>
        <div className="mt-8 divide-y divide-line rounded-2xl border border-line bg-white">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
                {f.q}
                <span aria-hidden className="text-forest transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 leading-relaxed text-ink/80">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-sm text-muted">
          ما لقيتي جوابك؟ <Link href="/contact" className="text-forest underline underline-offset-4">تواصلي معنا</Link>.
        </p>
      </main>
      <Footer settings={settings} />
    </>
  );
}
