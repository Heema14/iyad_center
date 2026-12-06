import type { Metadata } from "next";
import Link from "next/link";
import { getData } from "@/lib/db";
import { hasRecent } from "@/lib/recent";
import { POLICY } from "@/lib/policy";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "سياسة التبديل",
  description:
    "سياسة التبديل في سنتر اياد ابو غالي: لا يوجد استرجاع، والتبديل متاح بشروط بسيطة.",
};

export default async function PolicyPage() {
  const { settings, offers, products } = await getData();
  return (
    <>
      <Header
        settings={settings}
        hasOffers={offers.length > 0}
        hasNew={hasRecent(products, Date.now())}
      />
      <main className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <Reveal>
          <h1 className="text-4xl font-bold text-forest">سياسة التبديل</h1>
          <p className="mt-3 text-muted">
            باختصار: ما في استرجاع، بس التبديل متاح.
          </p>
        </Reveal>
        <div className="mt-8 space-y-5">
          {POLICY.map((s) => (
            <section
              key={s.title}
              className="rounded-2xl border border-line bg-white p-5"
            >
              <h2 className="text-lg font-semibold text-forest">{s.title}</h2>
              <ul className="mt-3 list-disc space-y-2 ps-5 leading-relaxed text-ink/80">
                {s.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className="mt-8 text-sm text-muted">
          عندك سؤال؟ شوفي{" "}
          <Link
            href="/faq"
            className="text-forest underline underline-offset-4"
          >
            الأسئلة الشائعة
          </Link>{" "}
          أو{" "}
          <Link
            href="/contact"
            className="text-forest underline underline-offset-4"
          >
            تواصلي معنا
          </Link>
          .
        </p>
      </main>
      <Footer settings={settings} />
    </>
  );
}
