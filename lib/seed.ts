import { sumStock } from "./types";
import type { DB, InventoryRow, Product } from "./types";

const now = Date.now();
const day = 86_400_000;

// الموسم الافتراضي "all"؛ نمرّر season في extra فقط للموديلات الصيفية أو الشتوية
function p(
  i: number,
  name: string,
  categoryId: string,
  price: number,
  sizes: string[],
  description: string,
  extra: Partial<Product> = {}
): Product {
  const prod: Product = {
    id: `p${i}`,
    name,
    categoryId,
    price,
    sizes,
    description,
    image: "",
    isNew: false,
    season: "all",
    stock: {},
    inventory: [],
    colors: [],
    createdAt: now - i * day,
    ...extra,
  };
  prod.stock = sumStock(prod.sizes, prod.inventory); // الكميات الكلية تُحسب من المخزون
  return prod;
}

// مخزون تجريبي: inv("b1", { S: 2, M: 0 }) = كميات فرع واحد
const inv = (branchId: string, q: Record<string, number>): InventoryRow[] =>
  Object.entries(q).map(([size, quantity]) => ({ branchId, size, quantity }));

const lengths = ["52", "54", "56", "58", "60"]; // مقاسات العبايات حسب الطول
const std = ["S", "M", "L", "XL"];

