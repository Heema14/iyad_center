import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { deleteSuggestion, listSuggestions, setSuggestionRead } from "@/lib/db";
import { fail, guard } from "@/lib/api";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET() {
  if (!(await isAdmin())) return fail("غير مصرح", 401);
  return guard(async () => NextResponse.json(await listSuggestions()));
}

// تعليم رسالة كمقروءة/غير مقروءة: { id, isRead }
export async function PATCH(req: Request) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);
  const b = await req.json().catch(() => null);
  if (!b || typeof b.id !== "string" || !UUID.test(b.id) || typeof b.isRead !== "boolean") return fail("بيانات غير صالحة", 400);
  return guard(async () => {
    await setSuggestionRead(b.id, b.isRead);
    return NextResponse.json({ ok: true });
  });
}

// حذف رسالة: /api/admin/suggestions?id=...
export async function DELETE(req: Request) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!UUID.test(id)) return fail("بيانات غير صالحة", 400);
  return guard(async () => {
    await deleteSuggestion(id);
    return NextResponse.json({ ok: true });
  });
}
