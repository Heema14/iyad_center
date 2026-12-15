import { NextResponse } from "next/server";
import { addSuggestion } from "@/lib/db";
import { clientKey } from "@/lib/rateLimit";
import { fail, guard } from "@/lib/api";

export const dynamic = "force-dynamic";

// حد ضد الإزعاج: 3 رسائل لكل عنوان كل ساعة (في ذاكرة الخادم)
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 3_600_000);
  if (list.length >= 3) return true;
  list.push(now);
  hits.set(key, list);
  if (hits.size > 2000) for (const [k, v] of hits) if (!v.some((t) => now - t < 3_600_000)) hits.delete(k);
  return false;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// عام (بدون تسجيل دخول): فورم الاقتراحات في «من نحن»
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return fail("بيانات غير صالحة", 400);

  // حقل مخفي (website) لا يعبّيه إلا البوتات: نتظاهر بالنجاح ولا نحفظ شيئاً
  if (typeof b.website === "string" && b.website.trim() !== "") return NextResponse.json({ ok: true });

  const name = typeof b.name === "string" ? b.name.trim() : "";
  const email = typeof b.email === "string" ? b.email.trim() : "";
  const message = typeof b.message === "string" ? b.message.trim() : "";
  if (name.length < 2 || name.length > 60) return fail("اكتب اسمك (2 إلى 60 حرفاً).", 400);
  if (email.length > 120 || !EMAIL.test(email)) return fail("اكتب بريداً إلكترونياً صحيحاً.", 400);
  if (message.length < 5 || message.length > 1000) return fail("اكتب رسالتك (5 إلى 1000 حرف).", 400);
  if (limited(clientKey(req))) return fail("أرسلت عدة رسائل، حاول مرة أخرى لاحقاً.", 429);

  return guard(async () => {
    await addSuggestion({ name, email, message });
    return NextResponse.json({ ok: true });
  });
}
