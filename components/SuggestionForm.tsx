"use client";

import { useState } from "react";
import Spinner from "./Spinner";

const field = "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-sm";

// فورم الاقتراحات في «من نحن»: يرسل الرسالة للخادم فتظهر للأدمن في لوحة التحكم
export default function SuggestionForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [trap, setTrap] = useState(""); // حقل مخفي: البشر لا يرونه ولا يعبّونه، والبوتات تعبّيه
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website: trap }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setErr((data.error as string) || "تعذّر الإرسال، حاول مرة أخرى.");
      else {
        setDone(true);
        setMessage("");
      }
    } catch {
      setErr("تعذّر الاتصال، تأكد من الإنترنت وحاول مرة أخرى.");
    }
    setBusy(false);
  };

  if (done)
    return (
      <div role="status" className="rounded-2xl border border-line bg-forest-soft p-6 text-center">
        <p className="text-lg font-semibold text-forest">وصلتنا رسالتك، شكراً لك!</p>
        <button type="button" onClick={() => setDone(false)} className="mt-3 cursor-pointer text-sm text-forest underline">
          إرسال رسالة أخرى
        </button>
      </div>
    );

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-line bg-white p-5 md:p-6" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          الاسم
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} required className={field} />
        </label>
        <label className="text-sm">
          البريد الإلكتروني
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            dir="ltr"
            autoComplete="email"
            maxLength={120}
            required
            placeholder="name@gmail.com"
            className={`${field} text-start`}
          />
        </label>
      </div>
      <label className="text-sm">
        اقتراحك أو ملاحظتك
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          maxLength={1000}
          required
          placeholder="اقتراح، إضافة تتمنى تشوفها، أو أي ملاحظة على الموقع…"
          className={`${field} resize-y`}
        />
      </label>
      {/* فخ البوتات: مخفي عن المستخدم وعن قارئات الشاشة */}
      <div aria-hidden className="sr-only">
        <label>
          لا تعبّئ هذا الحقل
          <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {err && (
        <p role="alert" className="text-sm text-red-700">
          {err}
        </p>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="num text-xs text-muted">{message.length}/1000</span>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-semibold text-paper transition hover:bg-ink disabled:opacity-60"
        >
          {busy ? (
            <>
              <Spinner /> جاري الإرسال...
            </>
          ) : (
            "إرسال"
          )}
        </button>
      </div>
    </form>
  );
}
