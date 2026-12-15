"use client";

import { useEffect, useMemo, useState } from "react";
import { computeStats, OFFER_STATUS_LABEL, type OfferStatus } from "@/lib/stats";
import type { ActivityLog, DB, Product } from "@/lib/types";
import type { OrderStats } from "@/lib/db";
import {
  IconBranches,
  IconChat,
  IconCategories,
  IconOffers,
  IconProducts,
  IconStats,
  IconWarn,
} from "./AdminIcons";

const dt = (t: number) => new Date(t).toLocaleDateString("en-GB", { timeZone: "Asia/Gaza" });
const nf = (n: number) => n.toLocaleString("en-US");
const ACTION = { create: "إضافة", update: "تعديل", delete: "حذف" } as const;
const ENTITY = {
  products: "موديل",
  categories: "تصنيف",
  slides: "شريحة",
  branches: "فرع",
  offers: "عرض",
  settings: "الإعدادات",
} as const;

const STATUS_CLASS: Record<OfferStatus, string> = {
  live: "bg-forest-soft text-forest",
  upcoming: "bg-gold/25 text-ink",
  ended: "bg-paper text-muted",
  off: "bg-red-50 text-red-700",
};

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  tone = "forest",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  sub?: string;
  tone?: "forest" | "gold" | "red";
}) {
  const tint =
    tone === "gold" ? "bg-gold/25 text-ink" : tone === "red" ? "bg-red-50 text-red-700" : "bg-forest-soft text-forest";
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_1px_0_rgba(0,0,0,0.02)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs text-muted">{label}</p>
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${tint}`}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className="num mt-2 text-3xl font-bold leading-none">{value}</p>
      {sub && <p className="mt-2 text-xs text-muted">{sub}</p>}
    </div>
  );
}

function Panel({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-4 py-3">
        <h3 className="font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

const th = "whitespace-nowrap bg-forest-soft/60 px-4 py-2 text-start text-xs font-medium text-muted";
const td = "px-4 py-2.5 align-middle";

function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string }) {
  const rows = Array.isArray(children) ? children.length : children ? 1 : 0;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] text-sm">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {rows === 0 && empty && <p className="px-4 py-6 text-center text-sm text-muted">{empty}</p>}
    </div>
  );
}

// صفحة الإحصائيات: بطاقات أرقام + جداول شاملة للمخزون والفروع والتصنيفات والعروض
export default function StatsTab({
  db,
  onOpenProduct,
  onGo,
}: {
  db: DB;
  onOpenProduct: (p: Product) => void;
  onGo: (tab: string) => void;
}) {
  const s = useMemo(() => computeStats(db), [db]);
  const [log, setLog] = useState<ActivityLog[] | null>(null);
  const [orders, setOrders] = useState<OrderStats | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/log")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && setLog(Array.isArray(j) ? j : Array.isArray(j?.data) ? j.data : []))
      .catch(() => live && setLog([]));
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/orders")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && setOrders(j))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const maxUnits = Math.max(1, ...s.byBranch.map((b) => b.units));
  const byId = new Map(db.products.map((p) => [p.id, p]));
  const catOf = (p: Product) => db.categories.find((c) => c.id === p.categoryId)?.name ?? "—";

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={IconProducts} label="الموديلات" value={s.totals.products} sub={`${s.totals.newProducts} بعلامة «جديد»`} />
        <Kpi icon={IconCategories} label="التصنيفات" value={s.totals.categories} sub={`${s.totals.products ? Math.round(s.totals.products / Math.max(1, s.totals.categories)) : 0} موديل لكل تصنيف`} />
        <Kpi icon={IconBranches} label="الفروع" value={s.totals.branches} sub={`${s.byBranch.filter((b) => b.hasMap).length} عليها موقع بالخريطة`} />
        <Kpi icon={IconOffers} label="عروض فعّالة" value={s.offers.live} sub={`من ${s.totals.offers} (${s.offers.upcoming} قادم)`} tone="gold" />
        <Kpi icon={IconStats} label="القطع في المخزون" value={nf(s.inventory.units)} sub={`${s.inventory.tracked} موديل متتبَّع، ${s.inventory.untracked} غير متتبَّع`} />
        <Kpi
          icon={IconWarn}
          label="نفد أو آخر قطع"
          value={`${s.inventory.soldOutSizes} / ${s.inventory.lowSizes}`}
          sub="مقاسات نفدت / مقاسات قاربت"
          tone={s.inventory.soldOutSizes + s.inventory.lowSizes > 0 ? "red" : "forest"}
        />
      </div>

      <Panel title="طلبات واتساب" hint="كل ضغطة على «اطلب/اسأل عبر واتساب» من الموقع">
        {orders && !orders.available ? (
          <p className="px-4 py-6 text-center text-sm text-red-700">
            العدّاد غير مفعّل: شغّل ملف supabase/order-requests.sql في Supabase.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-4">
              <Kpi icon={IconChat} label="آخر 24 ساعة" value={orders ? nf(orders.day) : "…"} />
              <Kpi icon={IconChat} label="آخر 7 أيام" value={orders ? nf(orders.week) : "…"} />
              <Kpi icon={IconChat} label="آخر 30 يوماً" value={orders ? nf(orders.month) : "…"} />
              <Kpi icon={IconChat} label="الإجمالي" value={orders ? nf(orders.total) : "…"} sub={orders ? `${nf(orders.orders)} طلب، ${nf(orders.inquiries)} استفسار` : undefined} tone="gold" />
            </div>
            <div className="grid gap-6 border-t border-line lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-x-reverse lg:divide-line">
              <Table head={["أكثر الموديلات طلباً", "العدد"]} empty={orders ? "لا توجد طلبات بعد." : "جاري التحميل..."}>
                {(orders?.top ?? []).map((t) => (
                  <tr key={t.name}>
                    <td className={td}>{t.name}</td>
                    <td className={`${td} num font-semibold`}>{t.count}</td>
                  </tr>
                ))}
              </Table>
              <Table head={["آخر الطلبات", "النوع", "الوقت"]} empty={orders ? "لا توجد طلبات بعد." : "جاري التحميل..."}>
                {(orders?.recent ?? []).map((r) => (
                  <tr key={r.id}>
                    <td className={`${td} max-w-[12rem] truncate`}>{r.name}</td>
                    <td className={td}>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs ${r.kind === "order" ? "bg-forest-soft text-forest" : "bg-gold/25 text-ink"}`}>
                        {r.kind === "order" ? "طلب" : "استفسار"}
                      </span>
                    </td>
                    <td className={`${td} num whitespace-nowrap text-xs text-muted`} dir="ltr">
                      {new Date(r.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Gaza" })}
                    </td>
                  </tr>
                ))}
              </Table>
            </div>
          </>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="المخزون حسب الفرع" hint="القطع المسجّلة في كل فرع">
          <Table head={["الفرع", "موديلات", "القطع", "نافد", "آخر قطع"]} empty="لا توجد فروع بعد.">
            {s.byBranch.map((b) => (
              <tr key={b.id}>
                <td className={`${td} font-medium`}>{b.name}</td>
                <td className={`${td} num`}>{b.models}</td>
                <td className={td}>
                  <div className="flex items-center gap-2">
                    <span className="num w-10 shrink-0">{nf(b.units)}</span>
                    <span className="h-1.5 w-full min-w-12 overflow-hidden rounded-full bg-forest-soft">
                      <span className="block h-full rounded-full bg-forest" style={{ width: `${(b.units / maxUnits) * 100}%` }} />
                    </span>
                  </div>
                </td>
                <td className={`${td} num ${b.soldOut ? "text-red-700" : "text-muted"}`}>{b.soldOut}</td>
                <td className={`${td} num ${b.low ? "text-ink" : "text-muted"}`}>{b.low}</td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel title="الموديلات حسب التصنيف" hint={`متوسط السعر العام ${nf(s.prices.avg)} ₪ (${nf(s.prices.min)} إلى ${nf(s.prices.max)})`}>
          <Table head={["التصنيف", "موديلات", "متوسط السعر", "القطع", "جديد"]} empty="لا توجد تصنيفات بعد.">
            {s.byCategory.map((c) => (
              <tr key={c.id}>
                <td className={`${td} font-medium`}>{c.name}</td>
                <td className={`${td} num`}>{c.count}</td>
                <td className={`${td} num`}>{nf(c.avgPrice)} ₪</td>
                <td className={`${td} num`}>{nf(c.units)}</td>
                <td className={`${td} num`}>{c.newCount}</td>
              </tr>
            ))}
          </Table>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="مقاسات قاربت على النفاد" hint="الكمية 2 أو أقل في كل الفروع">
          <Table head={["الموديل", "المقاس", "المتبقي"]} empty="لا توجد مقاسات قاربت على النفاد.">
            {s.lowStock.slice(0, 12).map((r) => (
              <tr key={`${r.id}|${r.size}`}>
                <td className={td}>
                  <button type="button" className="cursor-pointer text-start hover:text-forest hover:underline" onClick={() => byId.get(r.id) && onOpenProduct(byId.get(r.id)!)}>
                    {r.name}
                  </button>
                </td>
                <td className={`${td} num`}>{r.size}</td>
                <td className={`${td} num font-semibold`}>{r.quantity}</td>
              </tr>
            ))}
          </Table>
        </Panel>

        <Panel title="موديلات نفدت بالكامل" hint="كل مقاساتها صفر">
          <Table head={["الموديل", "التصنيف", "المقاسات"]} empty="لا يوجد موديل نافد بالكامل.">
            {s.inventory.soldOutProducts.slice(0, 12).map((p) => (
              <tr key={p.id}>
                <td className={td}>
                  <button type="button" className="cursor-pointer text-start hover:text-forest hover:underline" onClick={() => onOpenProduct(p)}>
                    {p.name}
                  </button>
                </td>
                <td className={`${td} text-muted`}>{catOf(p)}</td>
                <td className={`${td} num`}>{p.sizes.join(" · ")}</td>
              </tr>
            ))}
          </Table>
        </Panel>
      </div>

      <Panel title="العروض" hint="الحالة بتوقيت غزة">
        <Table head={["العرض", "الخصم", "الحالة", "من", "إلى", "موديلات"]} empty="لا توجد عروض بعد.">
          {s.offerRows.map((o) => (
            <tr key={o.id}>
              <td className={`${td} font-medium`}>{o.title}</td>
              <td className={`${td} num`}>{o.discount}%</td>
              <td className={td}>
                <span className={`rounded-full px-2.5 py-0.5 text-xs ${STATUS_CLASS[o.status]}`}>{OFFER_STATUS_LABEL[o.status]}</span>
              </td>
              <td className={`${td} num text-muted`}>{dt(o.startsAt)}</td>
              <td className={`${td} num text-muted`}>{dt(o.endsAt)}</td>
              <td className={`${td} num`}>{o.products}</td>
            </tr>
          ))}
        </Table>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="موديلات تحتاج استكمال" hint={`${s.attention.length} موديل`}>
          <Table head={["الموديل", "الملاحظات"]} empty="كل الموديلات مكتملة.">
            {s.attention.slice(0, 12).map((a) => (
              <tr key={a.id}>
                <td className={td}>
                  <button type="button" className="cursor-pointer text-start hover:text-forest hover:underline" onClick={() => byId.get(a.id) && onOpenProduct(byId.get(a.id)!)}>
                    {a.name}
                  </button>
                </td>
                <td className={td}>
                  <div className="flex flex-wrap gap-1">
                    {a.issues.map((i) => (
                      <span key={i} className="rounded-full bg-gold/25 px-2 py-0.5 text-[11px]">
                        {i}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
          {s.attention.length > 12 && (
            <button type="button" onClick={() => onGo("products")} className="w-full cursor-pointer border-t border-line px-4 py-2.5 text-sm text-forest hover:bg-forest-soft/50">
              عرض كل الموديلات
            </button>
          )}
        </Panel>

        <Panel title="آخر العمليات">
          <Table head={["العملية", "العنصر", "الوقت"]} empty={log === null ? "جاري التحميل..." : "لا توجد عمليات مسجّلة بعد."}>
            {(log ?? []).slice(0, 8).map((r) => (
              <tr key={r.id}>
                <td className={td}>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs ${r.action === "delete" ? "bg-red-50 text-red-700" : r.action === "create" ? "bg-forest-soft text-forest" : "bg-paper text-ink"}`}>
                    {ACTION[r.action]}
                  </span>
                </td>
                <td className={`${td} max-w-[14rem] truncate`}>
                  {ENTITY[r.entity]} {r.name && `«${r.name}»`}
                </td>
                <td className={`${td} num whitespace-nowrap text-xs text-muted`} dir="ltr">
                  {new Date(r.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Gaza" })}
                </td>
              </tr>
            ))}
          </Table>
          <button type="button" onClick={() => onGo("log")} className="w-full cursor-pointer border-t border-line px-4 py-2.5 text-sm text-forest hover:bg-forest-soft/50">
            كل السجل
          </button>
        </Panel>
      </div>
    </div>
  );
}
