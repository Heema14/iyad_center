"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import type { Slide } from "@/lib/types";
import { ArrowIcon, ChevronIcon } from "./Icons";
import { fgOf, hexOf, isLegacy } from "@/lib/slideColor";

const themes: Record<
  string,
  { bg: string; text: string; btn: string; ring: string; tag: string }
> = {
  forest: {
    bg: "bg-forest",
    text: "text-paper",
    btn: "bg-gold text-ink hover:bg-paper",
    ring: "border-gold/40",
    tag: "bg-paper/10 text-gold",
  },
  ink: {
    bg: "bg-ink",
    text: "text-paper",
    btn: "bg-paper text-ink hover:bg-gold",
    ring: "border-paper/20",
    tag: "bg-paper/10 text-paper",
  },
  gold: {
    bg: "bg-gold",
    text: "text-ink",
    btn: "bg-ink text-paper hover:bg-forest",
    ring: "border-ink/25",
    tag: "bg-ink/10 text-ink",
  },
};

// لون مخصص (رمز hex): نستخدم أنماط inline لأن Tailwind لا يعرف اللون مسبقاً.
// الكتابة داكنة أو فاتحة تلقائياً بحسب سطوع الخلفية
function look(theme: string) {
  if (isLegacy(theme)) return { ...themes[theme], style: {} as Record<string, CSSProperties> };
  const bg = hexOf(theme);
  const fg = fgOf(theme);
  const mix = (p: number) => `color-mix(in srgb, ${fg} ${p}%, transparent)`;
  return {
    bg: "",
    text: "",
    btn: "hover:opacity-90",
    ring: "",
    tag: "",
    style: {
      slide: { backgroundColor: bg, color: fg },
      ring: { borderColor: mix(25) },
      tag: { backgroundColor: mix(12), color: fg },
      btn: { backgroundColor: fg, color: bg },
    } as Record<string, CSSProperties>,
  };
}

export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % count), 5500);
    return () => clearInterval(t);
  }, [paused, count]);

  useEffect(() => {
    if (i >= count) setI(0);
  }, [i, count]);

  if (count === 0) return null;

  const go = (n: number) => setI((n + count) % count);

  return (
    <section
      id="top"
      aria-roledescription="carousel"
      aria-label="أحدث الموديلات والعروض"
      className="relative overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="relative h-108 md:h-128">
        {slides.map((s, idx) => {
          const t = look(s.theme);
          const active = idx === i;
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} من ${count}`}
              aria-hidden={!active}
              style={t.style.slide}
              className={`absolute inset-0 ${t.bg} ${t.text} transition-opacity duration-700 ${
                active ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              {/* زخرفة: حلقات متداخلة على طرف الشريحة */}
              <div
                aria-hidden
                className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2"
              >
                {[0, 1, 2, 3].map((r) => (
                  <div
                    key={r}
                    className={`absolute rounded-full border ${t.ring}`}
                    style={{
                      ...t.style.ring,
                      width: 260 + r * 110,
                      height: 260 + r * 110,
                      top: -(130 + r * 55),
                      left: -(130 + r * 55),
                    }}
                  />
                ))}
              </div>

              <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-center px-4 pb-14">
                <span
                  style={t.style.tag}
                  className={`mb-5 w-fit rounded-full px-3 py-1 text-xs font-medium ${t.tag}`}
                >
                  {s.tag}
                </span>
                <h2 className="max-w-2xl text-4xl font-bold leading-tight md:text-6xl">
                  {s.title}
                </h2>
                <p className="mt-4 max-w-lg text-base opacity-85 md:text-lg">
                  {s.subtitle}
                </p>
                <a
                  href={s.target}
                  style={t.style.btn}
                  className={`mt-8 inline-flex w-fit items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition ${t.btn}`}
                >
                  {s.cta}
                  <ArrowIcon className="h-4 w-4" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <div className="absolute inset-x-0 bottom-5 flex items-center justify-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`الشريحة ${idx + 1}`}
                aria-current={idx === i}
                onClick={() => setI(idx)}
                className={`h-2 rounded-full bg-current opacity-80 transition-all cursor-pointer ${
                  idx === i ? "w-8" : "w-2 opacity-35"
                }`}
                style={{ color: fgOf(slides[i].theme) }}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="الشريحة التالية"
            onClick={() => go(i + 1)}
            className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-paper/15 text-current backdrop-blur transition hover:bg-paper/30 md:grid cursor-pointer"
            style={{
              color: fgOf(slides[i].theme),
            }}
          >
            <ChevronIcon className="rotate-180" />
          </button>
          <button
            type="button"
            aria-label="الشريحة السابقة"
            onClick={() => go(i - 1)}
            className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-paper/15 text-current backdrop-blur transition hover:bg-paper/30 md:grid cursor-pointer"
            style={{
              color: fgOf(slides[i].theme),
            }}
          >
            <ChevronIcon />
          </button>
        </>
      )}
    </section>
  );
}
