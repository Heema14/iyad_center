"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowIcon,
  CloseIcon,
  FacebookIcon,
  HeartIcon,
  InstagramIcon,
  MenuIcon,
  WhatsAppIcon,
} from "./Icons";
import type { Settings } from "@/lib/types";
import { useFavorites } from "@/lib/favorites";
import Link from "next/link";
import AnnouncementBar from "./AnnouncementBar";
import { ThemeToggle } from "./ThemeProvider";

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
  hasNew = false,
}: {
  settings: Settings;
  hasOffers?: boolean;
  hasNew?: boolean; // رابط «وصل حديثاً» يظهر فقط عند وجود موديلات مضافة حديثاً
}) {
  const extra = [
    ...(hasNew ? [{ href: "/new", label: "وصل حديثاً" }] : []),
    ...(hasOffers ? [{ href: "/offers", label: "العروض" }] : []),
  ];
  const nav = [...links.slice(0, 3), ...extra, ...links.slice(3)];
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
    <>
      <AnnouncementBar settings={settings} />
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link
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
            <span className="font-display text-[1em] sm:text-xl font-bold leading-none text-forest">
              {settings.storeName}
            </span>
          </Link>

          <nav
            className="hidden items-center gap-6 text-sm lg:flex"
            aria-label="التنقل"
          >
            {nav.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-muted transition hover:text-ink relative NavLinls"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link
              href="/favorites"
              aria-label={
                ids.length > 0 ? `المفضلة (${ids.length})` : "المفضلة"
              }
              className="relative grid h-9 w-9 place-items-center rounded-full text-forest transition hover:bg-forest hover:text-paper"
            >
              <HeartIcon filled={ids.length > 0} />
              {ids.length > 0 && (
                <span className="num absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] leading-none text-white">
                  {ids.length}
                </span>
              )}
            </Link>
            <div className="hidden items-center gap-1 md:flex">
              {social.map(({ href, label, Icon }) => (
                <Link
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="grid h-9 w-9 place-items-center rounded-full text-forest transition hover:bg-forest hover:text-paper"
                >
                  <Icon />
                </Link>
              ))}
            </div>
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full hover:bg-forest-soft cursor-pointer lg:hidden"
              aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>

        {open && (
          <div className="border-t border-line bg-paper lg:hidden">
            <nav
              className="mx-auto flex max-w-6xl flex-col px-4 py-2"
              aria-label="القائمة"
            >
              {nav.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="group border-b border-line py-3 text-base last:border-0 duration-100 rounded-md hover:bg-gold hover:text-paper"
                >
                  <div className="mr-2 group-hover:mr-6 flex items-center gap-1">
                    <ArrowIcon className="w-4 hidden group-hover:inline" />
                    <span>{l.label}</span>
                  </div>
                </Link>
              ))}
              <div className="flex gap-2 py-3">
                {social.map(({ href, label, Icon }) => (
                  <Link
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="grid h-10 w-10 place-items-center rounded-full duration-100 bg-forest text-paper hover:bg-gray-800"
                  >
                    <Icon />
                  </Link>
                ))}
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
