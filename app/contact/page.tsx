import type { Metadata } from "next";
import { getData } from "@/lib/db";
import { hasRecent } from "@/lib/recent";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Branches from "@/components/Branches";
import Reveal from "@/components/Reveal";
import CopyButton from "@/components/CopyButton";
import {
  ClockIcon,
  FacebookIcon,
  InstagramIcon,
  PhoneIcon,
  WhatsAppIcon,
} from "@/components/Icons";

export const revalidate = 60;
export const metadata: Metadata = { title: "تواصل معنا | سنتر اياد ابو غالي" };

export default async function ContactPage() {
  const { settings, branches, offers, products } = await getData();
  // أرقام الهاتف الثلاثة: يتصل الزائر بأي رقم إذا كان غيره مشغولاً
  const phones = [settings.phone, settings.phone2, settings.phone3].filter(
    Boolean,
  );

  // نفس مصفوفة الروابط التي كانت في الصفحة الرئيسية، انتقلت هنا
  const contacts = [
    {
      show: !!settings.whatsapp,
      href: `https://wa.me/${settings.whatsapp}`,
      label: "واتساب",
      value: settings.phone || "راسلنا الآن",
      Icon: WhatsAppIcon,
    },
    {
      show: !!settings.facebook,
      href: settings.facebook,
      label: "فيسبوك",
      value: "صفحة المحل",
      Icon: FacebookIcon,
    },
    {
      show: !!settings.instagram,
      href: settings.instagram,
      label: "إنستغرام",
      value: "حساب المحل",
      Icon: InstagramIcon,
    },
  ].filter((c) => c.show);

  return (
    <>
      <Header
        settings={settings}
        hasOffers={offers.length > 0}
        hasNew={hasRecent(products)}
      />
      <main className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <Reveal>
          <h1 className="text-4xl font-bold text-forest">تواصل معنا</h1>
          <p className="mt-3 max-w-xl text-muted">
            أسرع طريقة للسؤال عن مقاس أو موديل هي واتساب. وتقدر تتابع جديدنا على
            فيسبوك وإنستغرام.
          </p>
        </Reveal>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Reveal delay={0.1} className="grid content-start gap-3">
            {contacts.map(({ href, label, value, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-forest hover:bg-forest hover:text-paper"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest-soft text-forest transition group-hover:bg-gold group-hover:text-ink">
                  <Icon />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{label}</span>
                  <span className="num block truncate text-sm text-muted transition group-hover:text-paper/75">
                    {value}
                  </span>
                </span>
              </a>
            ))}
          </Reveal>

          <Reveal delay={0.2} className="flex">
            <ul className="flex flex-1 flex-col justify-center gap-4 rounded-2xl border border-line bg-white p-6">
              {settings.hours && (
                <li className="flex items-start gap-3">
                  <ClockIcon className="mt-0.5 shrink-0 text-gold" />
                  <span>{settings.hours}</span>
                </li>
              )}
              {phones.length > 0 && (
                <li className="flex items-start gap-3">
                  <PhoneIcon className="mt-0.5 shrink-0 text-gold" />
                  <ul className="grid gap-1">
                    {phones.map((p) => (
                      <li key={p} className="flex items-center gap-3">
                        <a
                          href={`tel:${p.replace(/[^\d+]/g, "")}`}
                          dir="ltr"
                          className="num hover:text-forest"
                        >
                          {p}
                        </a>
                        <CopyButton
                          text={p.replace(/[^\d+]/g, "")}
                          label={`نسخ الرقم ${p}`}
                        />{" "}
                        {/* أرقام فقط: الشرطة الظاهرة حرف خاص يفسد الاتصال */}
                      </li>
                    ))}
                  </ul>
                </li>
              )}
              <li>
                <span className="inline-flex rounded-full bg-forest-soft px-4 py-1.5 text-sm font-medium text-forest">
                  متوفر أيضاً توصيل أونلاين
                </span>
              </li>
            </ul>
          </Reveal>
        </div>

        {branches.length > 0 && (
          <Reveal className="mt-12">
            <h2 className="mb-5 text-2xl font-bold text-forest">فروعنا</h2>
            <Branches branches={branches} />
          </Reveal>
        )}
      </main>
      <Footer settings={settings} />
    </>
  );
}
