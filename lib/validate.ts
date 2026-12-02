import { SEASONS } from "./types";
import { fromGazaDate } from "./offers";
import { isValidTheme } from "./slideColor";
import type { Branch, Offer, Category, InventoryRow, Product, ProductColor, Season, Settings, Slide, SlideTheme } from "./types";

type Body = Record<string, unknown>;
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const str = (v: unknown, max = 300) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

const price = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : NaN;
};

// شكل الموديل بعد التحقق، جاهزاً للحفظ
export type ProductInput = Omit<Product, "id" | "createdAt" | "oldPrice" | "stock"> & { oldPrice: number | null };

export function cleanProduct(b: Body, categories: Category[], branches: Branch[]): Result<ProductInput> {
  const name = str(b.name, 120);
  if (!name) return { ok: false, error: "اسم الموديل مطلوب" };

  const categoryId = str(b.categoryId, 60);
  if (!categories.some((c) => c.id === categoryId))
    return { ok: false, error: "اختر تصنيفاً صحيحاً" };

  const pr = price(b.price);
  if (Number.isNaN(pr) || pr <= 0) return { ok: false, error: "السعر غير صحيح" };

  let oldPrice: number | undefined;
  if (b.oldPrice !== undefined && b.oldPrice !== null && b.oldPrice !== "") {
    const op = price(b.oldPrice);
    if (Number.isNaN(op)) return { ok: false, error: "السعر القديم غير صحيح" };
    if (op > pr) oldPrice = op;
  }

  const sizes = (Array.isArray(b.sizes) ? b.sizes : str(b.sizes, 200).split(/[,،\s]+/))
    .map((s) => str(s, 12))
    .filter(Boolean)
    .slice(0, 12);

  const image = typeof b.image === "string" ? b.image.trim() : "";
  if (image.length > 600) return { ok: false, error: "رابط الصورة طويل جداً" };
  if (image && !/^https?:\/\//.test(image))
    return { ok: false, error: "رابط الصورة غير صالح" };

  // المخزون: صف لكل (فرع، مقاس). نقبل فقط فرعاً موجوداً ومقاساً من مقاسات الموديل
  // وعدداً صحيحاً من 0 إلى 999. الخانة الفارغة لا تُخزَّن.
  const inventory: InventoryRow[] = [];
  const seen = new Set<string>();
  for (const raw of Array.isArray(b.inventory) ? b.inventory : []) {
    const r = (raw && typeof raw === "object" ? raw : {}) as Body;
    const branchId = str(r.branchId, 60);
    const size = str(r.size, 12);
    if (!branches.some((x) => x.id === branchId) || !sizes.includes(size)) continue;
    if (r.quantity === "" || r.quantity === null || r.quantity === undefined) continue;
    const quantity = Number(r.quantity);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 999)
      return { ok: false, error: `الكمية للمقاس ${size} غير صالحة (0 إلى 999)` };
    const key = `${branchId}|${size}`;
    if (seen.has(key)) continue; // نفس الخانة مرتين: نأخذ الأولى
    seen.add(key);
    inventory.push({ branchId, size, quantity });
  }

  const colors = cleanColors(b.colors);
  if (typeof colors === "string") return { ok: false, error: colors };

  // أي قيمة غير معروفة للموسم تتحول إلى "all" بدل أن نرفض الطلب
  const season: Season = SEASONS.some((s) => s.id === b.season) ? (b.season as Season) : "all";

  return {
    ok: true,
    value: {
      name,
      categoryId,
      season,
      inventory,
      colors,
      price: pr,
      oldPrice: oldPrice ?? null,
      sizes,
      description: str(b.description, 500),
      image,
      isNew: b.isNew === true,
    },
  };
}

