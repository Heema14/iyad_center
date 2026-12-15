"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { SEASONS, type Season } from "@/lib/types";
import type { Branch, Category, Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import { SearchIcon } from "./Icons";
import { CATEGORY_EVENT } from "./CategoryTiles";

type Sort = "new" | "asc" | "desc";
const STORE_KEY = "iag_catalog";
const INITIAL_PRODUCT_COUNT = 8;

const presets = [
  { label: "الكل", min: "", max: "" },
  { label: "أقل من 100 ₪", min: "", max: "100" },
  { label: "100 – 250 ₪", min: "100", max: "250" },
  { label: "أكثر من 250 ₪", min: "250", max: "" },
];

export default function Catalog({
  products,
  categories,
  branches,
  whatsapp,
}: {
  products: Product[];
  categories: Category[];
  branches: Branch[];
  whatsapp: string;
}) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState<Sort>("new");
  const [season, setSeason] = useState<Season>("all");
  const [visibleProductCount, setVisibleProductCount] = useState(
    INITIAL_PRODUCT_COUNT,
  );

  // نتذكر آخر تصنيف وموسم وسعر وترتيب في الجلسة، فترجع العميلة من صفحة الموديل إلى نفس العرض
  const restored = useRef(false);
  useEffect(() => {
    try {
      const v = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
      if (v && typeof v === "object") {
        if (
          typeof v.cat === "string" &&
          (v.cat === "all" || categories.some((c) => c.id === v.cat))
        )
          setCat(v.cat);
        if (SEASONS.some((s) => s.id === v.season)) setSeason(v.season);
        if (["new", "asc", "desc"].includes(v.sort)) setSort(v.sort);
        if (typeof v.min === "string" && /^\d{0,7}$/.test(v.min)) setMin(v.min);
        if (typeof v.max === "string" && /^\d{0,7}$/.test(v.max)) setMax(v.max);
        if (typeof v.q === "string") setQ(v.q.slice(0, 80));
      }
    } catch {
      /* التخزين ممنوع أو تالف: نبدأ بلا فلاتر */
    }
    restored.current = true;
  }, [categories]);

  useEffect(() => {
    if (!restored.current) return; // لا نكتب القيم الافتراضية قبل أن نقرأ المحفوظة
    try {
      sessionStorage.setItem(
        STORE_KEY,
        JSON.stringify({ cat, season, sort, min, max, q }),
      );
    } catch {
      /* لا شيء */
    }
  }, [cat, season, sort, min, max, q]);

  useEffect(() => {
    const onPick = (e: Event) => setCat((e as CustomEvent<string>).detail);
    window.addEventListener(CATEGORY_EVENT, onPick);
    return () => window.removeEventListener(CATEGORY_EVENT, onPick);
  }, []);

  const catName = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const lo = min === "" ? 0 : Number(min);
    const hi = max === "" ? Infinity : Number(max);
    const out = products.filter(
      (p) =>
        (cat === "all" || p.categoryId === cat) &&
        // الموديل بموسم "all" يظهر مع الصيفي ومع الشتوي
        (season === "all" || p.season === season || p.season === "all") &&
        p.price >= lo &&
        p.price <= hi &&
        (term === "" ||
          p.name.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          (catName[p.categoryId] ?? "").includes(term)),
    );
    if (sort === "asc") out.sort((a, b) => a.price - b.price);
    else if (sort === "desc") out.sort((a, b) => b.price - a.price);
    else out.sort((a, b) => b.createdAt - a.createdAt);
    return out;
  }, [products, q, cat, season, min, max, sort, catName]);

  useEffect(() => {
    setVisibleProductCount(INITIAL_PRODUCT_COUNT);
  }, [list]);

  const visibleProducts = list.slice(0, visibleProductCount);

  const filtered =
    q !== "" || cat !== "all" || season !== "all" || min !== "" || max !== "";
  const reset = () => {
    setQ("");
    setCat("all");
    setMin("");
    setMax("");
    setSeason("all");
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm transition cursor-pointer ${
      active
        ? "border-forest bg-forest text-paper"
        : "border-line bg-white text-ink hover:border-forest"
    }`;

  return (
    <div>
      <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 md:grid-cols-[1fr_auto_auto] md:items-end">
        <label className="relative block min-w-0">
          <span className="mb-1 block text-xs text-muted">ابحث عن موديل</span>
          <SearchIcon className="pointer-events-none absolute bottom-3 right-3 h-5 w-5 text-muted" />
          <input
            id="search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="جاكيت، فستان، حذاء..."
            className="w-full rounded-xl border border-line bg-paper py-2.5 pl-3 pr-10 text-sm outline-none focus:border-forest"
          />
        </label>

        <div>
          <span className="mb-1 block text-xs text-muted">السعر (₪)</span>
          <div className="flex items-center gap-2">
            <input
              id="min"
              type="number"
              inputMode="numeric"
              min={0}
              value={min}
              onChange={(e) => setMin(e.target.value)}
              placeholder="من"
              aria-label="أقل سعر"
              className="num w-24 rounded-xl border border-line bg-paper px-3 py-2.5 text-sm outline-none focus:border-forest"
            />
            <span className="text-muted">–</span>
            <input
              id="max"
              type="number"
              inputMode="numeric"
              min={0}
              value={max}
              onChange={(e) => setMax(e.target.value)}
              placeholder="إلى"
              aria-label="أعلى سعر"
              className="num w-24 rounded-xl border border-line bg-paper px-3 py-2.5 text-sm outline-none focus:border-forest"
            />
          </div>
        </div>

        <label className="block">
          <span className="mb-1 block text-xs text-muted">الترتيب</span>
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm outline-none focus:border-forest md:w-44"
          >
            <option value="new">الأحدث</option>
            <option value="asc">السعر: الأقل أولاً</option>
            <option value="desc">السعر: الأعلى أولاً</option>
          </select>
        </label>
      </div>

      <div
        className="mt-4 flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="التصنيف"
      >
        <button
          type="button"
          className={chip(cat === "all")}
          onClick={() => setCat("all")}
        >
          الكل
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={chip(cat === c.id)}
            onClick={() => setCat(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div
        className="mt-2 flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="الموسم"
      >
        {SEASONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={chip(season === s.id)}
            onClick={() => setSeason(s.id)}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div
        className="mt-2 flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="نطاق السعر"
      >
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            className={chip(min === p.min && max === p.max)}
            onClick={() => {
              setMin(p.min);
              setMax(p.max);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      <p className="num mt-5 text-sm text-muted" aria-live="polite">
        {list.length} موديل
        {filtered && (
          <button
            type="button"
            onClick={reset}
            className="ms-3 text-forest underline underline-offset-4 cursor-pointer duration-100 hover:font-semibold"
          >
            مسح الفلاتر
          </button>
        )}
      </p>

      {list.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <p className="font-display text-xl">ما في موديلات بهذه المواصفات</p>
          <p className="mt-2 text-sm text-muted">
            جرّب كلمة بحث ثانية أو وسّع نطاق السعر.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-full bg-forest px-5 py-2 text-sm text-paper"
          >
            عرض كل الموديلات
          </button>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {visibleProducts.map((p, i) => (
            <ProductCard
              key={p.id}
              p={p}
              i={i}
              categoryName={catName[p.categoryId] ?? ""}
              branches={branches}
              whatsapp={whatsapp}
            />
          ))}
        </ul>
      )}

      {list.length > INITIAL_PRODUCT_COUNT && (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            aria-expanded={visibleProductCount >= list.length}
            onClick={() =>
              setVisibleProductCount((count) =>
                count >= list.length
                  ? Math.max(
                      INITIAL_PRODUCT_COUNT,
                      count - INITIAL_PRODUCT_COUNT,
                    )
                  : Math.min(list.length, count + INITIAL_PRODUCT_COUNT),
              )
            }
            className="rounded-full border border-forest px-6 py-3 text-sm font-semibold text-forest transition hover:bg-forest hover:text-paper cursor-pointer hover:scale-110"
          >
            {visibleProductCount >= list.length ? "عرض أقل" : "عرض المزيد"}
          </button>
        </div>
      )}
    </div>
  );
}
