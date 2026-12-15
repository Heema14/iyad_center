"use client";

import { useCallback, useEffect, useState } from "react";
import { SEASONS } from "@/lib/types";
import { gazaDate, isLive } from "@/lib/offers";
import { ADMIN_IDLE_TIMEOUT_MS } from "@/lib/session";
import { fgOf, hexOf, PRESETS } from "@/lib/slideColor";
import Spinner from "@/components/Spinner";
import { useScrollLock } from "@/lib/useScrollLock";
import { clearDraft, hasDraft, useFormDraft } from "@/lib/useFormDraft";
import DraftControls from "@/components/DraftControls";
import type {
  ActivityLog,
  Suggestion,
  Branch,
  Category,
  Offer,
  DB,
  Product,
  ProductColor,
  Settings,
  Slide,
  SlideTheme,
} from "@/lib/types";
import BranchMap from "@/components/BranchMap";
import { ThemeToggle } from "@/components/ThemeProvider";
import AdminShell, { type NavItem } from "@/components/admin/AdminShell";
import StatsTab from "@/components/admin/StatsTab";
import {
  IconAccount,
  IconBranches,
  IconCategories,
  IconLog,
  IconOffers,
  IconProducts,
  IconSettings,
  IconMail,
  IconSlides,
  IconStats,
} from "@/components/admin/AdminIcons";

type Tab =
  | "stats"
  | "products"
  | "categories"
  | "slides"
  | "branches"
  | "offers"
  | "suggestions"
  | "settings"
  | "account"
  | "log";
type Editing =
  | { kind: "products"; item: Product | null }
  | { kind: "categories"; item: Category | null }
  | { kind: "slides"; item: Slide | null }
  | { kind: "branches"; item: Branch | null }
  | { kind: "offers"; item: Offer | null }
  | null;

type ProductDraftForm = {
  name: string;
  categoryId: string;
  season: Product["season"];
  inv: Record<string, string>;
  colors: ProductColor[];
  price: string;
  oldPrice: string;
  sizes: string;
  description: string;
  image: string;
  isNew: boolean;
};

function isProductDraftForm(value: unknown): value is ProductDraftForm {
  if (!value || typeof value !== "object") return false;
  const form = value as Partial<ProductDraftForm>;
  return (
    typeof form.name === "string" &&
    typeof form.categoryId === "string" &&
    typeof form.season === "string" &&
    typeof form.inv === "object" &&
    form.inv !== null &&
    Object.values(form.inv).every((quantity) => typeof quantity === "string") &&
    Array.isArray(form.colors) &&
    form.colors.every(
      (color) =>
        color &&
        typeof color.name === "string" &&
        typeof color.hex === "string" &&
        typeof color.image === "string",
    ) &&
    typeof form.price === "string" &&
    typeof form.oldPrice === "string" &&
    typeof form.sizes === "string" &&
    typeof form.description === "string" &&
    typeof form.image === "string" &&
    typeof form.isNew === "boolean"
  );
}

async function api<T = unknown>(method: string, url: string, body?: unknown) {
  try {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok)
      return { ok: false as const, error: (data.error as string) || "حدث خطأ" };
    return { ok: true as const, data: data as T };
  } catch {
    return { ok: false as const, error: "تعذّر الاتصال بالخادم" };
  }
}

type CsvValue = string | number | boolean | null | undefined;

function downloadCsv(filename: string, rows: CsvValue[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((value) => {
          let text = String(value ?? "");
          if (/^[=+@\-\t\r]/.test(text)) text = `'${text}`;
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(","),
    )
    .join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// تصغير الصورة في المتصفح قبل رفعها (أسرع وأوفر في المساحة)
function resizeImage(file: File, maxSide = 1000): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("تعذّر معالجة الصورة"))),
        "image/jpeg",
        0.82,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("تعذّر قراءة الصورة"));
    };
    img.src = url;
  });
}

// تصغير الصورة ثم رفعها إلى Storage، ويرجع رابطها العام.
// نستعمل XMLHttpRequest بدل fetch لأن fetch لا يعطي نسبة تقدم الرفع
async function uploadPhoto(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const blob = await resizeImage(file);
  const body = new FormData();
  body.append("file", blob, "image.jpg");
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new Error("تعذّر الاتصال بالخادم"));
    xhr.onload = () => {
      let data: { url?: string; error?: string } = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && data.url) resolve(data.url);
      else reject(new Error(data.error || "تعذّر رفع الصورة"));
    };
    xhr.send(body);
  });
}

const input =
  "w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm outline-none focus:border-forest";
const btnPrimary =
  "rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink disabled:opacity-50";
