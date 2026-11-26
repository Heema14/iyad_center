"use client";

import { useState } from "react";
import Image from "next/image";
import {
  CloseIcon,
  FacebookIcon,
  HeartIcon,
  InstagramIcon,
  MenuIcon,
  WhatsAppIcon,
} from "./Icons";
import type { Settings } from "@/lib/types";
import { useFavorites } from "@/lib/favorites";

const links = [
  { href: "/", label: "الرئيسية" },
  { href: "/#categories", label: "التصنيفات" },
  { href: "/#products", label: "الموديلات" },
  { href: "/about", label: "من نحن" },
  { href: "/contact", label: "تواصل معنا" },
];

// hasOffers: يظهر رابط "العروض" فقط عندما يوجد عرض فعّال الآن
export default function Header({
  settings,
  hasOffers = false,
}: {
  settings: Settings;
  hasOffers?: boolean;
}) {
  const nav = hasOffers
    ? [
        ...links.slice(0, 3),
        { href: "/offers", label: "العروض" },
        ...links.slice(3),
      ]
    : links;
  const [open, setOpen] = useState(false);
  const { ids } = useFavorites();
  const social = [
    {
      href: `https://wa.me/${settings.whatsapp}`,
      label: "واتساب",
      Icon: WhatsAppIcon,
      show: !!settings.whatsapp,
    },
    {
      href: settings.facebook,
      label: "فيسبوك",
      Icon: FacebookIcon,
      show: !!settings.facebook,
    },
    {
      href: settings.instagram,
      label: "إنستغرام",
      Icon: InstagramIcon,
      show: !!settings.instagram,
    },
  ].filter((s) => s.show);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <a
          href="/"
          className="flex gap-3 h-14 items-center"
          aria-label={settings.storeName}
        >
          <Image
            src="/logo.png"
            alt={settings.storeName}
            width={512}
            height={512}
            priority
            className="h-14 w-14 object-contain"
          />
          <span className="font-display text-xl font-bold leading-none text-forest">
            {settings.storeName}
          </span>
        </a>

        <nav
          className="hidden items-center gap-6 text-sm md:flex"
          aria-label="التنقل"
        >
          {nav.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-muted transition hover:text-ink"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <a
            href="/favorites"
            aria-label={ids.length > 0 ? `المفضلة (${ids.length})` : "المفضلة"}
            className="relative grid h-9 w-9 place-items-center rounded-full text-forest transition hover:bg-forest hover:text-paper"
          >
            <HeartIcon filled={ids.length > 0} />
            {ids.length > 0 && (
              <span className="num absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] leading-none text-white">
                {ids.length}
              </span>
            )}
          </a>
          <div className="hidden items-center gap-1 md:flex">
            {social.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="grid h-9 w-9 place-items-center rounded-full text-forest transition hover:bg-forest hover:text-paper"
              >
                <Icon />
              </a>
            ))}
          </div>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full md:hidden"
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-paper md:hidden">
          <nav
            className="mx-auto flex max-w-6xl flex-col px-4 py-2"
            aria-label="القائمة"
          >
            {nav.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="border-b border-line py-3 text-base last:border-0"
              >
                {l.label}
              </a>
            ))}
            <div className="flex gap-2 py-3">
              {social.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid h-10 w-10 place-items-center rounded-full bg-forest text-paper"
                >
                  <Icon />
                </a>
              ))}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
