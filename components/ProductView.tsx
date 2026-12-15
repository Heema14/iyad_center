"use client";

import { useState, type MouseEvent } from "react";
import {
  branchesWithStock,
  isLow,
  isSoldOut,
  isTracked,
  type Branch,
  type Product,
} from "@/lib/types";
import ImageZoom from "./ImageZoom";
import Reveal from "./Reveal";
import { WhatsAppIcon } from "./Icons";
import Link from "next/link";
import FavoriteButton from "./FavoriteButton";
import ShareButton from "./ShareButton";
import SizeGuide from "./SizeGuide";
import CustomerFields, { useCustomer } from "./CustomerFields";
import { trackOrder } from "@/lib/trackOrder";
import { guideKind } from "@/lib/sizes";

const fmt = (n: number) => `${n.toLocaleString("en-US")} ₪`;

// الجزء التفاعلي من صفحة الموديل: الصورة والتفاصيل في مكوّن واحد
// لأن اختيار اللون (حالة في المتصفح) يغيّر الصورة ويدخل في رسالة واتساب.
export default function ProductView({
  product,
  categoryName,
  seasonLabel,
  whatsapp,
  branches,
  initialColor,
}: {
  product: Product;
  categoryName: string;
  seasonLabel?: string;
  whatsapp: string;
  branches: Branch[];
  initialColor?: number; // لون محدد مسبقاً (من رابط المشاركة)
}) {
  // رقم اللون المختار في قائمة الألوان، أو null = لم يُختر لون (الصورة الرئيسية)
  const [sel, setSel] = useState<number | null>(initialColor ?? null);
  const [size, setSize] = useState<string | null>(null); // المقاس المختار
  const [branchId, setBranchId] = useState<string | null>(null); // الفرع المختار للطلب
  const customer = useCustomer(); // الاسم والجوال إلزاميان، والتفاصيل اختيارية
  const color = sel === null ? null : product.colors[sel];
  const src = color?.image || product.image; // لون بدون صورة يبقي الصورة الحالية

  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  const hasSoldOut = product.sizes.some((s) => isSoldOut(product.stock, s));
  const hasLow = product.sizes.some((s) => isLow(product.stock, s));
  const allOut =
    product.sizes.length > 0 &&
    product.sizes.every((s) => isSoldOut(product.stock, s));
  // الفروع التي فيها قطع (من الموديل كله، أو من المقاس المختار). فقط للموديل المتتبَّع
  const tracked = isTracked(product) && branches.length > 0;
  const where = tracked
    ? branchesWithStock(product, branches, size ?? undefined)
    : [];
  // الموديل غير المتتبَّع: كل الفروع متاحة. المتتبَّع: فقط التي فيها قطع من المقاس المختار
  const available = (id: string) => !tracked || where.some((b) => b.id === id);
  const branch =
    branches.find((b) => b.id === branchId && available(b.id)) ?? null; // تغيير المقاس قد يُسقط الفرع المختار

  const guide = guideKind(product.sizes); // null = لا دليل لهذا الموديل (مقاسات غير معروفة)
  const lines = allOut
    ? [`مرحباً، بدي أسأل عن موعد توفر: ${product.name}${color ? ` - اللون: ${color.name}` : ""}`]
    : [
        `مرحباً، بدي أطلب: ${product.name}${color ? ` - اللون: ${color.name}` : ""}${size ? ` - المقاس: ${size}` : ""}${branch ? ` - الفرع: ${branch.name}` : ""} (${fmt(product.price)})`,
      ];
  const msg = encodeURIComponent([...lines, ...customer.lines].join("\n"));

  // قبل فتح واتساب: نتأكد من الاسم والجوال، ثم نسجّل الطلب للعدّ
  const onWhatsApp = (e: MouseEvent) => {
    if (customer.check(e)) trackOrder(product.id, allOut ? "inquiry" : "order", "page");
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
      <Reveal>
        <ImageZoom
          src={src}
          alt={color ? `${product.name} - ${color.name}` : product.name}
          seed={product.id}
        />
      </Reveal>

      <Reveal delay={0.15} className="min-w-0">
        <p className="text-sm text-muted">{categoryName}</p>
        <div className="mt-1 flex items-start justify-between gap-3">
          <h1 className="text-3xl font-bold leading-snug md:text-4xl">
            {product.name}
          </h1>
          <FavoriteButton id={product.id} name={product.name} />
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {seasonLabel && (
            <span className="rounded-full bg-forest-soft px-3 py-1 text-xs font-medium text-forest">
              {seasonLabel}
            </span>
          )}
          {product.isNew && (
            <span className="rounded-full bg-ink px-3 py-1 text-xs text-paper">
              جديد
            </span>
          )}
        </div>

        <div className="num mt-6 flex flex-wrap items-baseline gap-3">
          <span className="text-3xl font-bold text-forest">
            {fmt(product.price)}
          </span>
          {product.oldPrice && (
            <span className="text-lg text-muted line-through">
              {fmt(product.oldPrice)}
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink">
              خصم {discount}%
            </span>
          )}
        </div>

        {product.description && (
          <p className="mt-6 max-w-prose leading-relaxed text-ink/80">
            {product.description}
          </p>
        )}

        {product.colors.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold">
              الألوان المتوفرة
              {color && (
                <span className="font-normal text-muted"> · {color.name}</span>
              )}
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2.5">
              {product.colors.map((c, i) => (
                <li key={`${c.name}-${i}`}>
                  <button
                    type="button"
                    title={c.name}
                    aria-label={c.name}
                    aria-pressed={sel === i}
                    onClick={() => setSel(sel === i ? null : i)} // الضغط على اللون المختار يلغيه
                    style={{ backgroundColor: c.hex }}
                    className={`h-9 w-9 rounded-full border-2 border-white outline-1 transition ${
                      sel === i
                        ? "outline-2 outline-forest ring-2 ring-forest/30"
                        : "outline-line hover:outline-forest"
                    }`}
                  />
                </li>
              ))}
            </ul>
            {color && !color.image && (
              <p className="mt-2 text-xs text-muted">
                صورة هذا اللون غير متوفرة بعد، والصورة المعروضة للون آخر.
              </p>
            )}
          </div>
        )}

        {allOut && (
          <div
            role="status"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <b>هذا الموديل نفد حالياً.</b> اضغطي على الزر بالأسفل لنخبرك متى
            يتوفر من جديد.
          </div>
        )}

        {product.sizes.length > 0 && (
          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">المقاسات المتوفرة</h2>
              {guide && (
                <SizeGuide
                  kind={guide}
                  sizes={product.sizes}
                  soldOut={product.sizes.filter((s) => isSoldOut(product.stock, s))}
                  onPick={setSize}
                />
              )}
            </div>
            <ul className="mt-2 flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const out = isSoldOut(product.stock, s);
                const low = isLow(product.stock, s);
                return (
                  <li key={s}>
                    <button
                      type="button"
                      disabled={out}
                      aria-pressed={size === s}
                      title={out ? "نفد" : low ? "آخر قطع" : undefined}
                      onClick={() => setSize(size === s ? null : s)} // الضغط على المقاس المختار يلغيه
                      className={`num min-w-11 rounded-xl border px-3 py-2 text-center text-sm transition cursor-pointer ${
                        out
                          ? "border-line bg-paper text-muted line-through"
                          : size === s
                            ? "border-forest bg-forest text-paper"
                            : "border-line bg-white hover:border-forest"
                      }`}
                    >
                      {s}
                      {low && (
                        <span className="block text-[10px] leading-tight text-red-700">
                          آخر قطع
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {size === null && !allOut && (
              <p className="mt-2 text-xs text-muted">
                اختاري المقاس لنعرض لك الفروع المتوفر فيها.
              </p>
            )}
            {(hasSoldOut || hasLow) && (
              <p className="mt-2 text-xs text-muted">
                {allOut
                  ? "نفدت كل المقاسات حالياً."
                  : hasSoldOut
                    ? "المقاسات المشطوبة نفدت حالياً."
                    : "بعض المقاسات بقي منها آخر قطع."}
              </p>
            )}
          </div>
        )}

        {branches.length > 0 && !allOut && (
          <fieldset className="mt-6">
            <legend className="text-sm font-semibold">الفرع</legend>
            <div className="mt-2 grid gap-2">
              {branches.map((b) => {
                const ok = available(b.id);
                const on = branch?.id === b.id;
                return (
                  <label
                    key={b.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm transition ${
                      !ok
                        ? "cursor-not-allowed border-line bg-paper text-muted"
                        : on
                          ? "cursor-pointer border-forest bg-forest-soft"
                          : "cursor-pointer border-line bg-white hover:border-forest"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="branch"
                        value={b.id}
                        disabled={!ok}
                        checked={on}
                        onChange={() => setBranchId(b.id)}
                        className="h-4 w-4 accent-forest"
                      />
                      {b.name}
                    </span>
                    {!ok && (
                      <span className="text-xs">
                        {size ? `المقاس ${size} غير متوفر` : "غير متوفر"}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
            {tracked && where.length === 0 && (
              <p className="mt-2 text-xs text-muted" aria-live="polite">
                لا يتوفر حالياً في أي فرع.
              </p>
            )}
            {!branch && where.length > 0 && (
              <p className="mt-2 text-xs text-muted">
                اختيار الفرع اختياري، ويُضاف لرسالة الطلب.
              </p>
            )}
          </fieldset>
        )}

        {whatsapp && <CustomerFields c={customer} className="mt-8" />}

        <div className="mt-4 flex flex-wrap gap-3">
          {whatsapp && (
            <a
              onClick={onWhatsApp}
              href={`https://wa.me/${whatsapp}?text=${msg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-paper transition hover:bg-ink"
            >
              <WhatsAppIcon className="h-5 w-5" />
              {allOut
                ? "اسأل عن موعد توفره"
                : size
                  ? "اطلب هذا المقاس عبر واتساب"
                  : "اطلب أو اسأل عبر واتساب"}
            </a>
          )}
          <ShareButton
            product={product}
            src={src}
            colorIndex={sel}
            colorName={color?.name ?? null}
            size={size}
            branchName={branch?.name ?? null}
          />
          <Link
            href="/#products"
            className="inline-flex items-center rounded-full border border-line bg-white px-6 py-3 text-sm transition hover:border-forest"
          >
            العودة للموديلات
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
