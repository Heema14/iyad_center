"use client";

import { motion, useReducedMotion } from "motion/react";

// يلفّ أي محتوى ويُظهره بحركة (يطلع من تحت + يتلاشى) أول مرة يدخل الشاشة
export default function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number; // بالثواني، لعمل تتابع بين عنصرين
}) {
  const reduce = useReducedMotion(); // مَن فعّل "تقليل الحركة" في جهازه ما نحرّك له شيئاً
  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -80px 0px" }} // once: لا تعيد الحركة عند الرجوع للأعلى
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
