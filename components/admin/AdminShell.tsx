"use client";

import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/ThemeProvider";
import { useScrollLock } from "@/lib/useScrollLock";
import { IconClose, IconExternal, IconLogout, IconMenu } from "./AdminIcons";

export type NavItem = {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  count?: number;
  group: string;
};

const KEY = "iyad-admin-sidebar";

// هيكل لوحة التحكم: قائمة جانبية على اليمين (قابلة للطي، ودرج منزلق على الجوال) + شريط علوي
export default function AdminShell({
  items,
  active,
  onSelect,
  onLogout,
  storeName,
  children,
}: {
  items: NavItem[];
  active: string;
  onSelect: (id: string) => void;
  onLogout: () => void;
  storeName: string;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false); // سطح المكتب: أيقونات فقط
  const [open, setOpen] = useState(false); // الجوال: الدرج مفتوح
  useScrollLock(open);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(KEY) === "1");
    } catch {}
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toggleDesktop = () =>
    setCollapsed((v) => {
      try {
        localStorage.setItem(KEY, v ? "0" : "1");
      } catch {}
      return !v;
    });

  const groups = items.reduce<Record<string, NavItem[]>>((acc, it) => {
    (acc[it.group] ??= []).push(it);
    return acc;
  }, {});
  const current = items.find((i) => i.id === active);

  return (
    <div className="flex min-h-screen">
      {open && (
        <div
          aria-hidden
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        id="admin-sidebar"
        aria-label="القائمة الرئيسية"
        data-lenis-prevent
        data-collapsed={collapsed}
        className={`admin-side fixed inset-y-0 right-0 z-50 flex w-72 flex-col transition-[transform,width,visibility] duration-300 lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:translate-x-0 lg:visible ${
          collapsed ? "lg:w-19" : "lg:w-64"
        } ${open ? "translate-x-0 visible" : "max-lg:translate-x-full max-lg:invisible"}`}
      >
        <div className="admin-side-head">
          <span className="admin-logo" aria-hidden>
            {storeName.trim().charAt(0) || "س"}
          </span>
          <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
            <p className="truncate text-sm font-bold">لوحة التحكم</p>
            <p className="truncate text-xs opacity-70">{storeName}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="إغلاق القائمة"
            className="admin-side-btn lg:hidden"
          >
            <IconClose />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3">
          {Object.entries(groups).map(([group, list]) => (
            <div key={group} className="mb-4">
              <p className={`admin-group ${collapsed ? "lg:hidden" : ""}`}>
                {group}
              </p>
              {collapsed && <hr className="admin-sep hidden lg:block" />}
              <ul className="grid gap-1">
                {list.map((it) => {
                  const Icon = it.icon;
                  const on = it.id === active;
                  return (
                    <li key={it.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(it.id);
                          setOpen(false);
                        }}
                        aria-current={on ? "page" : undefined}
                        title={it.label}
                        className="admin-nav-item"
                      >
                        <Icon className="h-5 w-5 shrink-0" />
                        <span
                          className={`flex-1 truncate text-start ${collapsed ? "lg:sr-only" : ""}`}
                        >
                          {it.label}
                        </span>
                        {it.count !== undefined && (
                          <span
                            className={`num admin-count ${collapsed ? "lg:hidden" : ""}`}
                          >
                            {it.count}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="admin-side-foot">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-nav-item"
            title="عرض الموقع"
          >
            <IconExternal className="h-5 w-5 shrink-0" />
            <span
              className={`flex-1 truncate ${collapsed ? "lg:sr-only" : ""}`}
            >
              عرض الموقع
            </span>
          </a>
          <button
            type="button"
            onClick={onLogout}
            className="admin-nav-item admin-logout"
            title="تسجيل الخروج"
          >
            <IconLogout className="h-5 w-5 shrink-0" />
            <span
              className={`flex-1 truncate text-start ${collapsed ? "lg:sr-only" : ""}`}
            >
              تسجيل الخروج
            </span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur md:px-6">
          <button
            type="button"
            onClick={() =>
              window.matchMedia("(min-width: 1024px)").matches
                ? toggleDesktop()
                : setOpen(true)
            }
            aria-label={collapsed ? "إظهار القائمة" : "إخفاء القائمة"}
            aria-controls="admin-sidebar"
            aria-expanded={open || !collapsed}
            className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-line bg-white text-forest transition hover:border-forest"
          >
            <IconMenu />
          </button>
          <h1 className="min-w-0 flex-1 truncate font-display text-lg font-bold text-forest">
            {current?.label ?? "لوحة التحكم"}
          </h1>
          <ThemeToggle />
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}
