"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// شريط رفيع أعلى الصفحة يتحرك عند الانتقال بين صفحات الموقع (مثل يوتيوب).
// App Router لا يوفر أحداث انتقال، فنبدأ الشريط عند الضغط على رابط داخلي، وننهيه عندما يتغير المسار
export default function NavProgress() {
  const path = usePathname();
  const [w, setW] = useState(0); // 0 = مخفي
  const [show, setShow] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const safety = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (timer.current) clearInterval(timer.current);
    if (safety.current) clearTimeout(safety.current);
    timer.current = safety.current = null;
  };

  const finish = () => {
    clear();
    setW(100);
    hide.current = setTimeout(() => {
      setShow(false);
      setW(0);
    }, 250);
  };

  // تغيّر المسار = وصلت الصفحة الجديدة
  useEffect(() => {
    finish();
    return clear;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  useEffect(() => {
    const start = () => {
      clear();
      if (hide.current) clearTimeout(hide.current);
      setShow(true);
      setW(12);
      // يتقدم تدريجياً ولا يصل 100 قبل وصول الصفحة
      timer.current = setInterval(() => setW((x) => x + (90 - x) * 0.12), 200);
      safety.current = setTimeout(finish, 10000); // احتياط: لا يبقى عالقاً
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return; // نفس الصفحة أو قفزة داخلها
      start();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!show) return null;
  return (
    <div
      role="progressbar"
      aria-label="جاري تحميل الصفحة"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(w)}
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
    >
      <div
        className="h-full bg-gold shadow-[0_0_8px_var(--color-gold)] transition-[width] duration-200 ease-out motion-reduce:transition-none"
        style={{ width: `${w}%` }}
      />
    </div>
  );
}
