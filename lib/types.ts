export type Category = { id: string; name: string };

// المواسم: "all" تعني أن الموديل يناسب كل المواسم
export const SEASONS = [
  { id: "all", label: "كل المواسم" },
  { id: "summer", label: "صيفي" },
  { id: "winter", label: "شتوي" },
] as const;
export type Season = (typeof SEASONS)[number]["id"];

// لون للموديل: اسمه ونقطة اللون وصورة الموديل بهذا اللون (الصورة اختيارية)
export type ProductColor = { name: string; hex: string; image: string };

// صف من جدول product_inventory: كمية مقاس واحد في فرع واحد
export type InventoryRow = { branchId: string; size: string; quantity: number };

// مجموع الكمية لكل مقاس عبر كل الفروع. يُحسب من InventoryRow ولا يُخزَّن في القاعدة.
// الموديل بلا أي صف مخزون = "غير متتبَّع": stock فارغ ويظهر متوفراً.
// الموديل المتتبَّع: مقاس بلا صف = 0 = نفد.
export type Stock = Record<string, number>;
export const sumStock = (sizes: string[], rows: InventoryRow[]): Stock => {
  const out: Stock = {};
  if (rows.length === 0) return out;
  for (const s of sizes) out[s] = rows.filter((r) => r.size === s).reduce((n, r) => n + r.quantity, 0);
  return out;
};

export const LOW_STOCK = 2; // هذه الكمية (مجموع الفروع) أو أقل تظهر "آخر قطع"
export const isSoldOut = (stock: Stock, size: string) => stock[size] === 0;
export const isLow = (stock: Stock, size: string) => stock[size] > 0 && stock[size] <= LOW_STOCK;
export const isTracked = (p: { inventory: InventoryRow[] }) => p.inventory.length > 0;

// الفروع التي فيها قطع من الموديل (أو من مقاس محدد)
export const branchesWithStock = (p: { inventory: InventoryRow[] }, branches: Branch[], size?: string): Branch[] => {
  const ids = new Set(p.inventory.filter((r) => r.quantity > 0 && (!size || r.size === size)).map((r) => r.branchId));
  return branches.filter((b) => ids.has(b.id));
};

export type Product = {
  id: string;
  name: string;
  categoryId: string;
  price: number;
  oldPrice?: number;
  sizes: string[];
  stock: Stock; // محسوب من inventory
  inventory: InventoryRow[];
  colors: ProductColor[];
  description: string;
  image: string; // رابط أو data URL، فارغ = يعرض رسمة بديلة
  isNew: boolean;
  season: Season;
  createdAt: number;
};

// اسم قديم (forest | ink | gold) أو رمز لون مثل #7a1f3d. انظر lib/slideColor.ts
export type SlideTheme = string;

export type Slide = {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  target: string; // مثل #products
  theme: SlideTheme;
};

// فرع من فروع المحل. lat/lng فارغان = لم يُحدَّد موقعه على الخريطة بعد
export type Branch = {
  id: string;
  name: string;
  details: string; // وصف المكان، مثل: مقابل كافي لانوفا
  lat: number | null;
  lng: number | null;
};

// عرض: خصم بنسبة % على موديلات محددة بين تاريخين. التواريخ لحظات (ميلي ثانية)
export type Offer = {
  id: string;
  title: string;
  description: string;
  discount: number; // 1 إلى 90
  startsAt: number;
  endsAt: number;
  active: boolean; // مفتاح التفعيل من الأدمن
  productIds: string[];
};

// سجل عمليات الأدمن (بسيط: ماذا ومتى)
export type ActivityAction = "create" | "update" | "delete";
export type ActivityEntity = Collection | "settings";
export type ActivityLog = { id: string; action: ActivityAction; entity: ActivityEntity; name: string; createdAt: number };

export type Suggestion = { id: string; name: string; email: string; message: string; isRead: boolean; createdAt: number };

export type Settings = {
  storeName: string;
  tagline: string;
  whatsapp: string; // رقم دولي بدون + مثل 970590000000
  phone: string;
  phone2: string;
  phone3: string;
  facebook: string;
  instagram: string;
  hours: string;
  announcement: string; // نص الشريط المتحرك أعلى الموقع
  announcementOn: boolean; // إظهار الشريط للزوار
};

export type DB = {
  categories: Category[];
  products: Product[];
  slides: Slide[];
  branches: Branch[];
  offers: Offer[]; // للزائر: الفعّالة الآن فقط. للأدمن: كلها
  settings: Settings;
};

export const COLLECTIONS = ["products", "categories", "slides", "branches", "offers"] as const;
export type Collection = (typeof COLLECTIONS)[number];
