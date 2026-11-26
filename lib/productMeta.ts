import type { Metadata } from "next";
import { load } from "./load";

// صورة المعاينة: صور Supabase تمر عبر محسّن الصور في Next لتصغيرها (واتساب لا يعرض الصور الكبيرة)
function previewImage(url: string): string {
  if (!url) return "/logo.png";
  try {
    const host = new URL(process.env.SUPABASE_URL ?? "").hostname;
    if (new URL(url).hostname === host) return `/_next/image?url=${encodeURIComponent(url)}&w=1200&q=75`;
  } catch {
    /* رابط غير صالح أو نسبي: نستعمله كما هو */
  }
  return url;
}

// رقم اللون من الرابط: عدد صحيح >= 0، وإلا undefined
export function parseColor(raw: string | undefined): number | undefined {
  return raw !== undefined && /^\d{1,2}$/.test(raw) ? Number(raw) : undefined;
}

// color: رقم اللون المشارَك (رابط /product/ID/c/N). صورة المعاينة تصير صورة هذا اللون
export async function productMetadata(id: string, color?: number): Promise<Metadata> {
  const { products, settings } = await load();
  const p = products.find((x) => x.id === id);
  if (!p) return { title: settings.storeName };

  const c = color !== undefined ? p.colors[color] : undefined;
  const base = `/product/${p.id}`;
  const url = c ? `${base}/c/${color}` : base;
  const title = `${p.name}${c ? ` (${c.name})` : ""} | ${settings.storeName}`;
  const price = `${p.price.toLocaleString("en-US")} ₪`;
  const extra = p.description ? ` · ${p.description.slice(0, 120)}` : "";
  const description = `${p.name}${c ? ` - اللون ${c.name}` : ""} بسعر ${price}${extra}`;
  const images = [{ url: previewImage(c?.image || p.image), alt: p.name }]; // لون بدون صورة يرجع للصورة الرئيسية
  return {
    title,
    description,
    alternates: { canonical: base }, // صفحة اللون نسخة من الصفحة الأصلية
    robots: c ? { index: false } : undefined,
    openGraph: { type: "website", siteName: settings.storeName, locale: "ar_AR", url, title, description, images },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}
