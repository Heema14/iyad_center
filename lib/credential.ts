// كلمة مرور الأدمن المحفوظة في قاعدة البيانات (مشفّرة بـ scrypt). تقرأ وتكتب بمفتاح service_role من الخادم فقط.
// إن لم يوجد صف في الجدول نستعمل ADMIN_PASSWORD من متغيرات البيئة كالسابق (أول دخول).
import crypto from "crypto";
import { gql, NotConfiguredError } from "./supabase";

export type Credential = { passwordHash: string; sessionVersion: number };

// خطأ يعني أن جدول admin_credential غير موجود بعد (لم يُشغَّل schema.sql الجديد)
export const isMissingTable = (e: unknown) => e instanceof Error && /admin_?credential/i.test(e.message);

// كاش قصير حتى لا نسأل قاعدة البيانات مع كل طلب أدمن
let cache: { at: number; v: Credential | null } | null = null;
const TTL = 10_000;

export async function getCredential(fresh = false): Promise<Credential | null> {
  if (!fresh && cache && Date.now() - cache.at < TTL) return cache.v;
  let v: Credential | null = null;
  try {
    const d = await gql<{ adminCredentialCollection: { edges: { node: Credential }[] } }>(
      `query { adminCredentialCollection(first: 1) { edges { node { passwordHash sessionVersion } } } }`,
      {},
      true
    );
    v = d.adminCredentialCollection.edges[0]?.node ?? null;
  } catch (e) {
    // Supabase غير مضبوط أو الجدول غير موجود: نكمل بكلمة المرور من البيئة.
    // أي خطأ آخر (انقطاع مثلاً) نرميه: لا نسمح بالرجوع لكلمة قديمة بسبب عطل مؤقت
    if (!(e instanceof NotConfiguredError) && !isMissingTable(e)) throw e;
  }
  cache = { at: Date.now(), v };
  return v;
}

export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 64);
  return `s1$${salt.toString("hex")}$${h.toString("hex")}`;
}

export function verifyHash(pw: string, stored: string): boolean {
  const [v, s, h] = stored.split("$");
  if (v !== "s1" || !s || !h) return false;
  const a = crypto.scryptSync(pw, Buffer.from(s, "hex"), 64);
  const b = Buffer.from(h, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// يحفظ كلمة المرور الجديدة ويرفع رقم الجلسة، فتسقط كل الجلسات القديمة. يرجع الرقم الجديد
export async function changePassword(newPassword: string): Promise<number> {
  const passwordHash = hashPassword(newPassword);
  const current = await getCredential(true);
  if (current) {
    const sessionVersion = current.sessionVersion + 1;
    const d = await gql<{ updateAdminCredentialCollection: { affectedCount: number } }>(
      `mutation($set: AdminCredentialUpdateInput!) {
        updateAdminCredentialCollection(set: $set, filter: { id: { eq: 1 } }, atMost: 1) { affectedCount }
      }`,
      { set: { passwordHash, sessionVersion, updatedAt: new Date().toISOString() } },
      true
    );
    if (d.updateAdminCredentialCollection.affectedCount !== 1) throw new Error("password update failed");
    cache = null;
    return sessionVersion;
  }
  await gql(
    `mutation($o: AdminCredentialInsertInput!) {
      insertIntoAdminCredentialCollection(objects: [$o]) { affectedCount }
    }`,
    { o: { id: 1, passwordHash, sessionVersion: 1 } },
    true
  );
  cache = null;
  return 1;
}
