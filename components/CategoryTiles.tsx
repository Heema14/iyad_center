"use client";

import type { Category } from "@/lib/types";
import { ChevronIcon } from "./Icons";

export const CATEGORY_EVENT = "iag:set-category";

export default function CategoryTiles({
  categories,
  counts,
}: {
  categories: Category[];
  counts: Record<string, number>;
}) {
  function pick(id: string) {
    window.dispatchEvent(new CustomEvent(CATEGORY_EVENT, { detail: id }));
    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {categories.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => pick(c.id)}
          className="group flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-line bg-white px-4 py-5 text-start transition hover:border-forest hover:bg-forest hover:text-paper cursor-pointer"
        >
          <span className="min-w-0">
            <span className="block truncate font-display text-lg font-semibold">
              {c.name}
            </span>
            <span className="num block text-xs text-muted transition group-hover:text-paper/70">
              {counts[c.id] ?? 0} موديل
            </span>
          </span>
          <ChevronIcon className="h-5 w-5 shrink-0 rotate-180 text-gold" />
        </button>
      ))}
    </div>
  );
}
