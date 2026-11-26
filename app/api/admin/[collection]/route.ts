import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { createItem, createOffer, createProduct, listBranches, listCategories, listProductIds, logActivity } from "@/lib/db";
import { fail, guard } from "@/lib/api";
import { cleanBranch, cleanCategory, cleanOffer, cleanProduct, cleanSlide } from "@/lib/validate";
import { COLLECTIONS, type Collection } from "@/lib/types";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ collection: string }> }
) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);

  const { collection } = await params;
  if (!COLLECTIONS.includes(collection as Collection)) return fail("غير موجود", 404);
  const kind = collection as Collection;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("بيانات غير صالحة", 400);

  return guard(async () => {
    // الموديل له مسار خاص لأن حفظه يشمل ألوانه أيضاً
    if (kind === "products") {
      const r = cleanProduct(body, await listCategories(), await listBranches());
      if (!r.ok) return fail(r.error, 400);
      const created = await createProduct(r.value);
      await logActivity("create", "products", r.value.name);
      revalidatePath("/");
      revalidateTag("public-db"); // يمسح كاش الزوار فوراً
      return NextResponse.json(created, { status: 201 });
    }

    // العرض له مسار خاص لأن حفظه يشمل ربطه بموديلاته
    if (kind === "offers") {
      const r = cleanOffer(body, await listProductIds());
      if (!r.ok) return fail(r.error, 400);
      const created = await createOffer(r.value);
      await logActivity("create", "offers", r.value.title);
      revalidatePath("/", "layout"); // العروض تغيّر الأسعار في كل الصفحات
      revalidateTag("public-db"); // يمسح كاش الزوار فوراً
      return NextResponse.json(created, { status: 201 });
    }

    let value: Record<string, unknown>;

    if (kind === "categories") {
      const r = cleanCategory(body);
      if (!r.ok) return fail(r.error, 400);
      value = r.value;
    } else if (kind === "branches") {
      const r = cleanBranch(body);
      if (!r.ok) return fail(r.error, 400);
      value = r.value;
    } else {
      const r = cleanSlide(body);
      if (!r.ok) return fail(r.error, 400);
      value = r.value;
    }

    const created = await createItem(kind, value);
    await logActivity("create", kind, String(value.name ?? value.title ?? ""));
    revalidatePath("/");
    revalidateTag("public-db"); // يمسح كاش الزوار فوراً
    return NextResponse.json(created, { status: 201 });
  });
}
