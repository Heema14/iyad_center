"use client";

import { useFavorites } from "@/lib/favorites";
import { HeartIcon } from "./Icons";

// زر القلب. onCard: نسخة دائرية صغيرة فوق صورة البطاقة
export default function FavoriteButton({
  id,
  name,
  onCard = false,
}: {
  id: string;
  name: string;
  onCard?: boolean;
}) {
  const { has, toggle } = useFavorites();
  const on = has(id);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `إزالة ${name} من المفضلة` : `إضافة ${name} إلى المفضلة`}
      title={on ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}
      onClick={() => toggle(id)}
      className={`grid shrink-0 place-items-center rounded-full transition cursor-pointer ${
        onCard
          ? "h-9 w-9 bg-white/90 shadow-sm hover:bg-white"
          : "h-11 w-11 border border-line bg-white hover:border-forest"
      } ${on ? "text-red-600" : "text-ink/70 hover:text-red-600"}`}
    >
      <HeartIcon filled={on} className="h-5 w-5" />
    </button>
  );
}
