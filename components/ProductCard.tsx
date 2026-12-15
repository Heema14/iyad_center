"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { branchesWithStock, isSoldOut, isTracked, SEASONS } from "@/lib/types";
import type { Branch, Product } from "@/lib/types";
import Placeholder from "./Placeholder";
import { WhatsAppIcon } from "./Icons";
import FavoriteButton from "./FavoriteButton";
import FadeImg from "./FadeImg";
import QuickOrder from "./QuickOrder";

const fmt = (n: number) => `${n.toLocaleString("en-US")} ₪`;

// بطاقة موديل واحدة: تُستعمل في الكتالوج وفي صفحة العروض
export default function ProductCard({
  p,
  i,
  categoryName,
  branches,
  whatsapp,
  note,
}: {
  p: Product;
  i: number; // موضع البطاقة في القائمة، لتأخير ظهورها قليلاً
  categoryName: string;
  branches: Branch[];
  whatsapp: string;
  note?: string; // سطر صغير تحت السعر، مثل «أُضيف منذ 3 أيام»
}) {
  const reduce = useReducedMotion();
  // اللون المختار على البطاقة: يغيّر الصورة، ويفتح رابط الموديل بنفس اللون
  const [sel, setSel] = useState<number | null>(null);
  const color = sel === null ? null : p.colors[sel];
  const img = color?.image || p.image; // لون بلا صورة يبقي الصورة الحالية
  const href = `/product/${p.id}${sel !== null ? `/c/${sel}` : ""}`;
  const discount = p.oldPrice
    ? Math.round((1 - p.price / p.oldPrice) * 100)
    : 0;
  const available = p.sizes.filter((s) => !isSoldOut(p.stock, s));
  // الموديل المتتبَّع وليس في كل الفروع: نكتب أين لا يتوفر
  const where = isTracked(p) ? branchesWithStock(p, branches) : [];
  const missing =
    where.length > 0 ? branches.filter((b) => !where.includes(b)) : [];
  const branchNote =
    missing.length === 1
      ? `ليس في ${missing[0].name}`
      : missing.length > 1
        ? `في ${where.length} من ${branches.length} فروع`
        : "";
  const [ask, setAsk] = useState(false); // نافذة بيانات الزبون قبل واتساب
  const askText = `مرحباً، بدي أستفسر عن: ${p.name}${color ? ` - اللون: ${color.name}` : ""} (${fmt(p.price)})`;
  return (
    <motion.li
      key={p.id}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.35, delay: (i % 4) * 0.04, ease: "easeOut" }}
      className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white will-change-transform hover:scale-105 hover:shadow-md duration-200"
    >
      <Link
        href={href}
        aria-label={color ? `${p.name} - ${color.name}` : p.name}
        className="relative block aspect-4/5 overflow-hidden bg-forest-soft"
      >
        {img ? (
          <FadeImg
            key={img}
            src={img}
            alt={color ? `${p.name} - ${color.name}` : p.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <Placeholder seed={p.id} label={p.name} />
        )}
        {branchNote && (
          <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-xs text-ink">
            {branchNote}
          </span>
        )}
        <div className="absolute right-2 top-2 flex flex-col gap-1">
          {p.isNew && (
            <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs text-paper">
              جديد
            </span>
          )}
          {discount > 0 && (
            <span className="num rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-ink">
              خصم {discount}%
            </span>
          )}
        </div>
      </Link>
      {/* خارج الرابط: لا يجوز زر داخل رابط */}
      <div className="absolute left-2 top-2 z-10">
        <FavoriteButton id={p.id} name={p.name} onCard />
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3 md:p-4">
        <span className="text-xs text-muted">
          {categoryName}
          {p.season !== "all" &&
            ` · ${SEASONS.find((s) => s.id === p.season)?.label}`}
        </span>
        <h3 className="text-base font-semibold leading-snug">
          <Link href={href} className="hover:text-forest">
            {p.name}
          </Link>
        </h3>
        {p.colors.length > 0 && (
          <div className="-mx-0.5 flex flex-wrap items-center">
            <span className="sr-only">الألوان: اختاري لوناً لتغيير الصورة</span>
            {p.colors.map((c, j) => (
              <button
                key={`${c.name}-${j}`}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={sel === j}
                onClick={() => setSel(sel === j ? null : j)} // الضغط على اللون المختار يلغيه
                className="grid h-6 w-6 cursor-pointer place-items-center"
              >
                <span
                  style={{ backgroundColor: c.hex }}
                  className={`h-4 w-4 rounded-full border transition ${
                    sel === j
                      ? "border-white outline outline-2 outline-forest"
                      : "border-line"
                  }`}
                />
              </button>
            ))}
            {color && (
              <span className="ms-2 text-xs text-muted">{color.name}</span>
            )}
          </div>
        )}
        {p.sizes.length > 0 && (
          <p className="num truncate text-xs text-muted">
            {available.length > 0
              ? `المقاسات: ${available.join(" · ")}`
              : "نفدت كل المقاسات"}
          </p>
        )}
        <div className="num mt-1 flex items-baseline gap-2">
          <span className="text-lg font-bold text-forest">{fmt(p.price)}</span>
          {p.oldPrice && (
            <span className="text-sm text-muted line-through">
              {fmt(p.oldPrice)}
            </span>
          )}
        </div>
        {note && <p className="text-xs text-forest">{note}</p>}
        {whatsapp && (
          <>
            <button
              type="button"
              onClick={() => setAsk(true)}
              className="mt-auto inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest-soft px-3 py-2 text-sm font-medium text-forest transition hover:bg-forest hover:text-paper"
            >
              <WhatsAppIcon className="h-4 w-4" />
              اسأل عبر واتساب
            </button>
            <QuickOrder
              open={ask}
              onClose={() => setAsk(false)}
              productId={p.id}
              productName={p.name}
              text={askText}
              whatsapp={whatsapp}
            />
          </>
        )}
      </div>
    </motion.li>
  );
}
