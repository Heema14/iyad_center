"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { branchesWithStock, isSoldOut, isTracked, SEASONS } from "@/lib/types";
import type { Branch, Product } from "@/lib/types";
import Placeholder from "./Placeholder";
import { WhatsAppIcon } from "./Icons";
import FavoriteButton from "./FavoriteButton";

const fmt = (n: number) => `${n.toLocaleString("en-US")} ₪`;

// بطاقة موديل واحدة: تُستعمل في الكتالوج وفي صفحة العروض
export default function ProductCard({
  p,
  i,
  categoryName,
  branches,
  whatsapp,
}: {
  p: Product;
  i: number; // موضع البطاقة في القائمة، لتأخير ظهورها قليلاً
  categoryName: string;
  branches: Branch[];
  whatsapp: string;
}) {
  const reduce = useReducedMotion();
  const discount = p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const available = p.sizes.filter((s) => !isSoldOut(p.stock, s));
  // الموديل المتتبَّع وليس في كل الفروع: نكتب أين لا يتوفر
  const where = isTracked(p) ? branchesWithStock(p, branches) : [];
  const missing = where.length > 0 ? branches.filter((b) => !where.includes(b)) : [];
  const branchNote =
    missing.length === 1
      ? `ليس في ${missing[0].name}`
      : missing.length > 1
        ? `في ${where.length} من ${branches.length} فروع`
        : "";
  const msg = encodeURIComponent(
    `مرحباً، بدي أستفسر عن: ${p.name} (${fmt(p.price)})`
  );
  return (
  <motion.li
    key={p.id}
    initial={reduce ? false : { opacity: 0, y: 16 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: "some" }}
    transition={{ duration: 0.35, delay: (i % 4) * 0.04, ease: "easeOut" }}
    className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white will-change-transform"
  >
    <Link
      href={`/product/${p.id}`}
      aria-label={p.name}
      className="relative block aspect-[4/5] overflow-hidden bg-forest-soft"
    >
      {p.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={p.image}
          alt={p.name}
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
          <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs text-paper">جديد</span>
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
        {p.season !== "all" && ` · ${SEASONS.find((s) => s.id === p.season)?.label}`}
      </span>
      <h3 className="text-base font-semibold leading-snug">
        <Link href={`/product/${p.id}`} className="hover:text-forest">
          {p.name}
        </Link>
      </h3>
      {p.colors.length > 0 && (
        <div className="flex items-center gap-1" aria-label={`الألوان: ${p.colors.map((c) => c.name).join("، ")}`}>
          {p.colors.slice(0, 5).map((c, i) => (
            <span
              key={`${c.name}-${i}`}
              title={c.name}
              style={{ backgroundColor: c.hex }}
              className="h-3.5 w-3.5 rounded-full border border-line"
            />
          ))}
          {p.colors.length > 5 && <span className="num text-xs text-muted">+{p.colors.length - 5}</span>}
        </div>
      )}
      {p.sizes.length > 0 && (
        <p className="num truncate text-xs text-muted">
          {available.length > 0 ? `المقاسات: ${available.join(" · ")}` : "نفدت كل المقاسات"}
        </p>
      )}
      <div className="num mt-1 flex items-baseline gap-2">
        <span className="text-lg font-bold text-forest">{fmt(p.price)}</span>
        {p.oldPrice && (
          <span className="text-sm text-muted line-through">{fmt(p.oldPrice)}</span>
        )}
      </div>
      {whatsapp && (
        <a
          href={`https://wa.me/${whatsapp}?text=${msg}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-forest-soft px-3 py-2 text-sm font-medium text-forest transition hover:bg-forest hover:text-paper"
        >
          <WhatsAppIcon className="h-4 w-4" />
          اسأل عبر واتساب
        </a>
      )}
    </div>
  </motion.li>
  );
}
