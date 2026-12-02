"use client";

import { useEffect } from "react";
import Lenis from "lenis";

// نحتفظ بنسخة Lenis ليستعملها زر الرجوع للأعلى (Lenis يمنع التمرير الأصلي الناعم)
let instance: Lenis | null = null;

export function scrollToTop() {
  if (instance) instance.scrollTo(0);
  else window.scrollTo({ top: 0, behavior: "smooth" }); // بدون Lenis (تقليل الحركة)
}

// قفل تمرير الصفحة الخلفية أثناء فتح نافذة (إدخال بيانات، مشاركة...). عدّاد حتى تعمل النوافذ المتداخلة.
// Lenis يلتقط عجلة الفأرة على مستوى الصفحة كلها، لذلك نوقفه (stop) ونضع overflow:hidden،
// ونضع data-lenis-prevent على عنصر النافذة القابل للتمرير ليتمرر هو أصلياً
let locks = 0;
export function lockScroll() {
  if (locks++ > 0) return;
  document.documentElement.classList.add("scroll-locked");
  instance?.stop();
}
export function unlockScroll() {
  if (locks === 0 || --locks > 0) return;
  document.documentElement.classList.remove("scroll-locked");
  instance?.start();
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