// بيانات تجريبية للعرض: يستبدلها الأدمن بموديلات المحل الحقيقية
export const seed: DB = {
  settings: {
    storeName: "سنتر اياد ابو غالي",
    tagline: "عبايات وجلابيات وأطقم واسواريهات وبلايز نسائية، صيفي وشتوي",
    whatsapp: "972597911191",
    phone: "+972 59 791 1191",
    phone2: "+972 59 898 5888",
    phone3: "0599417651",
    facebook: "https://www.facebook.com/share/18UhsqwHbR/?mibextid=wwXIfr",
    instagram: "https://www.instagram.com/abo_ghalystore?exln=bjVqN256Z3p6eXVz&utm_source=qr",
    hours: "يومياً ما عدا الجمعة، من 9:30 صباحاً حتى 7:00 مساءً",
    announcement: "متوفر أيضاً توصيل أونلاين · اطلبي عبر واتساب",
    announcementOn: true,
  },
  // إحداثيات تقريبية للمنطقة فقط: يضبطها الأدمن بدقة من الخريطة
  // عرض تجريبي على الموديلات الشتوية، ينتهي بعد 20 يوماً من تشغيل الموقع
  offers: [
    {
      id: "o1",
      title: "عروض الشتاء",
      description: "خصم على عبايات وجلابيات وأطقم الشتاء لفترة محدودة.",
      discount: 15,
      startsAt: now - day,
      endsAt: now + 20 * day,
      active: true,
      productIds: ["p3", "p6", "p9", "p12", "p15"],
    },
  ],
  branches: [
    { id: "b1", name: "الرمال", details: "مقابل كافي لانوفا", lat: 31.523, lng: 34.442 },
    { id: "b2", name: "عمر المختار", details: "بعد سوق العملة", lat: 31.517, lng: 34.456 },
    { id: "b3", name: "النصيرات", details: "مقابل برج الساعة", lat: 31.447, lng: 34.393 },
  ],
  categories: [
    { id: "abayas", name: "عبايات" },
    { id: "jalabiyas", name: "جلابيات" },
    { id: "sets", name: "أطقم" },
    { id: "soirees", name: "اسواريهات" },
    { id: "blouses", name: "بلايز" },
  ],
  slides: [
    {
      id: "s1",
      tag: "وصل حديثاً",
      title: "عبايات وجلابيات بتصاميم جديدة",
      subtitle: "قصّات محتشمة وأقمشة مريحة تناسب كل المناسبات.",
      cta: "تصفّح الموديلات",
      target: "#products",
      theme: "forest",
    },
    {
      id: "s2",
      tag: "تشكيلة الشتاء",
      title: "دفء وأناقة مع عبايات وأطقم الشتاء",
      subtitle: "أقمشة صوف ومخمل مبطّنة بتدفّي بدون ثقل.",
      cta: "شاهد الشتوي",
      target: "#products",
      theme: "ink",
    },
    {
      id: "s3",
      tag: "للمناسبات",
      title: "اسواريهات بتطريز وساتان وشيفون",
      subtitle: "أكمام طويلة وقصّات محتشمة لإطلالة مميزة.",
      cta: "شاهد الاسواريهات",
      target: "#products",
      theme: "gold",
    },
  ],
  products: [
    p(1, "عباية كريب سوداء", "abayas", 249, lengths, "عباية كريب بقصّة واسعة وأكمام مريحة للاستعمال اليومي.", {
      // ألوان تجريبية بدون صور: تظهر كنقاط فقط. الأدمن يضيف صورة لكل لون
      colors: [
        { name: "أسود", hex: "#1a1a1a", image: "" },
        { name: "كحلي", hex: "#1f2a44", image: "" },
        { name: "رمادي", hex: "#8a8d91", image: "" },
      ],
    }),
    p(2, "عباية مطرزة الأكمام", "abayas", 329, lengths, "عباية بتطريز ناعم على الأكمام والصدر.", {
      oldPrice: 389,
      // ليست في النصيرات، وفي عمر المختار لم يبقَ إلا مقاس واحد
      inventory: [...inv("b1", { "52": 3, "54": 2, "56": 1, "58": 0, "60": 0 }), ...inv("b2", { "52": 2, "54": 0, "56": 0, "58": 0, "60": 0 })],
    }),
    p(3, "عباية صوف شتوية مبطنة", "abayas", 359, lengths, "قماش صوف دافئ مع بطانة، يدفّي في البرد بدون ثقل.", { isNew: true, season: "winter" }),
    p(4, "عباية كتان صيفية", "abayas", 219, lengths, "كتان خفيف يسمح بالتهوية في الأيام الحارة.", { isNew: true, season: "summer" }),
    p(5, "جلابية قطن مطبوعة", "jalabiyas", 189, std, "جلابية قطن بطبعة هادئة وجيوب جانبية.", { season: "summer" }),
    p(6, "جلابية مخمل شتوية", "jalabiyas", 279, std, "مخمل ناعم بأكمام طويلة وياقة مرتفعة.", { isNew: true, season: "winter" }),
    p(7, "جلابية سادة بسحاب", "jalabiyas", 199, std, "جلابية سادة بسحاب أمامي وقصّة عملية.", {
      oldPrice: 239,
      inventory: [
        ...inv("b1", { S: 0, M: 2, L: 4, XL: 3 }),
        ...inv("b2", { S: 0, M: 1, L: 0, XL: 2 }),
        ...inv("b3", { S: 0, M: 0, L: 3, XL: 1 }),
      ],
    }),
    p(8, "طقم تونيك وبنطلون", "sets", 229, std, "تونيك طويل مع بنطلون واسع من نفس القماش."),
    p(9, "طقم ثلاث قطع شتوي", "sets", 299, std, "جاكيت وبلوزة وتنورة من قماش دافئ.", { isNew: true, season: "winter" }),
    p(10, "طقم لينن صيفي", "sets", 209, std, "لينن خفيف بلون فاتح مناسب للصيف.", { oldPrice: 249, season: "summer" }),
    p(11, "اسواريه ساتان بأكمام", "soirees", 399, std, "ساتان لامع بقصّة محتشمة وأكمام طويلة.", {
      isNew: true,
      // متوفر في فرعي غزة فقط (بدون النصيرات)
      inventory: [...inv("b1", { S: 3, M: 2, L: 2, XL: 1 }), ...inv("b2", { S: 2, M: 2, L: 1, XL: 2 })],
    }),
    p(12, "اسواريه مخمل طويل", "soirees", 449, std, "مخمل فاخر لمناسبات الشتاء.", { season: "winter", inventory: inv("b1", { S: 0, M: 0, L: 0, XL: 0 }) }),
    p(13, "اسواريه شيفون مطرز", "soirees", 429, std, "شيفون مطرز بطبقات خفيفة للمناسبات الصيفية.", { oldPrice: 499, season: "summer" }),
    p(14, "بلوزة شيفون واسعة", "blouses", 89, std, "بلوزة شيفون بقصّة واسعة وأكمام طويلة.", { season: "summer" }),
    p(15, "بلوزة صوف بياقة", "blouses", 119, std, "صوف ناعم بياقة عالية.", { isNew: true, season: "winter" }),
    p(16, "بلوزة ساتان بكشكش", "blouses", 99, std, "بلوزة ساتان بكشكش عند الأكمام.", { oldPrice: 125 }),
  ],
};