const btnGhost =
  "rounded-xl border border-line bg-white px-4 py-2 text-sm transition hover:border-forest";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      {children}
    </label>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [db, setDb] = useState<DB | null>(null);
  const [tab, setTab] = useState<Tab>("stats");
  const [unread, setUnread] = useState(0); // اقتراحات جديدة لم تُقرأ بعد (شارة في القائمة)
  const [editing, setEditing] = useState<Editing>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  const notify = useCallback((m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 3000);
  }, []);

  const load = useCallback(async () => {
    const r = await api<DB>("GET", "/api/admin/data");
    if (r.ok) {
      setDb(r.data);
      setAuthed(true);
      // شارة الاقتراحات غير المقروءة في القائمة (بصمت: إذا فشل الطلب ما يهمنا هنا)
      api<Suggestion[]>("GET", "/api/admin/suggestions").then((s) => {
        if (s.ok) setUnread(s.data.filter((x) => !x.isRead).length);
      });
    } else {
      setAuthed(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!authed) return;

    const refreshEvery = 60_000;
    let lastActivity = Date.now();
    let lastRefresh = Date.now();
    let refreshing = false;
    let expired = false;
    let idleTimer = 0;

    const expireSession = () => {
      if (expired) return;
      expired = true;
      window.clearTimeout(idleTimer);
      void fetch("/api/auth", { method: "DELETE" }).catch(() => {});
      setAuthed(false);
      setDb(null);
    };

    const scheduleExpiry = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(
        expireSession,
        Math.max(0, lastActivity + ADMIN_IDLE_TIMEOUT_MS - Date.now()),
      );
    };

    const onActivity = () => {
      lastActivity = Date.now();
      scheduleExpiry();

      if (refreshing || lastActivity - lastRefresh < refreshEvery) return;
      refreshing = true;
      void fetch("/api/auth", { method: "PATCH" })
        .then((res) => {
          if (res.status === 401) expireSession();
          else if (res.ok) lastRefresh = Date.now();
        })
        .catch(() => {})
        .finally(() => {
          refreshing = false;
        });
    };

    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastActivity >= ADMIN_IDLE_TIMEOUT_MS) expireSession();
      else onActivity();
    };

    const activityEvents = [
      "pointerdown",
      "pointermove",
      "keydown",
      "wheel",
      "touchstart",
      "touchmove",
      "scroll",
    ] as const;
    activityEvents.forEach((event) =>
      window.addEventListener(event, onActivity, { passive: true }),
    );
    document.addEventListener("visibilitychange", onVisibility);
    scheduleExpiry();

    return () => {
      window.clearTimeout(idleTimer);
      activityEvents.forEach((event) =>
        window.removeEventListener(event, onActivity),
      );
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [authed]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    if (loggingIn) return;
    setLoginError("");
    setLoggingIn(true);
    const r = await api("POST", "/api/auth", { password });
    if (!r.ok) {
      setLoggingIn(false);
      return setLoginError(r.error);
    }
    setPassword("");
    await load(); // نُبقي حالة التحميل حتى تصل البيانات
    setLoggingIn(false);
  }

  async function logout() {
    await api("DELETE", "/api/auth");
    setAuthed(false);
    setDb(null);
  }

  async function remove(
    kind: "products" | "categories" | "slides" | "branches" | "offers",
    id: string,
  ) {
    if (deletingId) return;
    setDeletingId(id);
    const r = await api("DELETE", `/api/admin/${kind}/${id}`);
    setDeletingId(null);
    setConfirmId(null);
    if (!r.ok) return notify(r.error);
    clearDraft(kind, id); // مسودة هذا العنصر لم تعد لها فائدة
    notify("تم الحذف");
    load();
  }

  if (authed === null) {
    return (
      <p role="status" className="grid min-h-screen place-items-center text-muted">
        <span className="flex items-center gap-3">
          <Spinner className="h-5 w-5" /> جاري التحميل...
        </span>
      </p>
    );
  }

  if (!authed || !db) {
    return (
      <main className="relative grid min-h-screen place-items-center px-4">
        <div className="absolute left-4 top-4"><ThemeToggle showLabel /></div>
        <form
          onSubmit={login}
          className="w-full max-w-sm rounded-2xl border border-line bg-white p-6"
        >
          <h1 className="font-display text-2xl font-bold text-forest">
            لوحة التحكم
          </h1>
          <p className="mt-1 text-sm text-muted">سنتر اياد ابو غالي</p>
          <div className="mt-6">
            <Field label="كلمة المرور">
              <input
                id="password"
                type="password"
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={input}
              />
            </Field>
          </div>
          {loginError && (
            <p className="mt-3 text-sm text-red-700">{loginError}</p>
          )}
          <button
            type="submit"
            disabled={loggingIn || !password}
            className={`${btnPrimary} mt-5 w-full`}
          >
            {loggingIn ? (
              <>
                <Spinner /> جاري الدخول...
              </>
            ) : (
              "دخول"
            )}
          </button>
          <a
            href="/"
            className="mt-4 block text-center text-sm text-muted hover:text-ink"
          >
            العودة للموقع
          </a>
        </form>
      </main>
    );
  }

  const catName = (id: string) =>
    db.categories.find((c) => c.id === id)?.name ?? "—";

  const exportProducts = () => {
    const date = new Date().toISOString().slice(0, 10);
    downloadCsv(`products-${date}.csv`, [
      [
        "رقم الموديل",
        "اسم الموديل",
        "التصنيف",
        "السعر (شيكل)",
        "السعر السابق",
        "المقاسات",
        "الموسم",
        "الألوان (الاسم | الرمز | الصورة)",
        "صورة الموديل",
        "جديد",
        "الوصف",
      ],
      ...db.products.map((p) => [
        p.id,
        p.name,
        catName(p.categoryId),
        p.price,
        p.oldPrice ?? "",
        p.sizes.join(" / "),
        SEASONS.find((s) => s.id === p.season)?.label ?? p.season,
        p.colors
          .map((c) => [c.name, c.hex, c.image].join(" | "))
          .join("; "),
        p.image,
        p.isNew ? "نعم" : "لا",
        p.description,
      ]),
    ]);
  };

  const exportInventory = () => {
    const date = new Date().toISOString().slice(0, 10);
    const rows: CsvValue[][] = [
      [
        "رقم الموديل",
        "اسم الموديل",
        "التصنيف",
        "الفرع",
        "المقاس",
        "الكمية",
        "حالة التتبع",
      ],
    ];
    for (const p of db.products) {
      for (const branch of db.branches) {
        for (const size of p.sizes) {
          const record = p.inventory.find(
            (row) => row.branchId === branch.id && row.size === size,
          );
          const tracked = p.inventory.length > 0;
          rows.push([
            p.id,
            p.name,
            catName(p.categoryId),
            branch.name,
            size,
            tracked ? (record?.quantity ?? 0) : "",
            tracked ? "متتبع" : "غير متتبع",
          ]);
        }
      }
    }
    downloadCsv(`inventory-${date}.csv`, rows);
  };

  const nav: (NavItem & { id: Tab })[] = [
    { id: "stats", label: "الإحصائيات", icon: IconStats, group: "الرئيسية" },
    { id: "products", label: "الموديلات", icon: IconProducts, count: db.products.length, group: "المتجر" },
    { id: "categories", label: "التصنيفات", icon: IconCategories, count: db.categories.length, group: "المتجر" },
    { id: "slides", label: "السلايدر", icon: IconSlides, count: db.slides.length, group: "المتجر" },
    { id: "branches", label: "الفروع", icon: IconBranches, count: db.branches.length, group: "المتجر" },
    { id: "offers", label: "العروض", icon: IconOffers, count: db.offers.length, group: "المتجر" },
    { id: "suggestions", label: "الاقتراحات", icon: IconMail, count: unread || undefined, group: "التواصل" },
    { id: "settings", label: "إعدادات المحل", icon: IconSettings, group: "النظام" },
    { id: "account", label: "الحساب", icon: IconAccount, group: "النظام" },
    { id: "log", label: "السجل", icon: IconLog, group: "النظام" },
  ];

  const DeleteBtn = ({
    kind,
    id,
  }: {
    kind: "products" | "categories" | "slides" | "branches" | "offers";
    id: string;
  }) =>
    confirmId === id ? (
      <span className="flex gap-1">
        <button
          type="button"
          onClick={() => remove(kind, id)}
          disabled={deletingId === id}
          className="rounded-lg bg-red-700 px-3 py-1.5 text-xs text-white disabled:opacity-60"
        >
          {deletingId === id ? (
            <>
              <Spinner /> جاري الحذف...
            </>
          ) : (
            "تأكيد الحذف"
          )}
        </button>
        <button
          type="button"
          onClick={() => setConfirmId(null)}
          disabled={deletingId === id}
          className="rounded-lg border border-line px-3 py-1.5 text-xs disabled:opacity-60"
        >
          إلغاء
        </button>
      </span>
    ) : (
      <button
        type="button"
        onClick={() => setConfirmId(id)}
        className="rounded-lg border border-line px-3 py-1.5 text-xs text-red-700 hover:border-red-700"
      >
        حذف
      </button>
    );

  return (
    <>
      <AdminShell
        items={nav}
        active={tab}
        onSelect={(id) => setTab(id as Tab)}
        onLogout={logout}
        storeName={db.settings.storeName}
      >
        {tab === "stats" && (
          <StatsTab
            db={db}
            onOpenProduct={(p) => setEditing({ kind: "products", item: p })}
            onGo={(t) => setTab(t as Tab)}
          />
        )}

        {tab === "products" && (
          <section className="mt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">الموديلات</h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`${btnGhost} cursor-pointer`}
                  onClick={exportProducts}
                >
                  تنزيل المنتجات CSV
                </button>
                <button
                  type="button"
                  className={`${btnGhost} cursor-pointer`}
                  onClick={exportInventory}
                >
                  تنزيل المخزون CSV
                </button>
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() => setEditing({ kind: "products", item: null })}
                >
                  + موديل جديد
                </button>
              </div>
            </div>
            {hasDraft("products") && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold bg-gold/15 px-4 py-3 text-sm">
                <span>لديك مسودة موديل جديد غير مكتملة.</span>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => setEditing({ kind: "products", item: null })}
                >
                  متابعة المسودة
                </button>
              </div>
            )}
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {db.products.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center gap-3 p-3"
                >
                  <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-forest-soft">
                    {p.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="num text-xs text-muted">
                      {catName(p.categoryId)} · {p.price} ₪
                      {p.oldPrice ? ` (كان ${p.oldPrice})` : ""}
                      {p.isNew ? " · جديد" : ""}
                      {hasDraft("products", p.id) && (
                        <span className="ms-2 rounded-full bg-gold/30 px-2 py-0.5 text-[11px] text-ink">
                          مسودة تعديل
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => setEditing({ kind: "products", item: p })}
                    >
                      تعديل
                    </button>
                    <DeleteBtn kind="products" id={p.id} />
                  </div>
                </li>
              ))}
              {db.products.length === 0 && (
                <li className="p-6 text-center text-muted">
                  ما في موديلات بعد.
                </li>
              )}
            </ul>
          </section>
        )}

        {tab === "categories" && (
          <section className="mt-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">التصنيفات</h2>
              <button
                type="button"
                className={btnPrimary}
                onClick={() => setEditing({ kind: "categories", item: null })}
              >
                + تصنيف جديد
              </button>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {db.categories.map((c) => (
                <li key={c.id} className="flex items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{c.name}</p>
                    <p className="num text-xs text-muted">
                      {db.products.filter((p) => p.categoryId === c.id).length}{" "}
                      موديل
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() =>
                        setEditing({ kind: "categories", item: c })
                      }
                    >
                      تعديل
                    </button>
                    <DeleteBtn kind="categories" id={c.id} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        {tab === "slides" && (
          <section className="mt-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                شرائح السلايدر (العروض والأحداث)
              </h2>
              <button
                type="button"
                className={btnPrimary}
                onClick={() => setEditing({ kind: "slides", item: null })}
              >
                + شريحة جديدة
              </button>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {db.slides.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center gap-3 p-3"
                >
                  <span
                    aria-hidden
                    style={{ backgroundColor: hexOf(s.theme) }}
                    className="h-10 w-10 shrink-0 rounded-lg border border-line"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.title}</p>
                    <p className="truncate text-xs text-muted">{s.tag}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => setEditing({ kind: "slides", item: s })}
                    >
                      تعديل
                    </button>
                    <DeleteBtn kind="slides" id={s.id} />
                  </div>
                </li>
              ))}
              {db.slides.length === 0 && (
                <li className="p-6 text-center text-muted">
                  ما في شرائح. السلايدر مخفي.
                </li>
              )}
            </ul>
          </section>
        )}

        {tab === "branches" && (
          <section className="mt-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">فروع المحل</h2>
              <button
                type="button"
                className={btnPrimary}
                onClick={() => setEditing({ kind: "branches", item: null })}
              >
                + فرع جديد
              </button>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {db.branches.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center gap-3 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{b.name}</p>
                    <p className="truncate text-xs text-muted">
                      {b.details}
                      {b.lat === null && " · بدون موقع على الخريطة"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className={btnGhost}
                      onClick={() => setEditing({ kind: "branches", item: b })}
                    >
                      تعديل
                    </button>
                    <DeleteBtn kind="branches" id={b.id} />
                  </div>
                </li>
              ))}
              {db.branches.length === 0 && (
                <li className="p-6 text-center text-muted">ما في فروع.</li>
              )}
            </ul>
          </section>
        )}

        {tab === "offers" && (
          <section className="mt-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold">العروض والخصومات</h2>
              <button
                type="button"
                className={btnPrimary}
                onClick={() => setEditing({ kind: "offers", item: null })}
              >
                + عرض جديد
              </button>
            </div>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {db.offers.map((o) => {
                const now = Date.now();
                const status = !o.active
                  ? "متوقف"
                  : o.endsAt <= now
                    ? "منتهٍ"
                    : o.startsAt > now
                      ? "لم يبدأ"
                      : "فعّال";
                return (
                  <li
                    key={o.id}
                    className="flex flex-wrap items-center gap-3 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {o.title}{" "}
                        <span className="num text-sm text-forest">
                          · خصم {o.discount}%
                        </span>
                      </p>
                      <p className="num truncate text-xs text-muted">
                        {gazaDate(o.startsAt)} ← {gazaDate(o.endsAt)} ·{" "}
                        {o.productIds.length} موديل
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs ${
                        isLive(o, now)
                          ? "bg-forest-soft text-forest"
                          : "bg-paper text-muted"
                      }`}
                    >
                      {status}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={btnGhost}
                        onClick={() => setEditing({ kind: "offers", item: o })}
                      >
                        تعديل
                      </button>
                      <DeleteBtn kind="offers" id={o.id} />
                    </div>
                  </li>
                );
              })}
              {db.offers.length === 0 && (
                <li className="p-6 text-center text-muted">ما في عروض.</li>
              )}
            </ul>
          </section>
        )}

        {tab === "suggestions" && <SuggestionsTab onUnread={setUnread} />}
        {tab === "log" && <LogTab />}

        {tab === "account" && (
          <AccountForm onDone={() => notify("تم تغيير كلمة المرور")} />
        )}

        {tab === "settings" && (
          <SettingsForm
            initial={db.settings}
            onSaved={() => {
              notify("تم حفظ الإعدادات");
              load();
            }}
          />
        )}
      </AdminShell>

      {editing && (
        <Modal onClose={() => setEditing(null)}>
          {editing.kind === "products" && (
            <ProductForm
              key={editing.item?.id ?? "new-product"}
              item={editing.item}
              categories={db.categories}
              branches={db.branches}
              onDone={() => {
                setEditing(null);
                notify("تم الحفظ");
                load();
              }}
            />
          )}
          {editing.kind === "categories" && (
            <CategoryForm
              item={editing.item}
              onDone={() => {
                setEditing(null);
                notify("تم الحفظ");
                load();
              }}
            />
          )}
          {editing.kind === "offers" && (
            <OfferForm
              item={editing.item}
              products={db.products}
              onDone={() => {
                setEditing(null);
                notify("تم الحفظ");
                load();
              }}
            />
          )}
          {editing.kind === "branches" && (
            <BranchForm
              item={editing.item}
              onDone={() => {
                setEditing(null);
                notify("تم الحفظ");
                load();
              }}
            />
          )}
          {editing.kind === "slides" && (
            <SlideForm
              item={editing.item}
              onDone={() => {
                setEditing(null);
                notify("تم الحفظ");
                load();
              }}
            />
          )}
        </Modal>
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-2.5 text-sm text-paper shadow-lg"
        >
          {toast}
        </div>
      )}
    </>
  );
}

function Modal({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  useScrollLock(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-end bg-ink/50 sm:place-items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        data-lenis-prevent
        className="modal-scroll max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

function FormShell({
  title,
  error,
  saving,
  onSubmit,
  children,
}: {
  title: string;
  error: string;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  children: React.ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <h2 className="font-display text-xl font-bold text-forest">{title}</h2>
      {children}
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={saving} className={btnPrimary}>
        {saving ? (
          <>
            <Spinner /> جاري الحفظ...
          </>
        ) : (
          "حفظ"
        )}
      </button>
    </form>
  );
}

function ProductForm({
  item,
  categories,
  branches,
  onDone,
}: {
  item: Product | null;
  categories: Category[];
  branches: Branch[];
  onDone: () => void;
}) {
  const [f, setF] = useState({
    name: item?.name ?? "",
    categoryId: item?.categoryId ?? categories[0]?.id ?? "",
    season: item?.season ?? "all",
    // مخزون كل خانة (فرع|مقاس) كنص حتى تقبل الخانة الفارغة (= غير مسجّل)
    inv: Object.fromEntries(
      (item?.inventory ?? []).map((r) => [
        `${r.branchId}|${r.size}`,
        String(r.quantity),
      ]),
    ) as Record<string, string>,
    colors: (item?.colors ?? []) as ProductColor[],
    price: item ? String(item.price) : "",
    oldPrice: item?.oldPrice ? String(item.oldPrice) : "",
    sizes: item?.sizes.join(", ") ?? "",
    description: item?.description ?? "",
    image: item?.image ?? "",
    isNew: item?.isNew ?? true,
  });
  const draft = useFormDraft<ProductDraftForm>({
    kind: "products",
    id: item?.id,
    value: f,
    setValue: setF,
    validate: isProductDraftForm,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  // قائمة المقاسات الحالية مستخرجة من حقل النص، لنعرض زراً لكل مقاس
  const sizeList = f.sizes
    .split(/[,،\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((s) => ({ ...s, [k]: v }));

  // يرفع صورة ويرجع رابطها (أو يعرض الخطأ). تستعمله الصورة الرئيسية وصور الألوان
  async function upload(file?: File): Promise<string | null> {
    if (!file) return null;
    setError("");
    setUploading(true);
    setProgress(0);
    try {
      return await uploadPhoto(file, setProgress);
    } catch (e) {
      setError((e as Error).message);
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function pickFile(file?: File) {
    const url = await upload(file);
    if (url) set("image", url);
  }

  const setColor = (i: number, patch: Partial<ProductColor>) =>
    set(
      "colors",
      f.colors.map((c, j) => (j === i ? { ...c, ...patch } : c)),
    );

  async function pickColorFile(i: number, file?: File) {
    const url = await upload(file);
    if (url) setColor(i, { image: url });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    // المخزون: صف لكل خانة غير فارغة في الجدول
    const inventory = branches.flatMap((b) =>
      sizeList
        .filter((sz) => (f.inv[`${b.id}|${sz}`] ?? "") !== "")
        .map((sz) => ({
          branchId: b.id,
          size: sz,
          quantity: Number(f.inv[`${b.id}|${sz}`]),
        })),
    );
    const { inv: _inv, ...rest } = f;
    const body = { ...rest, inventory };
    const r = item
      ? await api("PUT", `/api/admin/products/${item.id}`, body)
      : await api("POST", "/api/admin/products", body);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    draft.clear();
    onDone();
  }

  return (
    <FormShell
      title={item ? "تعديل موديل" : "موديل جديد"}
      error={error}
      saving={saving || uploading}
      onSubmit={submit}
    >
      <Field label="اسم الموديل">
        <input
          id="p-name"
          className={input}
          value={f.name}
          onChange={(e) => set("name", e.target.value)}
          required
        />
      </Field>
      <Field label="التصنيف">
        <select
          id="p-cat"
          className={input}
          value={f.categoryId}
          onChange={(e) => set("categoryId", e.target.value)}
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="الموسم">
        <select
          id="p-season"
          className={input}
          value={f.season}
          onChange={(e) => set("season", e.target.value as Product["season"])}
        >
          {SEASONS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="السعر (₪)">
          <input
            id="p-price"
            type="number"
            min={0}
            step="0.01"
            className={`${input} num`}
            value={f.price}
            onChange={(e) => set("price", e.target.value)}
            required
          />
        </Field>
        <Field label="السعر قبل الخصم (اختياري)">
          <input
            id="p-old"
            type="number"
            min={0}
            step="0.01"
            className={`${input} num`}
            value={f.oldPrice}
            onChange={(e) => set("oldPrice", e.target.value)}
          />
        </Field>
      </div>
      <Field label="المقاسات (افصل بفاصلة)">
        <input
          id="p-sizes"
          className={input}
          value={f.sizes}
          onChange={(e) => set("sizes", e.target.value)}
          placeholder="S, M, L, XL"
        />
      </Field>
      {sizeList.length > 0 && (
        <div className="grid gap-2">
          <span className="text-sm font-medium">المخزون لكل فرع</span>
          {branches.length === 0 ? (
            <p className="text-xs text-muted">
              أضف فروعاً من تبويب «الفروع» أولاً لتسجيل المخزون.
            </p>
          ) : (
            <>
              <p className="text-xs text-muted">
                اكتب الكمية في كل فرع. اكتب 0 للمقاس النافد. إذا تركت كل الخانات
                فارغة لا يُتتبَّع مخزون الموديل ويظهر متوفراً. بعد تسجيل أي
                كمية، الخانة الفارغة تُحسب 0. الكمية الكلية 2 أو أقل تظهر
                للزبونة «آخر قطع».
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-max text-sm">
                  <thead>
                    <tr className="text-xs text-muted">
                      <th className="p-1 text-start font-normal">المقاس</th>
                      {branches.map((b) => (
                        <th key={b.id} className="p-1 font-normal">
                          {b.name}
                        </th>
                      ))}
                      <th className="p-1 font-normal">المجموع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sizeList.map((sz) => {
                      const total = branches.reduce(
                        (n, b) => n + (Number(f.inv[`${b.id}|${sz}`]) || 0),
                        0,
                      );
                      return (
                        <tr key={sz}>
                          <td className="num p-1 font-medium">{sz}</td>
                          {branches.map((b) => {
                            const k = `${b.id}|${sz}`;
                            return (
                              <td key={b.id} className="p-1">
                                <input
                                  id={`p-inv-${b.id}-${sz}`}
                                  type="number"
                                  min={0}
                                  max={999}
                                  inputMode="numeric"
                                  aria-label={`${b.name} - المقاس ${sz}`}
                                  value={f.inv[k] ?? ""}
                                  onChange={(e) =>
                                    set("inv", {
                                      ...f.inv,
                                      [k]: e.target.value,
                                    })
                                  }
                                  className={`${input} num w-20 text-center ${f.inv[k] === "0" ? "border-red-700 bg-red-50" : ""}`}
                                />
                              </td>
                            );
                          })}
                          <td className="num p-1 text-center text-muted">
                            {total}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
      <Field label="وصف قصير">
        <textarea
          id="p-desc"
          rows={2}
          className={input}
          value={f.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>

      <div className="grid gap-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">الألوان (اختياري)</span>
          <button
            type="button"
            className="text-sm text-forest underline"
            disabled={f.colors.length >= 12}
            onClick={() =>
              set("colors", [
                ...f.colors,
                { name: "", hex: "#14403b", image: "" },
              ])
            }
          >
            + إضافة لون
          </button>
        </div>
        {f.colors.map((c, i) => (
          <div key={i} className="grid gap-2 rounded-xl border border-line p-3">
            <div className="flex items-center gap-2">
              <input
                id={`c-hex-${i}`}
                type="color"
                aria-label="نقطة اللون"
                value={c.hex}
                onChange={(e) => setColor(i, { hex: e.target.value })}
                className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-white p-1"
              />
              <input
                id={`c-name-${i}`}
                className={input}
                placeholder="اسم اللون: أسود، بيج، زيتي..."
                value={c.name}
                onChange={(e) => setColor(i, { name: e.target.value })}
              />
              <button
                type="button"
                className="shrink-0 text-xs text-red-700 underline"
                onClick={() =>
                  set(
                    "colors",
                    f.colors.filter((_, j) => j !== i),
                  )
                }
              >
                حذف
              </button>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-forest-soft">
                {c.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="grid min-w-0 flex-1 gap-1">
                <input
                  id={`c-file-${i}`}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => pickColorFile(i, e.target.files?.[0])}
                  className="text-xs"
                />
                {c.image && (
                  <button
                    type="button"
                    className="w-fit text-xs text-red-700 underline"
                    onClick={() => setColor(i, { image: "" })}
                  >
                    إزالة صورة هذا اللون
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
        <p className="text-xs text-muted">
          صوّر الموديل بكل لون بنفس الزاوية والخلفية، وارفع صورة لكل لون. اللون
          بدون صورة يظهر كنقطة فقط.
        </p>
      </div>

      <div className="grid gap-2">
        <span className="text-xs text-muted">الصورة</span>
        <div className="flex items-center gap-3">
          <div className="h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-forest-soft">
            {f.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={f.image}
                alt=""
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="grid min-w-0 flex-1 gap-2">
            <input
              id="p-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => pickFile(e.target.files?.[0])}
              className="text-xs"
            />
            <input
              id="p-img-url"
              className={input}
              placeholder="أو الصق رابط صورة https://..."
              value={f.image}
              onChange={(e) => set("image", e.target.value)}
            />
            {uploading && (
              <div role="status" className="grid gap-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-forest-soft">
                  <div
                    className="h-full bg-forest transition-[width] duration-150"
                    style={{ width: `${Math.max(progress, 5)}%` }}
                  />
                </div>
                <p className="num text-xs text-muted">
                  جاري رفع الصورة... {progress > 0 ? `${progress}%` : ""}
                </p>
              </div>
            )}
            {f.image && (
              <button
                type="button"
                className="w-fit text-xs text-red-700 underline"
                onClick={() => set("image", "")}
              >
                إزالة الصورة
              </button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted">
          بدون صورة بتظهر رسمة بديلة بلون هادئ.
        </p>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          id="p-new"
          type="checkbox"
          checked={f.isNew}
          onChange={(e) => set("isNew", e.target.checked)}
        />
        علامة «جديد» على البطاقة
      </label>
      <DraftControls draft={draft} onClose={onDone} disabled={saving || uploading} />
    </FormShell>
  );
}

function CategoryForm({
  item,
  onDone,
}: {
  item: Category | null;
  onDone: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const r = item
      ? await api("PUT", `/api/admin/categories/${item.id}`, { name })
      : await api("POST", "/api/admin/categories", { name });
    setSaving(false);
    if (!r.ok) return setError(r.error);
    onDone();
  }

  return (
    <FormShell
      title={item ? "تعديل تصنيف" : "تصنيف جديد"}
      error={error}
      saving={saving}
      onSubmit={submit}
    >
      <Field label="اسم التصنيف">
        <input
          id="c-name"
          className={input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />
      </Field>
    </FormShell>
  );
}

function SlideForm({
  item,
  onDone,
}: {
  item: Slide | null;
  onDone: () => void;
}) {
  const [f, setF] = useState({
    tag: item?.tag ?? "",
    title: item?.title ?? "",
    subtitle: item?.subtitle ?? "",
    cta: item?.cta ?? "تصفّح الموديلات",
    target: item?.target ?? "#products",
    theme: (item?.theme ?? "forest") as SlideTheme,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const draft = useFormDraft({ kind: "slides", id: item?.id, value: f, setValue: setF });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((s) => ({ ...s, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const r = item
      ? await api("PUT", `/api/admin/slides/${item.id}`, f)
      : await api("POST", "/api/admin/slides", f);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    draft.clear();
    onDone();
  }

  return (
    <FormShell
      title={item ? "تعديل شريحة" : "شريحة جديدة"}
      error={error}
      saving={saving}
      onSubmit={submit}
    >
      <Field label="وسم صغير (مثل: وصل حديثاً)">
        <input
          id="s-tag"
          className={input}
          value={f.tag}
          onChange={(e) => set("tag", e.target.value)}
        />
      </Field>
      <Field label="العنوان">
        <input
          id="s-title"
          className={input}
          value={f.title}
          onChange={(e) => set("title", e.target.value)}
          required
        />
      </Field>
      <Field label="سطر توضيحي">
        <textarea
          id="s-sub"
          rows={2}
          className={input}
          value={f.subtitle}
          onChange={(e) => set("subtitle", e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="نص الزر">
          <input
            id="s-cta"
            className={input}
            value={f.cta}
            onChange={(e) => set("cta", e.target.value)}
          />
        </Field>
        <Field label="وجهة الزر">
          <input
            id="s-target"
            dir="ltr"
            className={input}
            value={f.target}
            onChange={(e) => set("target", e.target.value)}
          />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">لون الشريحة</legend>
        <div className="flex flex-wrap items-center gap-2.5">
          {PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              title={p.name}
              aria-label={p.name}
              aria-pressed={hexOf(f.theme) === hexOf(p.value)}
              onClick={() => set("theme", p.value)}
              style={{ backgroundColor: hexOf(p.value) }}
              className={`h-9 w-9 cursor-pointer rounded-full border-2 border-white outline-1 transition ${
                hexOf(f.theme) === hexOf(p.value)
                  ? "outline-2 outline-forest ring-2 ring-forest/30"
                  : "outline-line hover:outline-forest"
              }`}
            />
          ))}
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs">
            لون آخر
            <input
              id="s-theme"
              type="color"
              value={hexOf(f.theme)}
              onChange={(e) => set("theme", e.target.value)}
              className="h-6 w-8 cursor-pointer border-0 bg-transparent p-0"
            />
          </label>
        </div>
        <div
          aria-hidden
          style={{ backgroundColor: hexOf(f.theme), color: fgOf(f.theme) }}
          className="mt-3 rounded-xl px-4 py-3 text-sm"
        >
          <b>{f.title || "عنوان الشريحة"}</b> · هكذا تظهر الكتابة فوق هذا اللون
        </div>
      </fieldset>
      <DraftControls draft={draft} onClose={onDone} disabled={saving} />
    </FormShell>
  );
}

function OfferForm({
  item,
  products,
  onDone,
}: {
  item: Offer | null;
  products: Product[];
  onDone: () => void;
}) {
  const today = gazaDate(Date.now());
  const [f, setF] = useState({
    title: item?.title ?? "",
    description: item?.description ?? "",
    discount: String(item?.discount ?? 15),
    startDate: item ? gazaDate(item.startsAt) : today,
    endDate: item ? gazaDate(item.endsAt) : "",
    active: item?.active ?? true,
  });
  const [ids, setIds] = useState<string[]>(item?.productIds ?? []);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((p) => ({ ...p, [k]: v }));

  const draft = useFormDraft({
    kind: "offers",
    id: item?.id,
    value: { ...f, ids },
    setValue: (v) => {
      const { ids: nextIds, ...rest } = v;
      setF(rest);
      setIds(nextIds);
    },
  });
  const shown = products.filter((p) => p.name.includes(q.trim()));
  const toggle = (id: string) =>
    setIds((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id],
    );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = { ...f, productIds: ids };
    const r = item
      ? await api("PUT", `/api/admin/offers/${item.id}`, body)
      : await api("POST", "/api/admin/offers", body);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    draft.clear();
    onDone();
  }

  return (
    <FormShell
      title={item ? "تعديل عرض" : "عرض جديد"}
      error={error}
      saving={saving}
      onSubmit={submit}
    >
      <Field label="عنوان العرض (مثل: عروض الشتاء)">
        <input
          id="o-title"
          className={input}
          value={f.title}
          onChange={(e) => set("title", e.target.value)}
          required
          autoFocus
        />
      </Field>
      <Field label="وصف قصير (اختياري)">
        <input
          id="o-desc"
          className={input}
          value={f.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="الخصم %">
          <input
            id="o-discount"
            type="number"
            min={1}
            max={90}
            className={`${input} num`}
            value={f.discount}
            onChange={(e) => set("discount", e.target.value)}
            required
          />
        </Field>
        <Field label="من تاريخ">
          <input
            id="o-start"
            type="date"
            className={`${input} num`}
            value={f.startDate}
            onChange={(e) => set("startDate", e.target.value)}
            required
          />
        </Field>
        <Field label="إلى تاريخ (يشمل اليوم)">
          <input
            id="o-end"
            type="date"
            className={`${input} num`}
            value={f.endDate}
            min={f.startDate}
            onChange={(e) => set("endDate", e.target.value)}
            required
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          id="o-active"
          type="checkbox"
          checked={f.active}
          onChange={(e) => set("active", e.target.checked)}
        />
        العرض مفعّل (يظهر للزوار خلال تاريخه)
      </label>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">
            الموديلات المشمولة ({ids.length})
          </span>
          <div className="flex gap-3 text-xs">
            <button
              type="button"
              className="text-forest underline"
              onClick={() =>
                setIds(Array.from(new Set([...ids, ...shown.map((p) => p.id)])))
              }
            >
              تحديد الظاهر
            </button>
            <button
              type="button"
              className="text-red-700 underline"
              onClick={() => setIds([])}
            >
              إلغاء الكل
            </button>
          </div>
        </div>
        <input
          id="o-search"
          className={input}
          placeholder="ابحث عن موديل..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ul className="max-h-60 overflow-y-auto rounded-xl border border-line">
          {shown.map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-2 border-b border-line px-3 py-2 text-sm last:border-b-0 hover:bg-paper">
                <input
                  type="checkbox"
                  checked={ids.includes(p.id)}
                  onChange={() => toggle(p.id)}
                />
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="num text-xs text-muted">{p.price} ₪</span>
              </label>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="p-3 text-center text-sm text-muted">ما في نتائج</li>
          )}
        </ul>
        <p className="text-xs text-muted">
          الخصم يُطبَّق على السعر الحالي للموديل ويظهر السعر الأصلي مشطوباً،
          ويزول تلقائياً بانتهاء التاريخ.
        </p>
      </div>
      <DraftControls draft={draft} onClose={onDone} disabled={saving} />
    </FormShell>
  );
}

const LOG_ACTION = { create: "إضافة", update: "تعديل", delete: "حذف" } as const;
const LOG_ENTITY = {
  products: "موديل",
  categories: "تصنيف",
  slides: "شريحة",
  branches: "فرع",
  offers: "عرض",
  settings: "",
} as const;

// سجل بسيط لآخر 100 عملية: ماذا ومتى. يُحمَّل عند فتح التبويب فقط
function SuggestionsTab({ onUnread }: { onUnread: (n: number) => void }) {
  const [rows, setRows] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState("");
  const [onlyNew, setOnlyNew] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // نحدّث القائمة وشارة «غير مقروء» معاً
  const apply = (list: Suggestion[]) => {
    setRows(list);
    onUnread(list.filter((s) => !s.isRead).length);
  };

  useEffect(() => {
    api<Suggestion[]>("GET", "/api/admin/suggestions").then((r) => (r.ok ? apply(r.data) : setError(r.error)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleRead = async (s: Suggestion) => {
    setBusyId(s.id);
    const r = await api("PATCH", "/api/admin/suggestions", { id: s.id, isRead: !s.isRead });
    setBusyId(null);
    if (!r.ok) return setError(r.error);
    apply((rows ?? []).map((x) => (x.id === s.id ? { ...x, isRead: !s.isRead } : x)));
  };

  const remove = async (id: string) => {
    setBusyId(id);
    const r = await api("DELETE", `/api/admin/suggestions?id=${id}`);
    setBusyId(null);
    setConfirmId(null);
    if (!r.ok) return setError(r.error);
    apply((rows ?? []).filter((x) => x.id !== id));
  };

  if (error)
    return (
      <p className="mt-4 text-sm text-red-700">
        {error} (إذا لم تشغّل ملف supabase/suggestions.sql في Supabase بعد، شغّله ثم أعد تحميل الصفحة)
      </p>
    );
  if (!rows) return <p className="mt-4 text-sm text-muted">جاري التحميل...</p>;

  const shown = onlyNew ? rows.filter((s) => !s.isRead) : rows;
  const newCount = rows.filter((s) => !s.isRead).length;

  return (
    <section className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">
          اقتراحات الزبائن <span className="num text-sm font-normal text-muted">({rows.length}، {newCount} جديد)</span>
        </h2>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyNew} onChange={(e) => setOnlyNew(e.target.checked)} />
          غير المقروءة فقط
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-line bg-white p-6 text-center text-sm text-muted">
          {rows.length === 0 ? "لا توجد اقتراحات بعد." : "لا توجد رسائل غير مقروءة."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {shown.map((s) => (
            <li key={s.id} className={`rounded-2xl border bg-white p-4 ${s.isRead ? "border-line" : "border-gold"}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-semibold">
                    {!s.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-gold" aria-label="جديدة" />}
                    <span className="truncate">{s.name}</span>
                  </p>
                  <a
                    href={`mailto:${s.email}?subject=${encodeURIComponent("رداً على اقتراحك")}`}
                    dir="ltr"
                    className="num text-sm text-forest underline"
                  >
                    {s.email}
                  </a>
                </div>
                <time className="num text-xs text-muted" dir="ltr">
                  {new Date(s.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Gaza" })}
                </time>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{s.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleRead(s)}
                  disabled={busyId === s.id}
                  className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs transition hover:border-forest disabled:opacity-60"
                >
                  {s.isRead ? "تعليم كغير مقروءة" : "تعليم كمقروءة"}
                </button>
                {confirmId === s.id ? (
                  <span className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => remove(s.id)}
                      disabled={busyId === s.id}
                      className="cursor-pointer rounded-lg bg-red-700 px-3 py-1.5 text-xs text-white disabled:opacity-60"
                    >
                      {busyId === s.id ? <Spinner /> : "تأكيد الحذف"}
                    </button>
                    <button type="button" onClick={() => setConfirmId(null)} className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs">
                      إلغاء
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(s.id)}
                    className="cursor-pointer rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-700 transition hover:border-red-700"
                  >
                    حذف
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LogTab() {
  const [rows, setRows] = useState<ActivityLog[] | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = () =>
    api<ActivityLog[]>("GET", "/api/admin/log").then((r) =>
      r.ok ? setRows(r.data) : setError(r.error),
    );

  // مسح كل السجل بعد تأكيد من خطوتين، ثم نعيد تحميله (يظهر فيه سطر واحد يوثّق المسح)
  const clearAll = async () => {
    setClearing(true);
    const r = await api("DELETE", "/api/admin/log");
    setClearing(false);
    setConfirming(false);
    if (!r.ok) return setError(r.error);
    load();
  };

  useEffect(() => {
    api<ActivityLog[]>("GET", "/api/admin/log").then((r) =>
      r.ok ? setRows(r.data) : setError(r.error),
    );
  }, []);

  if (error) return <p className="mt-4 text-sm text-red-700">{error}</p>;
  if (!rows) return <p className="mt-4 text-sm text-muted">جاري التحميل...</p>;

  return (
    <section className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">آخر العمليات</h2>
        {rows.length > 0 &&
          (confirming ? (
            <span className="flex items-center gap-2 text-sm">
              <span className="text-red-700">حذف كل السجل نهائياً؟</span>
              <button
                type="button"
                onClick={clearAll}
                disabled={clearing}
                className="cursor-pointer rounded-lg bg-red-700 px-3 py-1.5 text-xs text-white disabled:opacity-60"
              >
                {clearing ? (
                  <>
                    <Spinner /> جاري الحذف...
                  </>
                ) : (
                  "نعم، احذف الكل"
                )}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                disabled={clearing}
                className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-xs disabled:opacity-60"
              >
                إلغاء
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="cursor-pointer rounded-lg border border-red-200 px-3 py-1.5 text-xs text-red-700 transition hover:border-red-700"
            >
              حذف كل السجل
            </button>
          ))}
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {rows.map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-center gap-3 p-3 text-sm"
          >
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs ${
                r.action === "delete"
                  ? "bg-red-50 text-red-700"
                  : r.action === "create"
                    ? "bg-forest-soft text-forest"
                    : "bg-paper text-ink"
              }`}
            >
              {LOG_ACTION[r.action]}
            </span>
            <span className="min-w-0 flex-1 truncate">
              {LOG_ENTITY[r.entity]} {r.name && `«${r.name}»`}
            </span>
            <time dir="ltr" className="num text-xs text-muted">
              {new Date(r.createdAt).toLocaleString("en-GB", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </time>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="p-6 text-center text-muted">
            ما في عمليات مسجّلة بعد.
          </li>
        )}
      </ul>
    </section>
  );
}

function BranchForm({
  item,
  onDone,
}: {
  item: Branch | null;
  onDone: () => void;
}) {
  const [name, setName] = useState(item?.name ?? "");
  const [details, setDetails] = useState(item?.details ?? "");
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(
    item && item.lat !== null && item.lng !== null
      ? { lat: item.lat, lng: item.lng }
      : null,
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = {
      name,
      details,
      lat: pos?.lat ?? null,
      lng: pos?.lng ?? null,
    };
    const r = item
      ? await api("PUT", `/api/admin/branches/${item.id}`, body)
      : await api("POST", "/api/admin/branches", body);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    onDone();
  }

  return (
    <FormShell
      title={item ? "تعديل فرع" : "فرع جديد"}
      error={error}
      saving={saving}
      onSubmit={submit}
    >
      <Field label="اسم الفرع">
        <input
          id="b-name"
          className={input}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoFocus
        />
      </Field>
      <Field label="وصف المكان (مثل: مقابل كافي لانوفا)">
        <input
          id="b-details"
          className={input}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </Field>
      <div>
        <p className="mb-1 text-sm">
          موقع الفرع: حرّك الخريطة ثم اضغط على مكان الفرع بالضبط
        </p>
        <BranchMap
          lat={pos?.lat ?? null}
          lng={pos?.lng ?? null}
          height="18rem"
          onPick={(lat, lng) => setPos({ lat, lng })}
        />
        <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
          <span>
            {pos
              ? "تم تحديد الموقع"
              : "لم يُحدَّد موقع. بدونه لا يظهر زر الخريطة للزوار."}
          </span>
          {pos && (
            <button
              type="button"
              className="text-red-700 underline"
              onClick={() => setPos(null)}
            >
              إزالة الموقع
            </button>
          )}
        </p>
      </div>
    </FormShell>
  );
}

function SettingsForm({
  initial,
  onSaved,
}: {
  initial: Settings;
  onSaved: () => void;
}) {
  const [f, setF] = useState<Settings>(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    setF((s) => ({ ...s, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const r = await api("PUT", "/api/admin/settings", f);
    setSaving(false);
    if (!r.ok) return setError(r.error);
    onSaved();
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 grid gap-4 rounded-2xl border border-line bg-white p-5 md:grid-cols-2"
    >
      <Field label="اسم المحل">
        <input
          id="st-name"
          className={input}
          value={f.storeName}
          onChange={(e) => set("storeName", e.target.value)}
        />
      </Field>
      <Field label="جملة تعريفية">
        <input
          id="st-tag"
          className={input}
          value={f.tagline}
          onChange={(e) => set("tagline", e.target.value)}
        />
      </Field>
      <Field label="رقم واتساب (دولي بدون +، مثل 970591234567)">
        <input
          id="st-wa"
          dir="ltr"
          inputMode="numeric"
          className={`${input} num`}
          value={f.whatsapp}
          onChange={(e) => set("whatsapp", e.target.value)}
        />
      </Field>
      <Field label="رقم الهاتف 1">
        <input
          id="st-phone"
          dir="ltr"
          className={`${input} num`}
          value={f.phone}
          onChange={(e) => set("phone", e.target.value)}
        />
      </Field>
      <Field label="رقم الهاتف 2">
        <input
          id="st-phone2"
          dir="ltr"
          className={`${input} num`}
          value={f.phone2}
          onChange={(e) => set("phone2", e.target.value)}
        />
      </Field>
      <Field label="رقم الهاتف 3">
        <input
          id="st-phone3"
          dir="ltr"
          className={`${input} num`}
          value={f.phone3}
          onChange={(e) => set("phone3", e.target.value)}
        />
      </Field>
      <Field label="رابط صفحة فيسبوك">
        <input
          id="st-fb"
          dir="ltr"
          className={input}
          value={f.facebook}
          onChange={(e) => set("facebook", e.target.value)}
          placeholder="https://facebook.com/..."
        />
      </Field>
      <Field label="رابط حساب إنستغرام">
        <input
          id="st-ig"
          dir="ltr"
          className={input}
          value={f.instagram}
          onChange={(e) => set("instagram", e.target.value)}
          placeholder="https://instagram.com/..."
        />
      </Field>
      <Field label="ساعات العمل">
        <input
          id="st-hours"
          className={input}
          value={f.hours}
          onChange={(e) => set("hours", e.target.value)}
        />
      </Field>
      <div className="grid gap-2 md:col-span-2">
        <Field label="نص الشريط المتحرك أعلى الموقع (مثل: التوصيل متاح لجميع المناطق)">
          <input
            id="st-ann"
            className={input}
            maxLength={140}
            value={f.announcement}
            onChange={(e) => set("announcement", e.target.value)}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input
            id="st-ann-on"
            type="checkbox"
            checked={f.announcementOn}
            onChange={(e) => set("announcementOn", e.target.checked)}
          />
          إظهار الشريط للزوار{" "}
          {f.announcementOn && !f.announcement.trim() && (
            <span className="text-red-700">(اكتب النص أولاً)</span>
          )}
        </label>
      </div>
      {error && <p className="text-sm text-red-700 md:col-span-2">{error}</p>}
      <div className="md:col-span-2">
        <button type="submit" disabled={saving} className={btnPrimary}>
          {saving ? (
            <>
              <Spinner /> جاري الحفظ...
            </>
          ) : (
            "حفظ الإعدادات"
          )}
        </button>
      </div>
    </form>
  );
}

// تغيير كلمة مرور الأدمن. الخادم يتحقق من الحالية ويحفظ الجديدة مشفّرة في قاعدة البيانات
function AccountForm({ onDone }: { onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (next.length < 10)
      return setError("كلمة المرور الجديدة يجب ألا تقل عن 10 أحرف");
    if (next !== again) return setError("تأكيد كلمة المرور غير مطابق");
    setSaving(true);
    const r = await api("POST", "/api/admin/password", { current, next });
    setSaving(false);
    if (!r.ok) return setError(r.error);
    setCurrent("");
    setNext("");
    setAgain("");
    onDone();
  }

  return (
    <form
      onSubmit={submit}
      className="mt-4 grid max-w-md gap-4 rounded-2xl border border-line bg-white p-5"
    >
      <h2 className="font-semibold">تغيير كلمة مرور الأدمن</h2>
      <Field label="كلمة المرور الحالية">
        <input
          id="pw-current"
          type="password"
          autoComplete="current-password"
          className={input}
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </Field>
      <Field label="كلمة المرور الجديدة (10 أحرف على الأقل)">
        <input
          id="pw-new"
          type="password"
          autoComplete="new-password"
          className={input}
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
      </Field>
      <Field label="تأكيد كلمة المرور الجديدة">
        <input
          id="pw-again"
          type="password"
          autoComplete="new-password"
          className={input}
          value={again}
          onChange={(e) => setAgain(e.target.value)}
        />
      </Field>
      <p className="text-xs text-muted">
        بعد التغيير تبقى جلستك الحالية، ويُسجَّل خروج أي جلسة أخرى مفتوحة.
      </p>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div>
        <button
          type="submit"
          disabled={saving || !current || !next || !again}
          className={btnPrimary}
        >
          {saving ? (
            <>
              <Spinner /> جاري الحفظ...
            </>
          ) : (
            "تغيير كلمة المرور"
          )}
        </button>
      </div>
    </form>
  );
}
