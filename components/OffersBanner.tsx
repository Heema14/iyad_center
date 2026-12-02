import Link from "next/link";
import type { Offer } from "@/lib/types";
import { endsIn } from "@/lib/offers";

// شريط العروض الفعّالة تحت السلايدر في الرئيسية. لا يظهر شيئاً إذا لا يوجد عرض
export default function OffersBanner({ offers }: { offers: Offer[] }) {
  if (offers.length === 0) return null;
  return (
    <section aria-label="العروض" className="bg-gold/25">
      <ul className="mx-auto grid max-w-6xl gap-2 px-4 py-3">
        {offers.slice(0, 2).map((o) => (
          <li key={o.id}>
            <Link
              href="/offers"
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm"
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="num rounded-full bg-gold px-3 py-0.5 text-xs font-bold text-ink">
                  خصم {o.discount}%
                </span>
                <strong className="font-semibold">{o.title}</strong>
                <span className="text-muted">{endsIn(o.endsAt)}</span>
              </span>
              <span className="font-medium text-forest underline underline-offset-4">
                شاهد العرض
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
