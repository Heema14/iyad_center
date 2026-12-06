"use client";

import { useEffect, useRef, useState } from "react";
import { useScrollLock } from "@/lib/useScrollLock";
import type { Product } from "@/lib/types";
import Placeholder from "./Placeholder";
import { ShareIcon, WhatsAppIcon } from "./Icons";

const fmt = (n: number) => `${n.toLocaleString("en-US")} ₪`;

// زر «مشاركة» يفتح نافذة فيها بطاقة الموديل (باللون والمقاس والفرع المختارة)، ثم أزرار الإرسال
export default function ShareButton({
  product,
  src,
  colorIndex,
  colorName,
  size,
  branchName,
}: {
  product: Product;
  src: string; // صورة اللون المختار (أو الرئيسية)
  colorIndex: number | null;
  colorName: string | null;
  size: string | null;
  branchName: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [msg, setMsg] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useScrollLock(open);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  function show() {
    setOrigin(window.location.origin); // نقرأه عند الضغط فقط (لا نلمس window أثناء العرض على الخادم)
    setCanShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function",
    );
    setMsg("");
    setOpen(true);
  }

  // الرابط يحمل رقم اللون ليظهر في المعاينة صورة اللون المختار
  const url = `${origin}/product/${product.id}${colorIndex !== null ? `/c/${colorIndex}` : ""}`;
  const lines = [
    product.name,
    colorName && `اللون: ${colorName}`,
    size && `المقاس: ${size}`,
    branchName && `الفرع: ${branchName}`,
    `السعر: ${fmt(product.price)}`,
  ].filter(Boolean) as string[];
  const text = lines.join("\n");

  async function nativeShare() {
    try {
      await navigator.share({ title: product.name, text, url });
    } catch {
      /* العميلة أغلقت القائمة */
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setMsg("تم نسخ الرابط");
    } catch {
      setMsg("تعذّر النسخ، انسخي الرابط من الحقل");
    }
  }

  const discount = product.oldPrice
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  const chip =
    "rounded-full bg-forest-soft px-3 py-1 text-xs font-medium text-forest";

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-5 py-3 text-sm transition hover:border-forest cursor-pointer"
      >
        <ShareIcon className="h-5 w-5" />
        مشاركة
      </button>

      <dialog
        ref={dialog}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialog.current && setOpen(false)}
        aria-label="مشاركة الموديل"
        data-lenis-prevent
        className="modal-scroll m-auto max-h-[92vh] w-[min(92vw,26rem)] overflow-y-auto rounded-2xl p-0 backdrop:bg-ink/60"
      >
        {open && (
          <div className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-forest">مشاركة الموديل</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="إغلاق"
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-lg leading-none hover:border-forest cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-line">
              <div className="aspect-4/5 max-h-72 w-full bg-forest-soft">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={src}
                    alt={
                      colorName
                        ? `${product.name} - ${colorName}`
                        : product.name
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Placeholder seed={product.id} label={product.name} />
                )}
              </div>
              <div className="space-y-2 p-3">
                <h3 className="font-semibold leading-snug">{product.name}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {colorName && (
                    <span className={chip}>اللون: {colorName}</span>
                  )}
                  {size && <span className={chip}>المقاس: {size}</span>}
                  {branchName && (
                    <span className={chip}>الفرع: {branchName}</span>
                  )}
                </div>
                <div className="num flex flex-wrap items-baseline gap-2">
                  <span className="text-xl font-bold text-forest">
                    {fmt(product.price)}
                  </span>
                  {product.oldPrice && (
                    <span className="text-sm text-muted line-through">
                      {fmt(product.oldPrice)}
                    </span>
                  )}
                  {discount > 0 && (
                    <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-ink">
                      خصم {discount}%
                    </span>
                  )}
                </div>
                {product.description && (
                  <p className="line-clamp-2 text-sm text-ink/70">
                    {product.description}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 grid gap-2">
              {canShare && (
                <button
                  type="button"
                  onClick={nativeShare}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-paper transition hover:bg-ink cursor-pointer"
                >
                  <ShareIcon className="h-5 w-5" />
                  مشاركة عبر…
                </button>
              )}
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-soft px-4 py-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-paper"
              >
                <WhatsAppIcon className="h-5 w-5" />
                إرسال عبر واتساب
              </a>
              <div className="flex gap-2">
                <input
                  readOnly
                  dir="ltr"
                  value={url}
                  onFocus={(e) => e.currentTarget.select()}
                  aria-label="رابط الموديل"
                  className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={copy}
                  className="shrink-0 rounded-xl border border-line bg-white px-4 py-2 text-sm hover:border-forest cursor-pointer"
                >
                  نسخ
                </button>
              </div>
              <p
                role="status"
                aria-live="polite"
                className="min-h-4 text-xs text-forest"
              >
                {msg}
              </p>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
