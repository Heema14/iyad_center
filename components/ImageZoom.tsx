"use client";

import { useState } from "react";
import Placeholder from "./Placeholder";
import FadeImg from "./FadeImg";

const ZOOM = 2.5; // مقدار التكبير
const LENS = 100 / ZOOM; // حجم مربع العدسة كنسبة % من عرض الصورة وارتفاعها

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

// تكبير الصورة بأسلوب أمازون: مربع (عدسة) يتبع الماوس فوق الصورة،
// ولوحة مكبّرة تظهر بجانبها تعرض الجزء الذي تحت العدسة.
export default function ImageZoom({
  src,
  alt,
  seed,
}: {
  src: string;
  alt: string;
  seed: string;
}) {
  // الزاوية العلوية للعدسة كنسبة % من الصورة. null = الماوس خارج الصورة
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return; // اللمس ما فيه hover
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 100;
    const py = ((e.clientY - r.top) / r.height) * 100;
    // نجعل مركز العدسة تحت الماوس، ونمنعها من الخروج عن حدود الصورة
    setLens({
      x: clamp(px - LENS / 2, 0, 100 - LENS),
      y: clamp(py - LENS / 2, 0, 100 - LENS),
    });
  }

  // بدون صورة: نعرض الرسمة البديلة بدون تكبير
  if (!src) {
    return (
      <div className="aspect-4/5 overflow-hidden rounded-2xl border border-line">
        <Placeholder seed={seed} label={alt} />
      </div>
    );
  }

  return (
    <div
      className="relative"
      onPointerMove={onMove}
      onPointerLeave={() => setLens(null)}
    >
      <div className="relative aspect-4/5 cursor-crosshair overflow-hidden rounded-2xl border border-line bg-forest-soft">
        <FadeImg src={src} alt={alt} className="h-full w-full object-cover" />
        {lens && (
          <div
            aria-hidden
            className="pointer-events-none absolute border border-ink/30 bg-paper/40"
            style={{
              left: `${lens.x}%`,
              top: `${lens.y}%`,
              width: `${LENS}%`,
              height: `${LENS}%`,
            }}
          />
        )}
      </div>

      {/* لوحة التكبير: على الشاشات الكبيرة فقط، وتظهر على يسار الصورة فوق التفاصيل */}
      {lens && (
        <div
          aria-hidden
          className="pointer-events-none absolute right-[calc(100%+1.5rem)] top-0 z-20 hidden aspect-4/5 w-full overflow-hidden rounded-2xl border border-line bg-white shadow-xl lg:block"
        >
          {/* نسخة من الصورة أكبر بـ ZOOM مرة، نزيحها حتى يظهر الجزء الذي تحت العدسة */}
          <div
            className="absolute left-0 top-0"
            style={{
              width: `${ZOOM * 100}%`,
              height: `${ZOOM * 100}%`,
              transform: `translate(${-lens.x}%, ${-lens.y}%)`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" className="h-full w-full object-cover" />
          </div>
        </div>
      )}

      <p className="mt-2 hidden text-center text-xs text-muted lg:block">
        مرّر المؤشر فوق الصورة للتكبير
      </p>
    </div>
  );
}
