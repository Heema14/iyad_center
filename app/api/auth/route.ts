import { NextResponse } from "next/server";
import { blockedFor, clearFails, clientKey, recordFail } from "@/lib/rateLimit";
import { authConfigured, checkPassword, COOKIE_NAME, cookieMaxAge, isAdmin, makeToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ admin: await isAdmin() });
}

export async function POST(req: Request) {
  if (!authConfigured()) {
    return NextResponse.json(
      { error: "لم تُضبط كلمة مرور الأدمن على الخادم. عيّن ADMIN_PASSWORD وAUTH_SECRET (16 حرفاً على الأقل) بقيم غير الافتراضية." },
      { status: 503 }
    );
  }
  const key = clientKey(req);
  const wait = blockedFor(key);
  if (wait > 0) {
    return NextResponse.json(
      { error: `محاولات كثيرة خاطئة. حاول بعد ${Math.ceil(wait / 60)} دقيقة.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const pass = typeof body.password === "string" ? body.password : "";
  if (!checkPassword(pass)) {
    recordFail(key);
    return NextResponse.json({ error: "كلمة المرور غير صحيحة" }, { status: 401 });
  }
  clearFails(key);
  const res = NextResponse.json({ admin: true });
  res.cookies.set(COOKIE_NAME, makeToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: cookieMaxAge,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ admin: false });
  res.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}
