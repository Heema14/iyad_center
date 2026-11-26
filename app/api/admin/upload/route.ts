import { NextResponse } from "next/server";
import crypto from "crypto";
import { isAdmin } from "@/lib/auth";
import { fail, guard } from "@/lib/api";
import { uploadImage } from "@/lib/supabase";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("غير مصرح", 401);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return fail("لم يتم اختيار صورة", 400);

  const ext = TYPES[file.type];
  if (!ext) return fail("الصيغ المسموحة: JPG وPNG وWebP", 400);
  if (file.size > 3_000_000) return fail("حجم الصورة أكبر من 3 ميغابايت", 400);

  return guard(async () => {
    const url = await uploadImage(`${crypto.randomUUID()}.${ext}`, await file.arrayBuffer(), file.type);
    return NextResponse.json({ url });
  });
}
