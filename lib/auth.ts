import crypto from "crypto";
import { cookies } from "next/headers";
import { getCredential, verifyHash } from "./credential";
import { ADMIN_IDLE_TIMEOUT_MS } from "./session";

export const COOKIE_NAME = "iag_admin";

const DEFAULT_PASSWORD = "admin123";
const DEFAULT_SECRET = "dev-secret-change-me";
const EXAMPLE_SECRET = "غيّر-هذه-القيمة-لنص-عشوائي-طويل"; // القيمة الموجودة في .env.example

const prod = () => process.env.NODE_ENV === "production";

const secretOk = () => {
  const s = process.env.AUTH_SECRET;
  return Boolean(
    s && s.length >= 16 && s !== DEFAULT_SECRET && s !== EXAMPLE_SECRET,
  );
};
const envPasswordOk = () => {
  const p = process.env.ADMIN_PASSWORD;
  return Boolean(p && p !== DEFAULT_PASSWORD);
};

// في التطوير نسمح بالقيم الافتراضية للتجربة. في الإنتاج لا يعمل الدخول إلا بسرّ حقيقي،
// وبكلمة مرور حقيقية: إما محفوظة في قاعدة البيانات (بعد تغييرها من اللوحة) أو ADMIN_PASSWORD
export async function authConfigured(): Promise<boolean> {
  if (!prod()) return true;
  if (!secretOk()) return false;
  if (envPasswordOk()) return true;
  return (await getCredential()) !== null;
}

const secret = () => process.env.AUTH_SECRET || DEFAULT_SECRET;
const envPassword = () => process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;

const sign = (v: string) =>
  crypto.createHmac("sha256", secret()).update(v).digest("hex");
const sha = (v: string) => crypto.createHash("sha256").update(v).digest();

// يرجع رقم الجلسة عند النجاح (0 = كلمة المرور من البيئة)، أو null عند الفشل
export async function checkPassword(input: string): Promise<number | null> {
  if (!(await authConfigured())) return null;
  const cred = await getCredential();
  if (cred)
    return verifyHash(input, cred.passwordHash) ? cred.sessionVersion : null;
  return crypto.timingSafeEqual(sha(input), sha(envPassword())) ? 0 : null;
}

// الرمز: انتهاء.رقم_الجلسة.توقيع. تغيير كلمة المرور يرفع الرقم فيبطل كل رمز قديم
export function makeToken(version: number): string {
  const body = `${Date.now() + ADMIN_IDLE_TIMEOUT_MS}.${version}`;
  return `${body}.${sign(body)}`;
}

export async function verifyToken(token?: string): Promise<boolean> {
  if (!token) return false;
  const [exp, ver, sig] = token.split(".");
  if (!exp || !ver || !sig) return false;
  const expected = sign(`${exp}.${ver}`);
  if (expected.length !== sig.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig)))
    return false;
  if (!(Number(exp) > Date.now())) return false;
  if (!(await authConfigured())) return false;
  const cred = await getCredential();
  return Number(ver) === (cred ? cred.sessionVersion : 0);
}

export async function refreshToken(token?: string): Promise<string | null> {
  if (!(await verifyToken(token)) || !token) return null;
  const version = Number(token.split(".")[1]);
  return Number.isSafeInteger(version) ? makeToken(version) : null;
}

export async function isAdmin(): Promise<boolean> {
  try {
    const jar = await cookies();
    return await verifyToken(jar.get(COOKIE_NAME)?.value);
  } catch {
    return false; // عطل في قاعدة البيانات: نرفض ولا نسمح
  }
}

export const cookieMaxAge = ADMIN_IDLE_TIMEOUT_MS / 1000;
export const cookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: prod(),
  path: "/",
  maxAge: cookieMaxAge,
});
