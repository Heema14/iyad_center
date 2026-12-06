"use client";

import { useEffect, useRef, useState } from "react";
import type { Branch } from "@/lib/types";
import BranchMap from "./BranchMap";
import { PinIcon } from "./Icons";

// بطاقات الفروع، وزر "الموقع" يفتح نافذة فيها الخريطة
export default function Branches({ branches }: { branches: Branch[] }) {
  const [open, setOpen] = useState<Branch | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  // <dialog> عنصر HTML جاهز: showModal يعتّم الخلفية، ويغلق بزر Esc تلقائياً
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  if (branches.length === 0) return null;

  const hasPin = open && open.lat !== null && open.lng !== null;

  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {branches.map((b) => (
          <li
            key={b.id}
            className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-white p-5"
          >
            <div className="flex items-start gap-3">
              <PinIcon className="mt-1 shrink-0 text-gold" />
              <div className="min-w-0">
                <h3 className="text-lg font-semibold">{b.name}</h3>
                {b.details && (
                  <p className="mt-0.5 text-sm text-muted">{b.details}</p>
                )}
              </div>
            </div>
            {b.lat !== null && b.lng !== null && (
              <button
                type="button"
                onClick={() => setOpen(b)}
                className="mt-auto rounded-full border border-forest px-5 py-2 text-sm font-medium text-forest transition hover:bg-forest hover:text-paper hover:scale-105 cursor-pointer"
              >
                الموقع على الخريطة
              </button>
            )}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={() => setOpen(null)} // يُنفَّذ عند Esc أيضاً
        onClick={(e) => e.target === dialog.current && setOpen(null)} // النقر على الخلفية المعتمة
        aria-label={open ? `موقع ${open.name}` : "موقع الفرع"}
        className="m-auto w-[min(92vw,40rem)] rounded-2xl p-0 backdrop:bg-ink/60"
      >
        {open && (
          <div className="p-5">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-forest">{open.name}</h2>
                {open.details && (
                  <p className="mt-1 text-sm text-muted">{open.details}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label="إغلاق"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-lg leading-none hover:border-forest"
              >
                ×
              </button>
            </div>
            {/* تُبنى الخريطة فقط والنافذة مفتوحة، فلا تحمّل الصفحة خرائط لا يراها أحد */}
            <BranchMap lat={open.lat} lng={open.lng} />
            {hasPin && (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${open.lat},${open.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink"
              >
                فتح في خرائط جوجل
              </a>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
