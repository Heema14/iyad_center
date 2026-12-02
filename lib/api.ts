import { NextResponse } from "next/server";
import { NotConfiguredError } from "./supabase";

export const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// يلفّ معالج المسار ويحوّل أخطاء قاعدة البيانات لرسائل مفهومة
export async function guard(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof NotConfiguredError) {
      return fail(
        "ربط Supabase غير مفعّل بعد. أضف المفاتيح في ملف .env.local ثم أعد التشغيل.",
        503,
      );
    }
    console.error(e);
    return fail("تعذّر تنفيذ العملية على قاعدة البيانات", 500);
  }
}
