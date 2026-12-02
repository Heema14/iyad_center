// طبقة الاتصال بـ Supabase: GraphQL (pg_graphql) + Storage.
// كل الاستدعاءات تتم من الخادم فقط، والمفاتيح لا تصل للمتصفح.

import "server-only";

export class NotConfiguredError extends Error {}

const baseUrl = () => (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");

export const isConfigured = () =>
  Boolean(baseUrl() && process.env.SUPABASE_ANON_KEY);

function headers(key: string, extra: Record<string, string> = {}) {
  const h: Record<string, string> = { apikey: key, ...extra };
  // المفاتيح القديمة JWT تُرسل أيضاً كـ Bearer، أما sb_publishable / sb_secret فلا
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}

function keyFor(admin: boolean) {
  const key = admin
    ? process.env.SUPABASE_SERVICE_ROLE_KEY
    : process.env.SUPABASE_ANON_KEY;
  if (!baseUrl() || !key)
    throw new NotConfiguredError("Supabase is not configured");
  return key;
}

export async function gql<T>(
  query: string,
  variables: Record<string, unknown> = {},
  admin = false,
): Promise<T> {
  const key = keyFor(admin);
  const res = await fetch(`${baseUrl()}/graphql/v1`, {
    method: "POST",
    headers: headers(key, { "Content-Type": "application/json" }),
    body: JSON.stringify({ query, variables }),
    // للأدمن: بدون كاش لقراءة التعديلات فوراً. للزوار: كاش ذكي مع إعادة تحقق لسرعة فائقة
    ...(admin
      ? { cache: "no-store" as const }
      : { next: { revalidate: 60, tags: ["public-db"] } }),
  });
  if (!res.ok) throw new Error(`GraphQL HTTP ${res.status}`);
  const json = (await res.json()) as {
    data?: T;
    errors?: { message: string }[];
  };
  if (json.errors?.length)
    throw new Error(json.errors.map((e) => e.message).join("; "));
  return json.data as T;
}

// حذف صور من Storage (فقط الروابط التي تخص مخزننا). الفشل لا يوقف الحفظ: تبقى صورة يتيمة لا أكثر
export async function removeImages(urls: string[]) {
  try {
    const prefix = `${baseUrl()}/storage/v1/object/public/products/`;
    const names = urls
      .filter((u) => u.startsWith(prefix))
      .map((u) => u.slice(prefix.length))
      .filter((n) => /^[\w.-]+$/.test(n)); // اسم ملف عادي فقط، بدون مسارات
    if (names.length === 0) return;
    const res = await fetch(`${baseUrl()}/storage/v1/object/products`, {
      method: "DELETE",
      headers: headers(keyFor(true), { "Content-Type": "application/json" }),
      body: JSON.stringify({ prefixes: names }),
    });
    if (!res.ok) console.warn(`Storage delete HTTP ${res.status}`);
  } catch (e) {
    console.warn("Storage delete failed", e);
  }
}

export async function uploadImage(
  name: string,
  data: ArrayBuffer,
  contentType: string,
) {
  const key = keyFor(true);
  const res = await fetch(`${baseUrl()}/storage/v1/object/products/${name}`, {
    method: "POST",
    headers: headers(key, { "Content-Type": contentType, "x-upsert": "false" }),
    body: data,
  });
  if (!res.ok) throw new Error(`Storage HTTP ${res.status}`);
  return `${baseUrl()}/storage/v1/object/public/products/${name}`;
}
