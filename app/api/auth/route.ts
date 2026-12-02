import { NextResponse } from "next/server";
import { blockedFor, clearFails, clientKey, recordFail } from "@/lib/rateLimit";
import { cookies } from "next/headers";
import { authConfigured, checkPassword, COOKIE_NAME, cookieOptions, isAdmin, makeToken, refreshToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ admin: await isAdmin() });
}

export async function PATCH() {
  const jar = await cookies();
  const token = await refreshToken(jar.get(COOKIE_NAME)?.value);
  if (!token) {
    const res = NextResponse.json({ admin: false }, { status: 401 });
    res.cookies.set(COOKIE_NAME, "", { ...cookieOptions(), maxAge: 0 });
    return res;
  }
  const res = NextResponse.json({ admin: true });
  res.cookies.set(COOKIE_NAME, token, cookieOptions());
  return res;
}

export async function POST(req: Request) {
  try {
    return await login(req);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "تعذّر الاتصال بقاعدة البيانات. حاول بعد قليل." }, { status: 500 });
  }
}

async function login(req: Request) {
  if (!(await authConfigured())) {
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
  const version = await checkPassword(pass);
  if (version === null) {
    recordFail(key);
    return NextResponse.json({ error: "كلمة المرور غير صحيحة" }, { status: 401 });
  }
  clearFails(key);
  const res = NextResponse.json({ admin: true });
  res.cookies.set(COOKIE_NAME, makeToken(version), cookieOptions());
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ admin: false });
  res.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}
