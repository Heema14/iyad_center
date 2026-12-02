import type { Settings } from "@/lib/types";

// شريط نصي متحرك أعلى الموقع. يكتب الأدمن النص ويفعّله من «إعدادات المحل»
export default function AnnouncementBar({ settings }: { settings: Settings }) {
  const text = settings.announcement.trim();
  if (!settings.announcementOn || !text) return null;

  // نكرر النص ليملأ العرض، والمجموعة تتكرر مرتين لتدور الحركة بلا قفزة
  const group = (
    <div className="marquee-group flex shrink-0 items-center">
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} className="whitespace-nowrap px-8">
          {text}
          <span className="ms-16 text-gold" aria-hidden>
            ✦
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div
      className="marquee overflow-hidden bg-forest py-2 text-sm text-paper"
      role="region"
      aria-label="إعلان"
    >
      <p className="sr-only">{text}</p>
      <div className="marquee-track" aria-hidden>
        {group}
        {group}
      </div>
    </div>
  );
}
