"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useScrollLock } from "@/lib/useScrollLock";
import { trackOrder } from "@/lib/trackOrder";
import { WhatsAppIcon } from "./Icons";
import CustomerFields, { useCustomer } from "./CustomerFields";

// نافذة الاستفسار السريع من بطاقة الموديل: نفس بيانات الزبون المطلوبة في صفحة الموديل.
// تُعرض عبر portal لأن البطاقة فيها transform (hover:scale) وهو يكسر الموضع الثابت fixed
export default function QuickOrder({
  open,
  onClose,
  productId,
  productName,
  text,
  whatsapp,
}: {
  open: boolean;
  onClose: () => void;
  productId: string;
  productName: string;
  text: string; // سطر الرسالة الأول (اسم الموديل والسعر)
  whatsapp: string;
}) {
  const customer = useCustomer();
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const msg = encodeURIComponent([text, ...customer.lines].join("\n"));

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-3 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`استفسار عن ${productName}`}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
        className="modal-scroll max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-paper p-5 shadow-xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-base font-semibold">استفسار عن: {productName}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="cursor-pointer rounded-full border border-line px-2.5 py-0.5 text-sm"
          >
            ✕
          </button>
        </div>
        <CustomerFields c={customer} />
        <a
          href={`https://wa.me/${whatsapp}?text=${msg}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (customer.check(e)) {
              trackOrder(productId, "inquiry", "card");
              setTimeout(onClose, 300); // بعد انتهاء النقرة: إزالة الرابط فوراً قد تلغي فتحه
            }
          }}
          className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-paper transition hover:bg-ink"
        >
          <WhatsAppIcon className="h-5 w-5" />
          أرسل عبر واتساب
        </a>
      </div>
    </div>,
    document.body,
  );
}
