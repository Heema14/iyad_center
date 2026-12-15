import { NextResponse } from "next/server";
import { itemName, logOrderRequest } from "@/lib/db";
import { clientKey } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// حد بسيط ضد التلاعب بالعدّاد: 20 ضغطة لكل عنوان كل 10 دقائق (في ذاكرة الخادم)
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < 10 * 60_000);
  if (list.length >= 20) return true;
  list.push(now);
  hits.set(key, list);
  if (hits.size > 2000) for (const [k, v] of hits) if (!v.some((t) => now - t < 10 * 60_000)) hits.delete(k);
  return false;
}

// عام (بدون تسجيل دخول): يستدعيه المتصفح عند الضغط على زر واتساب. دائماً يردّ 204 حتى لا يتأثر الزبون
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const productId = typeof body?.productId === "string" && UUID.test(body.productId) ? body.productId : null;
  const kind = body?.kind === "inquiry" ? "inquiry" : body?.kind === "order" ? "order" : null;
  const source = body?.source === "card" ? "card" : body?.source === "page" ? "page" : null;
  if (!productId || !kind || !source || limited(clientKey(req))) return new NextResponse(null, { status: 204 });

  try {
    // الاسم من قاعدة البيانات لا من المتصفح (لا نصدّق ما يرسله الزائر). موديل غير موجود = لا نسجّل
    const productName = await itemName("products", productId);
    if (productName) await logOrderRequest({ productId, productName, kind, source });
  } catch (e) {
    console.warn("order tracking failed", e);
  }
  return new NextResponse(null, { status: 204 });
}
