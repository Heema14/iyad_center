"use client";

import { useEffect, useState, type MouseEvent } from "react";

// بيانات الزبون تُحفظ في المتصفح ليعبّيها مرة واحدة فقط
const CUSTOMER_KEY = "iyad-center-customer";

// يحوّل الأرقام العربية/الهندية لإنجليزية ويشيل أي رموز غير الأرقام و+
export const cleanPhone = (v: string) =>
  v
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[^\d+]/g, "");

// حالة نموذج الزبون: الاسم والجوال إلزاميان، والتفاصيل الإضافية اختيارية.
// تُستعمل في صفحة الموديل وفي نافذة الطلب السريع على البطاقة
export function useCustomer() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(CUSTOMER_KEY) || "{}");
      if (typeof c.name === "string") setName(c.name);
      if (typeof c.phone === "string") setPhone(c.phone);
    } catch {}
  }, []);

  const phoneClean = cleanPhone(phone);
  const nameOk = name.trim().length >= 2;
  const phoneOk = phoneClean.replace(/\D/g, "").length >= 8;

  // أسطر تُلحق برسالة واتساب (التفاصيل الإضافية فقط إذا لم تكن فارغة)
  const lines = ["", `الاسم: ${name.trim()}`, `الجوال: ${phoneClean}`];
  if (notes.trim()) lines.push(`تفاصيل إضافية: ${notes.trim()}`);

  // يُستدعى عند الضغط على رابط واتساب: يمنع الفتح إذا الاسم/الجوال ناقصان، ويحفظهما إن كانا سليمين
  const check = (e: MouseEvent): boolean => {
    if (!nameOk || !phoneOk) {
      e.preventDefault();
      setErr(!nameOk ? "اكتب اسمك من فضلك." : "اكتب رقم جوال صحيح (8 أرقام على الأقل).");
      return false;
    }
    setErr("");
    try {
      localStorage.setItem(CUSTOMER_KEY, JSON.stringify({ name: name.trim(), phone: phoneClean }));
    } catch {}
    return true;
  };

  return { name, setName, phone, setPhone, notes, setNotes, err, lines, check };
}

export type Customer = ReturnType<typeof useCustomer>;

export default function CustomerFields({ c, className = "" }: { c: Customer; className?: string }) {
  return (
    <fieldset className={`rounded-2xl border border-line bg-white p-4 ${className}`}>
      <legend className="px-2 text-sm font-semibold">بياناتك للطلب</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          الاسم
          <input
            value={c.name}
            onChange={(e) => c.setName(e.target.value)}
            autoComplete="name"
            maxLength={60}
            className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm">
          رقم الجوال
          <input
            value={c.phone}
            onChange={(e) => c.setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            dir="ltr"
            autoComplete="tel"
            maxLength={20}
            placeholder="059xxxxxxx"
            className="mt-1 w-full rounded-xl border border-line px-3 py-2 text-start text-sm"
          />
        </label>
      </div>
      <label className="mt-3 block text-sm">
        تفاصيل إضافية <span className="text-muted">(اختياري)</span>
        <textarea
          value={c.notes}
          onChange={(e) => c.setNotes(e.target.value)}
          rows={2}
          maxLength={300}
          placeholder="مثلاً: العنوان للتوصيل، وقت مناسب للاتصال…"
          className="mt-1 w-full resize-none rounded-xl border border-line px-3 py-2 text-sm"
        />
      </label>
      {c.err && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {c.err}
        </p>
      )}
    </fieldset>
  );
}