// يرجع قائمة الألوان النظيفة، أو نصاً فيه رسالة الخطأ
function cleanColors(v: unknown): ProductColor[] | string {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) return "قائمة الألوان غير صالحة";
  if (v.length > 12) return "الحد الأقصى 12 لوناً للموديل";
  const out: ProductColor[] = [];
  for (const raw of v) {
    const c = (raw && typeof raw === "object" ? raw : {}) as Body;
    const name = str(c.name, 30);
    if (!name) return "اسم اللون مطلوب لكل لون";
    const hex = typeof c.hex === "string" && /^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex.toLowerCase() : "";
    if (!hex) return `لون «${name}» غير صالح`;
    const image = typeof c.image === "string" ? c.image.trim() : "";
    if (image.length > 600 || (image && !/^https?:\/\//.test(image)))
      return `صورة لون «${name}» غير صالحة`;
    out.push({ name, hex, image });
  }
  return out;
}

export function cleanCategory(b: Body): Result<Omit<Category, "id">> {
  const name = str(b.name, 40);
  if (!name) return { ok: false, error: "اسم التصنيف مطلوب" };
  return { ok: true, value: { name } };
}


export function cleanSlide(b: Body): Result<Omit<Slide, "id">> {
  const title = str(b.title, 90);
  if (!title) return { ok: false, error: "عنوان الشريحة مطلوب" };
  const theme: SlideTheme = isValidTheme(b.theme) ? (b.theme as string).toLowerCase() : "forest";
  const target = str(b.target, 80) || "#products";
  if (!/^(#[\w-]*|https?:\/\/.+)$/.test(target))
    return { ok: false, error: "رابط الزر يبدأ بـ # أو https://" };
  return {
    ok: true,
    value: {
      title,
      tag: str(b.tag, 40),
      subtitle: str(b.subtitle, 200),
      cta: str(b.cta, 30) || "تصفّح",
      target,
      theme,
    },
  };
}

// الموقع على الخريطة: إما خط عرض وطول معاً أو لا شيء
export function cleanBranch(b: Body): Result<Omit<Branch, "id">> {
  const name = str(b.name, 60);
  if (!name) return { ok: false, error: "اسم الفرع مطلوب" };

  const empty = (v: unknown) => v === null || v === undefined || v === "";
  let lat: number | null = null;
  let lng: number | null = null;
  if (!empty(b.lat) || !empty(b.lng)) {
    lat = Number(b.lat);
    lng = Number(b.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return { ok: false, error: "موقع الفرع على الخريطة غير صحيح" };
  }
  return { ok: true, value: { name, details: str(b.details, 120), lat, lng } };
}

// العرض: التواريخ تصل من الأدمن كنص "YYYY-MM-DD" ونحوّلها لحظات بتوقيت غزة
// (البداية أول اليوم، والنهاية آخره). نقبل فقط موديلات موجودة فعلاً.
export type OfferInput = Omit<Offer, "id">;
export function cleanOffer(b: Body, productIds: string[]): Result<OfferInput> {
  const title = str(b.title, 80);
  if (!title) return { ok: false, error: "عنوان العرض مطلوب" };

  const discount = Number(b.discount);
  if (!Number.isInteger(discount) || discount < 1 || discount > 90)
    return { ok: false, error: "نسبة الخصم رقم صحيح من 1 إلى 90" };

  const startsAt = fromGazaDate(typeof b.startDate === "string" ? b.startDate : "", false);
  const endsAt = fromGazaDate(typeof b.endDate === "string" ? b.endDate : "", true);
  if (Number.isNaN(startsAt) || Number.isNaN(endsAt)) return { ok: false, error: "تاريخ البداية والنهاية مطلوبان" };
  if (endsAt <= startsAt) return { ok: false, error: "تاريخ النهاية يجب أن يكون بعد البداية" };

  const known = new Set(productIds);
  const ids = [...new Set((Array.isArray(b.productIds) ? b.productIds : []).map((x) => str(x, 60)))].filter((x) => known.has(x));
  if (ids.length === 0) return { ok: false, error: "اختر موديلاً واحداً على الأقل" };

  return {
    ok: true,
    value: { title, description: str(b.description, 300), discount, startsAt, endsAt, active: b.active !== false, productIds: ids },
  };
}

const url = (v: unknown) => {
  const s = str(v, 300);
  return s === "" || /^https?:\/\//.test(s) ? s : null;
};

export function cleanSettings(b: Body): Result<Settings> {
  const facebook = url(b.facebook);
  const instagram = url(b.instagram);
  if (facebook === null || instagram === null)
    return { ok: false, error: "روابط فيسبوك وإنستغرام تبدأ بـ https://" };
  const whatsapp = str(b.whatsapp, 20).replace(/[^\d]/g, "");
  return {
    ok: true,
    value: {
      storeName: str(b.storeName, 60) || "سنتر اياد ابو غالي",
      tagline: str(b.tagline, 160),
      whatsapp,
      phone: str(b.phone, 30),
      phone2: str(b.phone2, 30),
      phone3: str(b.phone3, 30),
      facebook,
      instagram,
      hours: str(b.hours, 120),
      announcement: str(b.announcement, 140),
      announcementOn: b.announcementOn === true,
    },
  };
}
