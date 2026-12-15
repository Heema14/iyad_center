import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { orderStats } from "@/lib/db";
import { fail, guard } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return fail("غير مصرح", 401);
  return guard(async () => NextResponse.json(await orderStats()));
}
