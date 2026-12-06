"use client";

import type { Draft } from "@/lib/useFormDraft";

const when = (t: number) => {
  try {
    return new Date(t).toLocaleString("ar", { dateStyle: "medium", timeStyle: "short", numberingSystem: "latn" });
  } catch {
    return new Date(t).toLocaleString();
  }
};

// أزرار ورسائل المسودة أسفل نماذج لوحة التحكم
export default function DraftControls({
  draft,
  onClose,
  disabled,
}: {
  draft: Draft;
  onClose: () => void; // يغلق النافذة بعد حفظ المسودة
  disabled?: boolean;
}) {
  const btn = "cursor-pointer rounded-xl border border-line bg-white px-4 py-2 text-sm transition hover:border-forest disabled:opacity-60";
  return (
    <div className="grid gap-2 border-t border-line pt-4">
      {draft.stale && (
        <div role="alert" className="rounded-xl border border-gold bg-gold/15 p-3 text-sm">
          <p>
            يوجد مسودة محفوظة بتاريخ <b>{when(draft.stale.savedAt)}</b>، لكن بيانات هذا العنصر تغيّرت بعد حفظها.
            استعادتها ستكتب فوق القيم الحالية في النموذج (ولن تُحفظ إلا إذا ضغطت «حفظ»).
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={draft.restoreStale}>
              استعادة المسودة
            </button>
            <button type="button" className={btn} onClick={draft.discard}>
              تجاهلها وحذفها
            </button>
          </div>
        </div>
      )}
      {draft.notice && (
        <p role="status" className="text-xs text-muted">
          {draft.notice}
        </p>
      )}
      <p className="text-xs text-muted">
        تُحفظ المسودة تلقائياً أثناء الكتابة على هذا المتصفح فقط، ولا تظهر على جهاز آخر. لن تظهر للزوار حتى تضغط «حفظ».
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btn}
          disabled={disabled}
          onClick={() => {
            if (draft.saveNow()) onClose();
          }}
        >
          حفظ كمسودة وإغلاق
        </button>
        {draft.has && !draft.stale && (
          <button
            type="button"
            className="cursor-pointer rounded-xl border border-red-200 px-4 py-2 text-sm text-red-700 transition hover:border-red-700"
            onClick={draft.discard}
          >
            حذف المسودة
          </button>
        )}
      </div>
    </div>
  );
}
