import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { clearLog, listLog, logActivity } from "@/lib/db";
import { fail, guard } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return fail("غير مصرح", 401);
  return guard(async () => NextResponse.json(await listLog()));
}

// مسح كل السجل. بعده نضيف سطراً واحداً يوثّق أن المسح حصل (ومن غيره ما بنعرف)
export async function DELETE() {
  if (!(await isAdmin())) return fail("غير مصرح", 401);
  return guard(async () => {
    const count = await clearLog();
    await logActivity("delete", "settings", `مسح سجل العمليات (${count})`);
    return NextResponse.json({ ok: true, count });
  });
}
