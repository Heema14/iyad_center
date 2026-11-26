import { NextResponse } from "next/server";
import { blockedFor, clearFails, clientKey, recordFail } from "@/lib/rateLimit";
import { checkPassword, COOKIE_NAME, cookieOptions, isAdmin, makeToken } from "@/lib/auth";
import { changePassword, isMissingTable } from "@/lib/credential";
import { logActivity } from "@/lib/db";
import { fail, guard } from "@/lib/api";

// تغيير كلمة مرور الأدمن: الحالية + الجديدة. تبقى الجلسة الحالية، وتسقط كل الجلسات الأخرى
export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);

  const key = `pw:${clientKey(req)}`;
  const wait = blockedFor(key);
  if (wait > 0) return fail(`محاولات كثيرة خاطئة. حاول بعد ${Math.ceil(wait / 60)} دقيقة.`, 429);

  const body = await req.json().catch(() => ({}));
  const current = typeof body.current === "string" ? body.current : "";
  const next = typeof body.next === "string" ? body.next : "";
  if (next.length < 10) return fail("كلمة المرور الجديدة يجب ألا تقل عن 10 أحرف", 400);
  if (next.length > 100) return fail("كلمة المرور الجديدة طويلة جداً (الحد 100 حرف)", 400);
  if (next === current) return fail("كلمة المرور الجديدة مطابقة للحالية", 400);

  return guard(async () => {
    if ((await checkPassword(current)) === null) {
      recordFail(key);
      return fail("كلمة المرور الحالية غير صحيحة", 400);
    }
    clearFails(key);

    let version: number;
    try {
      version = await changePassword(next);
    } catch (e) {
      if (isMissingTable(e)) return fail("جدول الحساب غير موجود. شغّل ملف supabase/schema.sql الجديد في Supabase أولاً.", 500);
      throw e;
    }
    await logActivity("update", "settings", "تغيير كلمة مرور الأدمن");

    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE_NAME, makeToken(version), cookieOptions());
    return res;
  });
}
