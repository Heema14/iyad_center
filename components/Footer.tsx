import Link from "next/link";
import Image from "next/image";
import type { Settings } from "@/lib/types";

export default function Footer({ settings }: { settings: Settings }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center md:justify-between gap-3 px-4 py-6 text-sm text-muted">
        <div className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt={settings.storeName}
            width={512}
            height={512}
            className="h-12 w-12 object-contain"
          />
          <span>
            © {new Date().getFullYear()} {settings.storeName}
          </span>
        </div>
        <nav
          className="flex flex-wrap items-center justify-center gap-4"
          aria-label="روابط التذييل"
        >
          <Link href="/about" className="hover:text-ink">
            من نحن
          </Link>
          <Link href="/policy" className="hover:text-ink">
            سياسة التبديل
          </Link>
          <Link href="/faq" className="hover:text-ink">
            الأسئلة الشائعة
          </Link>
          <Link href="/contact" className="hover:text-ink">
            تواصل معنا
          </Link>
          <Link href="/admin" className="hover:text-ink">
            لوحة التحكم
          </Link>
        </nav>
      </div>
    </footer>
  );
}
