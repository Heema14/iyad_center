import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAdmin } from "@/lib/auth";
import {
  deleteItem,
  deleteProduct,
  itemName,
  listBranches,
  listCategories,
  listProductIds,
  logActivity,
  updateItem,
  updateOffer,
  updateProduct,
} from "@/lib/db";
import { fail, guard } from "@/lib/api";
import {
  cleanBranch,
  cleanCategory,
  cleanOffer,
  cleanProduct,
  cleanSlide,
} from "@/lib/validate";
import { COLLECTIONS, type Collection } from "@/lib/types";

type Ctx = { params: Promise<{ collection: string; id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PUT(req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);

  const { collection, id } = await params;
  if (!COLLECTIONS.includes(collection as Collection) || !UUID.test(id))
    return fail("غير موجود", 404);
  const kind = collection as Collection;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return fail("بيانات غير صالحة", 400);

  return guard(async () => {
    if (kind === "products") {
      const r = cleanProduct(
        body,
        await listCategories(),
        await listBranches(),
      );
      if (!r.ok) return fail(r.error, 400);
      if (!(await updateProduct(id, r.value))) return fail("غير موجود", 404);
      await logActivity("update", "products", r.value.name);
      revalidatePath("/");
      revalidateTag("public-db"); // يمسح كاش الزوار فوراً
      return NextResponse.json({ id });
    }

    if (kind === "offers") {
      const r = cleanOffer(body, await listProductIds());
      if (!r.ok) return fail(r.error, 400);
      if (!(await updateOffer(id, r.value))) return fail("غير موجود", 404);
      await logActivity("update", "offers", r.value.title);
      revalidatePath("/", "layout");
      revalidateTag("public-db"); // يمسح كاش الزوار فوراً
      return NextResponse.json({ id });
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

    if (!(await updateItem(kind, id, value))) return fail("غير موجود", 404);
    await logActivity("update", kind, String(value.name ?? value.title ?? ""));
    revalidatePath("/");
    revalidateTag("public-db"); // يمسح كاش الزوار فوراً
    return NextResponse.json({ id });
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);

  const { collection, id } = await params;
  if (!COLLECTIONS.includes(collection as Collection) || !UUID.test(id))
    return fail("غير موجود", 404);

  return guard(async () => {
    const name = await itemName(collection as Collection, id); // نحتاجه للسجل قبل أن يُحذف
    const r =
      collection === "products"
        ? (await deleteProduct(id), "ok" as const)
        : await deleteItem(collection as Collection, id);
    if (r === "in-use")
      return fail(
        "لا يمكن حذف تصنيف فيه موديلات. انقل الموديلات أو احذفها أولاً.",
        409,
      );
    await logActivity("delete", collection as Collection, name);
    revalidatePath("/");
    revalidateTag("public-db"); // يمسح كاش الزوار فوراً
    return NextResponse.json({ ok: true });
  });
}
