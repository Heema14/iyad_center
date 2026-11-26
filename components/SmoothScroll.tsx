"use client";

import { useEffect } from "react";
import Lenis from "lenis";

// نحتفظ بنسخة Lenis ليستعملها زر الرجوع للأعلى (Lenis يمنع التمرير الأصلي الناعم)
let instance: Lenis | null = null;

export function scrollToTop() {
  if (instance) instance.scrollTo(0);
  else window.scrollTo({ top: 0, behavior: "smooth" }); // بدون Lenis (تقليل الحركة)
}

// ينعّم التمرير في كل الصفحات. لا يرسم شيئاً، فقط يشغّل Lenis ويوقفه عند مغادرة الصفحة
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // anchors: روابط مثل #products تتحرك بنعومة، ومدة سريعة واستجابة فورية بدون بطء
    const lenis = new Lenis({ duration: 0.5, anchors: { offset: -80 } });
    instance = lenis;

    let id = requestAnimationFrame(function loop(time) {
      lenis.raf(time);
      id = requestAnimationFrame(loop);
    });

    return () => {
      cancelAnimationFrame(id);
      lenis.destroy();
      instance = null;
    };
  }, []);

  return null;
}
