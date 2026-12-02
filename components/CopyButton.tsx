"use client";

import { useState } from "react";

// ينسخ نصاً (مثل رقم هاتف) ويكتب «تم النسخ» لثانيتين
export default function CopyButton({
  text,
  label,
}: {
  text: string;
  label: string;
}) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
    } catch {
      setState("fail"); // بعض المتصفحات تمنع النسخ: الرقم ظاهر ويمكن نسخه باليد
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      className="rounded-full border border-line bg-white px-3 py-0.5 text-xs transition hover:border-forest"
    >
      <span aria-live="polite">
        {state === "ok"
          ? "تم النسخ"
          : state === "fail"
            ? "انسخيه يدوياً"
            : "نسخ"}
      </span>
    </button>
  );
}
