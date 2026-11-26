"use client";

import { useEffect, useState } from "react";
import type { Slide, SlideTheme } from "@/lib/types";
import { ArrowIcon, ChevronIcon } from "./Icons";

const themes: Record<SlideTheme, { bg: string; text: string; btn: string; ring: string; tag: string }> = {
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
      <div className="relative h-[27rem] md:h-[32rem]">
        {slides.map((s, idx) => {
          const t = themes[s.theme] ?? themes.forest;
          const active = idx === i;
          return (
            <div
              key={s.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} من ${count}`}
              aria-hidden={!active}
              className={`absolute inset-0 ${t.bg} ${t.text} transition-opacity duration-700 ${
                active ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              {/* زخرفة: حلقات متداخلة على طرف الشريحة */}
              <div aria-hidden className="pointer-events-none absolute -left-24 top-1/2 -translate-y-1/2">
                {[0, 1, 2, 3].map((r) => (
                  <div
                    key={r}
                    className={`absolute rounded-full border ${t.ring}`}
                    style={{
                      width: 260 + r * 110,
                      height: 260 + r * 110,
                      top: -(130 + r * 55),
                      left: -(130 + r * 55),
                    }}
                  />
                ))}
              </div>

              <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-center px-4 pb-14">
                <span className={`mb-5 w-fit rounded-full px-3 py-1 text-xs font-medium ${t.tag}`}>
                  {s.tag}
                </span>
                <h2 className="max-w-2xl text-4xl font-bold leading-tight md:text-6xl">{s.title}</h2>
                <p className="mt-4 max-w-lg text-base opacity-85 md:text-lg">{s.subtitle}</p>
                <a
                  href={s.target}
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
                className={`h-2 rounded-full bg-current opacity-80 transition-all ${
                  idx === i ? "w-8" : "w-2 opacity-35"
                } ${themes[slides[i].theme]?.text ?? ""}`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="الشريحة التالية"
            onClick={() => go(i + 1)}
            className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-paper/15 text-current backdrop-blur transition hover:bg-paper/30 md:grid"
            style={{ color: slides[i].theme === "gold" ? "#11181f" : "#f5f6f4" }}
          >
            <ChevronIcon className="rotate-180" />
          </button>
          <button
            type="button"
            aria-label="الشريحة السابقة"
            onClick={() => go(i - 1)}
            className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-paper/15 text-current backdrop-blur transition hover:bg-paper/30 md:grid"
            style={{ color: slides[i].theme === "gold" ? "#11181f" : "#f5f6f4" }}
          >
            <ChevronIcon />
          </button>
        </>
      )}
    </section>
  );
}
