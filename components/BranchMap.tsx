"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import type { Map as LeafletMap, Marker } from "leaflet";

// وسط مدينة غزة: نبدأ منه إذا لم يُحدَّد موقع الفرع بعد
const DEFAULT: [number, number] = [31.5, 34.46];

type Props = {
  lat: number | null;
  lng: number | null;
  height?: string;
  // إذا مرّرناها تصير الخريطة قابلة للنقر لاختيار الموقع (في لوحة الأدمن)
  onPick?: (lat: number, lng: number) => void;
};

const round = (n: number) => Math.round(n * 1e6) / 1e6;

export default function BranchMap({
  lat,
  lng,
  height = "20rem",
  onPick,
}: Props) {
  const el = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  pick.current = onPick; // نحتفظ بآخر نسخة من الدالة بدون إعادة بناء الخريطة

  useEffect(() => {
    let map: LeafletMap | undefined;
    let cancelled = false;

    // Leaflet يحتاج window، فنستورده هنا (في المتصفح فقط) وليس في أعلى الملف
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;

      const has = lat !== null && lng !== null;
      map = L.map(el.current).setView(
        has ? [lat, lng] : DEFAULT,
        has ? 16 : 12,
      );
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      // دبوس بسيط بدل أيقونة Leaflet الافتراضية (صورها تتعطل مع حزم Next.js)
      const icon = L.divIcon({
        className: "",
        iconSize: [26, 26],
        iconAnchor: [13, 13],
        html: '<span style="display:block;width:26px;height:26px;border-radius:9999px;background:#14403b;border:4px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45)"></span>',
      });
      let marker: Marker | null = has
        ? L.marker([lat, lng], { icon }).addTo(map)
        : null;

      if (pick.current) {
        map.on("click", (e) => {
          const { lat: a, lng: b } = e.latlng;
          if (marker) marker.setLatLng(e.latlng);
          else marker = L.marker(e.latlng, { icon }).addTo(map!);
          pick.current?.(round(a), round(b));
        });
      }
      setTimeout(() => map?.invalidateSize(), 0); // الحاوية قد تكون ظهرت للتو داخل نافذة
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
    // الخريطة تُبنى مرة واحدة؛ الدبوس يتحرك بنفسه عند النقر
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={el}
      style={{ height }}
      className="w-full overflow-hidden rounded-xl border border-line bg-forest-soft"
      role="application"
      aria-label="خريطة"
    />
  );
}
