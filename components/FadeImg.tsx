"use client";

import { useCallback, useState } from "react";

// صورة تظهر تدريجياً عند اكتمال تحميلها، والخلفية (من العنصر الأب) تبقى ظاهرة قبلها.
// ملاحظة: الصور المخزنة مسبقاً في المتصفح قد تكتمل قبل ربط الحدث، لذلك نفحص complete عند الربط
export default function FadeImg({ className = "", onLoad, ...rest }: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false);
  const ref = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth > 0) setLoaded(true);
  }, []);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...rest}
      ref={ref}
      data-loaded={loaded}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={() => setLoaded(true)} // لا نترك الصورة المعطوبة مخفية
      className={`img-fade ${className}`}
    />
  );
}
