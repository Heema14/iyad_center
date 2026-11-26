import crypto from "crypto";
import { cookies } from "next/headers";

export const COOKIE_NAME = "iag_admin";
const WEEK = 7 * 24 * 60 * 60 * 1000;

const DEFAULT_PASSWORD = "admin123";
const DEFAULT_SECRET = "dev-secret-change-me";
const EXAMPLE_SECRET = "غيّر-هذه-القيمة-لنص-عشوائي-طويل"; // القيمة الموجودة في .env.example

// في التطوير نسمح بالقيم الافتراضية للتجربة. في الإنتاج (next build / next start)
// لا يعمل تسجيل الدخول إلا بكلمة مرور وسرّ حقيقيين، حتى لا يدخل أي أحد بالقيم المعروفة
export function authConfigured(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  const p = process.env.ADMIN_PASSWORD;
  const s = process.env.AUTH_SECRET;
  return Boolean(p && p !== DEFAULT_PASSWORD && s && s.length >= 16 && s !== DEFAULT_SECRET && s !== EXAMPLE_SECRET);
}

const secret = () => process.env.AUTH_SECRET || DEFAULT_SECRET;
const password = () => process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;

const sign = (v: string) =>
  crypto.createHmac("sha256", secret()).update(v).digest("hex");

export function checkPassword(input: string): boolean {
  if (!authConfigured()) return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(password()).digest();
  return crypto.timingSafeEqual(a, b);
}

export function makeToken(): string {
  const exp = String(Date.now() + WEEK);
  return `${exp}.${sign(exp)}`;
}

export function verifyToken(token?: string): boolean {
  if (!token || !authConfigured()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig) return false;
  const expected = sign(exp);
  if (expected.length !== sig.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return false;
  return Number(exp) > Date.now();
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  return verifyToken(jar.get(COOKIE_NAME)?.value);
}

export const cookieMaxAge = WEEK / 1000;
