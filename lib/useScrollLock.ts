"use client";

import { useEffect } from "react";
import { lockScroll, unlockScroll } from "@/components/SmoothScroll";

// يقفل تمرير الصفحة الخلفية طوال بقاء active = true، ويفتحه عند الإغلاق أو إزالة المكوّن
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lockScroll();
    return unlockScroll;
  }, [active]);
}
