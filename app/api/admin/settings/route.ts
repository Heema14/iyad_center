import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { logActivity, saveSettings } from "@/lib/db";
import { fail, guard } from "@/lib/api";
import { cleanSettings } from "@/lib/validate";

export async function PUT(req: Request) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("بيانات غير صالحة", 400);

  const r = cleanSettings(body);
  if (!r.ok) return fail(r.error, 400);

  return guard(async () => {
    await saveSettings(r.value);
    await logActivity("update", "settings", "إعدادات المحل");
    revalidatePath("/");
    revalidateTag("public-db"); // يمسح كاش الزوار فوراً
    return NextResponse.json(r.value);
  });
}
