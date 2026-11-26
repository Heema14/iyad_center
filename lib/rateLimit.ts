// حد محاولات تسجيل الدخول: 5 محاولات فاشلة تحظر صاحب العنوان 15 دقيقة.
// العدّاد في ذاكرة الخادم: يردع التخمين العادي، لكنه يُصفَّر عند إعادة تشغيل الخادم،
// وإذا شُغّل الموقع على عدة خوادم فلكل خادم عدّاده.

const MAX_FAILS = 5;
const BLOCK_MS = 15 * 60_000;

type Entry = { fails: number; blockedUntil: number };
const attempts = new Map<string, Entry>();

/** الثواني المتبقية للحظر، أو 0 إذا غير محظور */
export function blockedFor(key: string): number {
  const e = attempts.get(key);
  if (!e || e.blockedUntil <= Date.now()) return 0;
  return Math.ceil((e.blockedUntil - Date.now()) / 1000);
}

export function recordFail(key: string) {
  const now = Date.now();
  if (attempts.size > 1000) {
    // تنظيف القيم المنتهية حتى لا تكبر الذاكرة
    for (const [k, v] of attempts) if (v.blockedUntil <= now && v.fails === 0) attempts.delete(k);
  }
  const e = attempts.get(key) ?? { fails: 0, blockedUntil: 0 };
  if (e.blockedUntil && e.blockedUntil <= now) {
    e.fails = 0; // انتهى الحظر السابق
    e.blockedUntil = 0;
  }
  e.fails += 1;
  if (e.fails >= MAX_FAILS) {
    e.blockedUntil = now + BLOCK_MS;
    e.fails = 0;
  }
  attempts.set(key, e);
}

export function clearFails(key: string) {
  attempts.delete(key);
}

/** هوية الزائر من ترويسة الوكيل (Vercel وغيره يضعون IP الزائر أولاً) */
export function clientKey(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
