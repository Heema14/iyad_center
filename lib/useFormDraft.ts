"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// مسودات نماذج لوحة التحكم. تُحفظ في localStorage على هذا المتصفح فقط (ليست في قاعدة البيانات).
// kind = نوع النموذج (products | offers | slides)، id = رقم العنصر عند التعديل أو null للجديد.
const PREFIX = "iyad-center-draft-v2:";
export const draftKey = (kind: string, id?: string | null) => `${PREFIX}${kind}:${id ?? "new"}`;

export function hasDraft(kind: string, id?: string | null): boolean {
  try {
    return localStorage.getItem(draftKey(kind, id)) !== null;
  } catch {
    return false;
  }
}

export function clearDraft(kind: string, id?: string | null) {
  try {
    localStorage.removeItem(draftKey(kind, id));
  } catch {}
}

// فحص شكل بسيط: نفس الحقول ونفس أنواعها كما في النموذج الأصلي (حماية من بيانات تالفة أو قديمة)
function sameShape(a: unknown, b: unknown): boolean {
  if (Array.isArray(a)) return Array.isArray(b);
  if (a && typeof a === "object") {
    if (!b || typeof b !== "object" || Array.isArray(b)) return false;
    return Object.keys(a).every((k) => k in b && sameShape((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
  }
  return typeof a === typeof b;
}

type Stored<T> = { form: T; base: string; savedAt: number };
export type Draft = ReturnType<typeof useFormDraft>;

export function useFormDraft<T>({
  kind,
  id,
  value,
  setValue,
  validate,
}: {
  kind: string;
  id?: string | null;
  value: T;
  setValue: (v: T) => void;
  validate?: (v: unknown) => v is T; // فحص أدق من الفحص العام عند الحاجة
}) {
  const key = draftKey(kind, id);
  const initial = useRef(value); // قيمة النموذج عند فتحه (من قاعدة البيانات أو فارغة)
  const initialJson = useRef(JSON.stringify(value));
  const json = JSON.stringify(value);
  const [loaded, setLoaded] = useState(false);
  const [has, setHas] = useState(false);
  const [notice, setNotice] = useState("");
  const [stale, setStale] = useState<{ form: T; savedAt: number } | null>(null);
  const setValueRef = useRef(setValue);
  setValueRef.current = setValue;
  const validateRef = useRef(validate);
  validateRef.current = validate;

  // عند الفتح: نقرأ المسودة. تُستعاد تلقائياً إذا بُنيت على نفس النسخة الحالية من العنصر،
  // وإلا (تغيّر العنصر بعد حفظها) لا نكتب فوق بياناته بصمت، بل نسأل الأدمن
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Stored<T>>;
        const v = validateRef.current;
        const ok = v ? v(s.form) : sameShape(initial.current, s.form);
        if (ok && typeof s.savedAt === "number" && JSON.stringify(s.form) !== initialJson.current) {
          setHas(true);
          if (s.base === initialJson.current) {
            setValueRef.current(s.form as T);
            setNotice("تم استعادة مسودتك المحفوظة.");
          } else {
            setStale({ form: s.form as T, savedAt: s.savedAt });
          }
        } else {
          localStorage.removeItem(key); // تالفة، أو مطابقة للأصل فلا فائدة منها
        }
      }
    } catch {
      setNotice("تعذرت قراءة المسودة المحفوظة من هذا المتصفح.");
    }
    setLoaded(true);
  }, [key]);

  // حفظ تلقائي عند أي تعديل. إن عاد النموذج مطابقاً للأصل نحذف المسودة (لا مسودة بلا تغييرات).
  // نتوقف أثناء وجود مسودة قديمة تنتظر قرار الأدمن حتى لا نكتب فوقها
  useEffect(() => {
    if (!loaded || stale) return;
    try {
      if (json !== initialJson.current) {
        const data: Stored<unknown> = { form: JSON.parse(json), base: initialJson.current, savedAt: Date.now() };
        localStorage.setItem(key, JSON.stringify(data));
        setHas(true);
      } else {
        localStorage.removeItem(key);
        setHas(false);
      }
    } catch {
      // الحفظ اليدوي (زر المسودة) يخبر الأدمن بالفشل
    }
  }, [json, loaded, stale, key]);

  // زر «حفظ كمسودة»: يرجع true إذا حُفظت
  const saveNow = useCallback((): boolean => {
    if (json === initialJson.current) {
      setNotice("لا توجد تغييرات لحفظها كمسودة.");
      return false;
    }
    try {
      localStorage.setItem(key, JSON.stringify({ form: JSON.parse(json), base: initialJson.current, savedAt: Date.now() }));
      setHas(true);
      setStale(null);
      return true;
    } catch {
      setNotice("تعذر حفظ المسودة. تأكد من وجود مساحة تخزين في المتصفح.");
      return false;
    }
  }, [json, key]);

  // حذف المسودة ورجوع النموذج لحالته الأصلية
  const discard = useCallback(() => {
    clearDraft(kind, id);
    setHas(false);
    setStale(null);
    setValueRef.current(initial.current);
    setNotice("تم حذف المسودة.");
  }, [kind, id]);

  const restoreStale = useCallback(() => {
    if (!stale) return;
    setValueRef.current(stale.form);
    setStale(null);
    setNotice("تم استعادة المسودة.");
  }, [stale]);

  // بعد الحفظ في قاعدة البيانات: لا حاجة للمسودة
  const clear = useCallback(() => clearDraft(kind, id), [kind, id]);

  return { has, notice, stale, saveNow, discard, restoreStale, clear };
}
