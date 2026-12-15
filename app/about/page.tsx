import type { Metadata } from "next";
import Link from "next/link";
import { getData } from "@/lib/db";
import { hasRecent } from "@/lib/recent";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";
import SuggestionForm from "@/components/SuggestionForm";
import { ClockIcon, PinIcon } from "@/components/Icons";

export const revalidate = 60;
export const metadata: Metadata = { title: "من نحن | سنتر اياد ابو غالي" };

// خطوات الطلب كعبارات اسمية حتى تناسب الجميع بدون تذكير أو تأنيث
const steps = [
  { title: "اختيار الموديل", text: "تصفّح التصنيفات أو استخدم البحث والفلاتر، وافتح صفحة الموديل لرؤية الصورة والمقاسات." },
  { title: "التواصل عبر واتساب", text: "زر واتساب في صفحة الموديل يفتح محادثة جاهزة باسم الموديل وسعره." },
  { title: "تأكيد التوفر", text: "بنرد عليك بالمقاسات والألوان المتوفرة، وبنتفق على الاستلام." },
];

export default async function AboutPage() {
  const { settings, categories, products, branches, offers } = await getData();

  const counts: Record<string, number> = {};
  for (const p of products) counts[p.categoryId] = (counts[p.categoryId] ?? 0) + 1;

  return (
    <>
      <Header settings={settings} hasOffers={offers.length > 0} hasNew={hasRecent(products)} />
      <main>
        <section className="bg-forest text-paper">
          <Reveal className="mx-auto max-w-6xl px-4 py-14 md:py-20">
            <h1 className="text-4xl font-bold md:text-5xl">من نحن</h1>
            {/* نص تعريفي مبني على بيانات المحل؛ يُستبدل بقصة المحل الحقيقية عند توفرها */}
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-paper/85">
              {settings.storeName} متخصص بالملابس النسائية والزي الشرعي: عبايات وجلابيات وأطقم واسواريهات
              وبلايز، بتشكيلات للصيف وللشتاء.
            </p>
          </Reveal>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14">
          <Reveal>
          <h2 className="text-3xl font-bold text-forest">ماذا نقدّم</h2>
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href="/#products"
                  className="block min-w-0 rounded-2xl border border-line bg-white px-4 py-5 transition hover:border-forest"
                >
                  <span className="block truncate font-display text-lg font-semibold">{c.name}</span>
                  <span className="num block text-xs text-muted">{counts[c.id] ?? 0} موديل</span>
                </Link>
              </li>
            ))}
          </ul>
          </Reveal>
        </section>

        <section className="border-y border-line bg-white">
          <Reveal className="mx-auto max-w-6xl px-4 py-14">
            <h2 className="text-3xl font-bold text-forest">كيف تطلب</h2>
            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="min-w-0 border-t border-gold/70 pt-4">
                  <span className="num text-sm text-gold">الخطوة {i + 1}</span>
                  <h3 className="mt-1 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14">
          <Reveal className="flex flex-wrap items-center justify-between gap-6 rounded-2xl border border-line bg-white p-6 md:p-8">
            <ul className="grid gap-3">
              {branches.map((b) => (
                <li key={b.id} className="flex items-start gap-3">
                  <PinIcon className="mt-0.5 shrink-0 text-gold" />
                  <span>
                    {b.name}
                    {b.details && ` — ${b.details}`}
                  </span>
                </li>
              ))}
              {settings.hours && (
                <li className="flex items-center gap-3">
                  <ClockIcon className="shrink-0 text-gold" />
                  <span>{settings.hours}</span>
                </li>
              )}
            </ul>
            <Link
              href="/contact"
              className="rounded-full bg-forest px-6 py-3 text-sm font-semibold text-paper transition hover:bg-ink"
            >
              تواصل معنا
            </Link>
          </Reveal>
        </section>

        <section className="border-t border-line bg-white">
          <Reveal className="mx-auto max-w-3xl px-4 py-14">
            <h2 className="text-3xl font-bold text-forest">اقتراحاتكم تهمّنا</h2>
            <p className="mt-3 mb-6 text-sm leading-relaxed text-muted">
              عندك اقتراح أو فكرة أو إضافة تتمنى تشوفها في الموقع؟ اكتبها لنا وبنقرأها.
            </p>
            <SuggestionForm />
          </Reveal>
        </section>
      </main>
      <Footer settings={settings} />
    </>
  );
}
