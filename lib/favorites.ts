"use client";
// المفضلة تُحفظ في متصفح العميلة (localStorage). لا حساب ولا قاعدة بيانات، وهي خاصة بكل جهاز
import { useCallback, useSyncExternalStore } from "react";

const KEY = "iag_favs";
const MAX = 200;
const EMPTY: string[] = [];
const listeners = new Set<() => void>();
let cache: string[] | null = null; // نسخة ثابتة المرجع، يحتاجها useSyncExternalStore

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return []; // التخزين ممنوع أو تالف: نكمل بلا مفضلة
  }
}
const snapshot = () => (cache ??= read());

function write(ids: string[]) {
  cache = ids;
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* التخزين غير متاح: تبقى المفضلة في الصفحة الحالية فقط */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null; // تغيّرت من تبويب آخر
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

const noop = () => () => {};

export function useFavorites() {
  const ids = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const ready = useSyncExternalStore(noop, () => true, () => false); // false أثناء العرض على الخادم، حتى لا تومض رسالة «لا مفضلة»
  const toggle = useCallback((id: string) => {
    const cur = snapshot();
    write(cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur].slice(0, MAX));
  }, []);
  return { ids, ready, has: (id: string) => ids.includes(id), toggle };
}
