import { sumStock } from "./types";
import { applyOffers, isLive } from "./offers";
import type {
  ActivityAction,
  ActivityEntity,
  ActivityLog,
  Branch,
  Category,
  Collection,
  DB,
  InventoryRow,
  Offer,
  Product,
  ProductColor,
  Settings,
  Slide,
  Suggestion,
} from "./types";
import type { OfferInput, ProductInput } from "./validate";
import { gql, isConfigured, removeImages } from "./supabase";
import { seed } from "./seed";

// أسماء GraphQL كما يولّدها pg_graphql مع inflect_names (انظر supabase/schema.sql)
const T = {
  products: {
    type: "Product",
    col: "productCollection",
    fields:
      "id name categoryId price oldPrice sizes description image isNew season createdAt",
    order: "[{createdAt: DescNullsLast}]",
  },
  categories: {
    type: "Category",
    col: "categoryCollection",
    fields: "id name",
    order: "[{position: AscNullsLast}, {createdAt: AscNullsLast}]",
  },
  slides: {
    type: "Slide",
    col: "slideCollection",
    fields: "id tag title subtitle cta target theme",
    order: "[{position: AscNullsLast}, {createdAt: AscNullsLast}]",
  },
  // ألوان الموديلات: ليست مجموعة مستقلة في الأدمن، بل تُحفظ مع الموديل (انظر replaceColors)
  colors: {
    type: "ProductColor",
    col: "productColorCollection",
    fields: "productId name hex image",
    order: "[{position: AscNullsLast}]",
  },
  // مخزون كل مقاس في كل فرع: يُحفظ مع الموديل (انظر replaceInventory)
  inventory: {
    type: "ProductInventory",
    col: "productInventoryCollection",
    fields: "productId branchId size quantity",
    order: "[{size: AscNullsLast}]",
  },
  offers: {
    type: "Offer",
    col: "offerCollection",
    fields: "id title description discount startsAt endsAt active",
    order: "[{endsAt: AscNullsLast}]", // الأقرب انتهاءً أولاً
  },
  // ربط العروض بالموديلات: يُحفظ مع العرض (انظر replaceOfferProducts)
  offerProducts: {
    type: "OfferProduct",
    col: "offerProductCollection",
    fields: "offerId productId",
    order: "[{id: AscNullsLast}]",
  },
  branches: {
    type: "Branch",
    col: "branchCollection",
    fields: "id name details lat lng",
    order: "[{createdAt: AscNullsLast}]", // الفرع الجديد يظهر آخراً
  },
} as const;

type Page<N> = {
  edges: { node: N }[];
  pageInfo: { hasNextPage: boolean; endCursor: string | null };
};

// pg_graphql يرجع عدداً محدوداً من الصفوف في كل طلب، فنقرأ صفحة بعد صفحة
async function fetchAll<N>(kind: keyof typeof T, admin: boolean): Promise<N[]> {
  const { col, fields, order } = T[kind];
  const out: N[] = [];
  let after: string | null = null;
  for (let i = 0; i < 100; i++) {
    const q = `query($after: Cursor) {
      ${col}(first: 100, after: $after, orderBy: ${order}) {
        edges { node { ${fields} } }
        pageInfo { hasNextPage endCursor }
      }
    }`;
    const data: Record<string, Page<N>> = await gql(q, { after }, admin);
    const page = data[col];
    out.push(...page.edges.map((e) => e.node));
    if (!page.pageInfo.hasNextPage || !page.pageInfo.endCursor) break;
    after = page.pageInfo.endCursor;
  }
  return out;
}

type ProductNode = Omit<
  Product,
  "createdAt" | "oldPrice" | "sizes" | "stock" | "inventory" | "colors"
> & {
  createdAt: string;
  oldPrice: number | null;
  sizes: string[] | null;
};
type ColorNode = ProductColor & { productId: string };
type InventoryNode = InventoryRow & { productId: string };

const toProduct = (
  n: ProductNode,
  colors: ProductColor[] = [],
  inventory: InventoryRow[] = [],
): Product => {
  const sizes = n.sizes ?? [];
  return {
    id: n.id,
    name: n.name,
    categoryId: n.categoryId,
    price: n.price,
    oldPrice: n.oldPrice ?? undefined,
    sizes,
    stock: sumStock(sizes, inventory),
    inventory,
    colors,
    description: n.description ?? "",
    image: n.image ?? "",
    isNew: !!n.isNew,
    season: n.season || "all",
    createdAt: Date.parse(n.createdAt) || 0,
  };
};

const SETTINGS_FIELDS =
  "storeName tagline whatsapp phone phone2 phone3 facebook instagram hours announcement announcementOn";

async function fetchSettings(admin: boolean): Promise<Settings> {
  const d = await gql<{ storeCollection: Page<Settings> }>(
    `query { storeCollection(first: 1) { edges { node { ${SETTINGS_FIELDS} } } } }`,
    {},
    admin,
  );
  return d.storeCollection.edges[0]?.node ?? seed.settings;
}

/** كل بيانات الموقع. الزائر يقرأ بمفتاح anon، والأدمن بمفتاح الخدمة. */
type OfferNode = Omit<Offer, "startsAt" | "endsAt" | "productIds"> & {
  startsAt: string;
  endsAt: string;
};

// الزائر يرى الأسعار بعد العروض الفعّالة فقط. الأدمن يرى الأسعار الأصلية وكل العروض
// (وإلا حفظ الأدمن سعراً مخفَّضاً على أنه السعر الحقيقي عند أي تعديل).
function forVisitor(db: DB, admin: boolean, now = Date.now()): DB {
  if (admin) return db;
  const offers = db.offers.filter((o) => isLive(o, now));
  return { ...db, offers, products: applyOffers(db.products, offers, now) };
}

export async function getData(admin = false): Promise<DB> {
  if (!isConfigured()) return forVisitor(structuredClone(seed), admin); // عرض تجريبي بدون قاعدة بيانات

  // بدون try/catch عمداً: لو فشل Supabase يظهر الخطأ ولا نعرض موديلات تجريبية على أنها حقيقية.
  // الصفحات المخزَّنة (revalidate) تبقى بآخر نسخة سليمة إذا فشل التحديث
  const [
    categories,
    products,
    colors,
    inventory,
    slides,
    branches,
    offerRows,
    offerLinks,
    settings,
  ] = await Promise.all([
    fetchAll<Category>("categories", admin),
    fetchAll<ProductNode>("products", admin),
    fetchAll<ColorNode>("colors", admin),
    fetchAll<InventoryNode>("inventory", admin),
    fetchAll<Slide>("slides", admin),
    fetchAll<Branch>("branches", admin),
    fetchAll<OfferNode>("offers", admin),
    fetchAll<{ offerId: string; productId: string }>("offerProducts", admin),
    fetchSettings(admin),
  ]);

  const byProduct = new Map<string, ProductColor[]>();
  for (const { productId, ...c } of colors)
    byProduct.set(productId, [...(byProduct.get(productId) ?? []), c]);
  const invByProduct = new Map<string, InventoryRow[]>();
  for (const { productId, ...r } of inventory)
    invByProduct.set(productId, [...(invByProduct.get(productId) ?? []), r]);
  const linksByOffer = new Map<string, string[]>();
  for (const { offerId, productId } of offerLinks)
    linksByOffer.set(offerId, [
      ...(linksByOffer.get(offerId) ?? []),
      productId,
    ]);

  return forVisitor(
    {
      categories,
      products: products.map((p) =>
        toProduct(p, byProduct.get(p.id), invByProduct.get(p.id)),
      ),
      slides,
      branches,
      offers: offerRows.map((o) => ({
        ...o,
        startsAt: Date.parse(o.startsAt) || 0,
        endsAt: Date.parse(o.endsAt) || 0,
        productIds: linksByOffer.get(o.id) ?? [],
      })),
      settings,
    },
    admin,
  );
}

// ---------- الموديلات مع ألوانها ----------

// كل روابط الصور المرتبطة بموديل (الرئيسية + صور الألوان)
async function getProductImages(id: string): Promise<string[]> {
  const d = await gql<{
    productCollection: Page<{ image: string }>;
    productColorCollection: Page<{ image: string }>;
  }>(
    `query($id: UUID!) {
      productCollection(first: 1, filter: { id: { eq: $id } }) { edges { node { image } } }
      productColorCollection(first: 100, filter: { productId: { eq: $id } }) { edges { node { image } } }
    }`,
    { id },
    true,
  );
  return [...d.productCollection.edges, ...d.productColorCollection.edges]
    .map((e) => e.node.image)
    .filter(Boolean);
}

// نحذف كل ألوان الموديل ثم نُدخل القائمة الجديدة (أبسط من مقارنة لون بلون)
async function replaceColors(productId: string, colors: ProductColor[]) {
  await gql(
    `mutation($id: UUID!) {
      deleteFromProductColorCollection(filter: { productId: { eq: $id } }, atMost: 100) { affectedCount }
    }`,
    { id: productId },
    true,
  );
  if (colors.length === 0) return;
  await gql(
    `mutation($objs: [ProductColorInsertInput!]!) {
      insertIntoProductColorCollection(objects: $objs) { affectedCount }
    }`,
    { objs: colors.map((c, position) => ({ ...c, productId, position })) },
    true,
  );
}

// نحذف مخزون الموديل ثم نُدخل الصفوف الجديدة (نفس أسلوب الألوان)
async function replaceInventory(productId: string, rows: InventoryRow[]) {
  await gql(
    `mutation($id: UUID!) {
      deleteFromProductInventoryCollection(filter: { productId: { eq: $id } }, atMost: 1000) { affectedCount }
    }`,
    { id: productId },
    true,
  );
  if (rows.length === 0) return;
  await gql(
    `mutation($objs: [ProductInventoryInsertInput!]!) {
      insertIntoProductInventoryCollection(objects: $objs) { affectedCount }
    }`,
    { objs: rows.map((r) => ({ ...r, productId })) },
    true,
  );
}

const imagesOf = (v: ProductInput) =>
  [v.image, ...v.colors.map((c) => c.image)].filter(Boolean);

export async function createProduct(v: ProductInput) {
  const { colors, inventory, ...row } = v;
  const created = await createItem("products", row);
  await replaceColors(created.id, colors);
  await replaceInventory(created.id, inventory);
  return created;
}

export async function updateProduct(
  id: string,
  v: ProductInput,
): Promise<boolean> {
  const before = await getProductImages(id);
  const { colors, inventory, ...row } = v;
  if (!(await updateItem("products", id, row))) return false;
  await replaceColors(id, colors);
  await replaceInventory(id, inventory);
  const keep = new Set(imagesOf(v));
  await removeImages(before.filter((u) => !keep.has(u))); // الصور التي لم تعد مستعملة
  return true;
}

export async function deleteProduct(id: string) {
  const before = await getProductImages(id);
  await deleteItem("products", id); // الألوان تُحذف تلقائياً (on delete cascade)
  await removeImages(before);
}

// ---------- العروض ----------

const offerRow = ({
  productIds: _ids,
  startsAt,
  endsAt,
  ...rest
}: OfferInput) => ({
  ...rest,
  startsAt: new Date(startsAt).toISOString(),
  endsAt: new Date(endsAt).toISOString(),
});

// نحذف روابط العرض بموديلاته ثم نُدخل القائمة الجديدة (نفس أسلوب الألوان والمخزون)
async function replaceOfferProducts(offerId: string, productIds: string[]) {
  await gql(
    `mutation($id: UUID!) {
      deleteFromOfferProductCollection(filter: { offerId: { eq: $id } }, atMost: 1000) { affectedCount }
    }`,
    { id: offerId },
    true,
  );
  if (productIds.length === 0) return;
  await gql(
    `mutation($objs: [OfferProductInsertInput!]!) {
      insertIntoOfferProductCollection(objects: $objs) { affectedCount }
    }`,
    { objs: productIds.map((productId) => ({ offerId, productId })) },
    true,
  );
}

export async function createOffer(v: OfferInput) {
  const created = await createItem("offers", offerRow(v));
  await replaceOfferProducts(created.id, v.productIds);
  return created;
}

export async function updateOffer(id: string, v: OfferInput): Promise<boolean> {
  if (!(await updateItem("offers", id, offerRow(v)))) return false;
  await replaceOfferProducts(id, v.productIds);
  return true;
}

export const listProductIds = async () =>
  (await fetchAll<{ id: string }>("products", true)).map((p) => p.id);

// ---------- سجل عمليات الأدمن ----------

// يسجّل عملية واحدة. فشل التسجيل لا يفشّل العملية نفسها (مثل حذف الصور)
export async function logActivity(
  action: ActivityAction,
  entity: ActivityEntity,
  name: string,
) {
  try {
    await gql(
      `mutation($o: ActivityLogInsertInput!) {
        insertIntoActivityLogCollection(objects: [$o]) { affectedCount }
      }`,
      { o: { action, entity, name: name.slice(0, 120) } },
      true,
    );
  } catch (e) {
    console.warn("activity log failed", e);
  }
}

// اسم العنصر قبل حذفه (بعد الحذف لن نجده). فارغ إذا لم نجده
export async function itemName(kind: Collection, id: string): Promise<string> {
  try {
    const field = kind === "slides" || kind === "offers" ? "title" : "name";
    const col = T[kind].col;
    const d = await gql<Record<string, Page<Record<string, string>>>>(
      `query($id: UUID!) { ${col}(first: 1, filter: { id: { eq: $id } }) { edges { node { ${field} } } } }`,
      { id },
      true,
    );
    return d[col].edges[0]?.node[field] ?? "";
  } catch {
    return "";
  }
}

// آخر 100 عملية، الأحدث أولاً
export async function listLog(): Promise<ActivityLog[]> {
  type Node = Omit<ActivityLog, "createdAt"> & { createdAt: string };
  const d = await gql<{ activityLogCollection: Page<Node> }>(
    `query {
      activityLogCollection(first: 100, orderBy: [{ createdAt: DescNullsLast }]) {
        edges { node { id action entity name createdAt } }
      }
    }`,
    {},
    true,
  );
  return d.activityLogCollection.edges.map(({ node }) => ({
    ...node,
    createdAt: Date.parse(node.createdAt) || 0,
  }));
}

// ---------- اقتراحات الزبائن ----------

export async function addSuggestion(s: { name: string; email: string; message: string }) {
  await gql(
    `mutation($o: SuggestionInsertInput!) {
      insertIntoSuggestionCollection(objects: [$o]) { affectedCount }
    }`,
    { o: s },
    true,
  );
}

export async function listSuggestions(): Promise<Suggestion[]> {
  const d = await gql<{ suggestionCollection: Page<Omit<Suggestion, "createdAt"> & { createdAt: string }> }>(
    `query {
      suggestionCollection(first: 500, orderBy: [{ createdAt: DescNullsLast }]) {
        edges { node { id name email message isRead createdAt } }
      }
    }`,
    {},
    true,
  );
  return d.suggestionCollection.edges.map(({ node }) => ({ ...node, createdAt: Date.parse(node.createdAt) || 0 }));
}

export async function setSuggestionRead(id: string, isRead: boolean) {
  await gql(
    `mutation($id: UUID!, $v: Boolean!) {
      updateSuggestionCollection(set: { isRead: $v }, filter: { id: { eq: $id } }, atMost: 1) { affectedCount }
    }`,
    { id, v: isRead },
    true,
  );
}

export async function deleteSuggestion(id: string) {
  await gql(
    `mutation($id: UUID!) {
      deleteFromSuggestionCollection(filter: { id: { eq: $id } }, atMost: 1) { affectedCount }
    }`,
    { id },
    true,
  );
}

// ---------- عدّاد طلبات واتساب ----------

export type OrderStats = {
  total: number;
  day: number; // آخر 24 ساعة
  week: number; // آخر 7 أيام
  month: number; // آخر 30 يوماً
  orders: number; // طلبات (مقابل استفسارات)
  inquiries: number;
  top: { name: string; count: number }[]; // أكثر الموديلات طلباً
  recent: { id: string; name: string; kind: "order" | "inquiry"; source: "page" | "card"; createdAt: number }[];
  available: boolean; // false = الجدول غير موجود بعد (لم يُشغَّل SQL)
};

export async function logOrderRequest(r: {
  productId: string | null;
  productName: string;
  kind: "order" | "inquiry";
  source: "page" | "card";
}) {
  await gql(
    `mutation($o: OrderRequestInsertInput!) {
      insertIntoOrderRequestCollection(objects: [$o]) { affectedCount }
    }`,
    { o: { productId: r.productId, productName: r.productName.slice(0, 120), kind: r.kind, source: r.source } },
    true,
  );
}

// آخر 5000 ضغطة تكفي للأرقام والترتيب؛ نجمعها هنا بدل استعلامات متعددة
export async function orderStats(): Promise<OrderStats> {
  const empty: OrderStats = { total: 0, day: 0, week: 0, month: 0, orders: 0, inquiries: 0, top: [], recent: [], available: true };
  try {
    type N = { id: string; productName: string; kind: "order" | "inquiry"; source: "page" | "card"; createdAt: string };
    const d = await gql<{ orderRequestCollection: Page<N> }>(
      `query {
        orderRequestCollection(first: 5000, orderBy: [{ createdAt: DescNullsLast }]) {
          edges { node { id productName kind source createdAt } }
        }
      }`,
      {},
      true,
    );
    const rows = d.orderRequestCollection.edges.map(({ node }) => ({ ...node, createdAt: Date.parse(node.createdAt) || 0 }));
    const now = Date.now();
    const H = 3_600_000;
    const counts = new Map<string, number>();
    const out = { ...empty, total: rows.length };
    for (const r of rows) {
      const age = now - r.createdAt;
      if (age <= 24 * H) out.day++;
      if (age <= 7 * 24 * H) out.week++;
      if (age <= 30 * 24 * H) out.month++;
      if (r.kind === "order") out.orders++;
      else out.inquiries++;
      counts.set(r.productName || "—", (counts.get(r.productName || "—") ?? 0) + 1);
    }
    out.top = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 10);
    out.recent = rows.slice(0, 10).map((r) => ({ id: r.id, name: r.productName, kind: r.kind, source: r.source, createdAt: r.createdAt }));
    return out;
  } catch (e) {
    console.warn("order stats failed", e);
    return { ...empty, available: false };
  }
}

// يمسح كل السجل. pg_graphql يشترط فلتراً وحدّاً أقصى، فنستعمل "id ليس فارغاً" (= كل الصفوف)
export async function clearLog(): Promise<number> {
  const d = await gql<{ deleteFromActivityLogCollection: { affectedCount: number } }>(
    `mutation {
      deleteFromActivityLogCollection(filter: { id: { is: NOT_NULL } }, atMost: 100000) { affectedCount }
    }`,
    {},
    true,
  );
  return d.deleteFromActivityLogCollection.affectedCount;
}

export const listCategories = () => fetchAll<Category>("categories", true);
export const listBranches = () => fetchAll<Branch>("branches", true);

type Mutated = { records: { id: string }[]; affectedCount: number };

export async function createItem(
  kind: Collection,
  value: Record<string, unknown>,
) {
  const { type, col } = T[kind];
  const name = `insertInto${col[0].toUpperCase()}${col.slice(1)}`;
  const d = await gql<Record<string, Mutated>>(
    `mutation($o: ${type}InsertInput!) { ${name}(objects: [$o]) { affectedCount records { id } } }`,
    { o: value },
    true,
  );
  return d[name].records[0];
}

export async function updateItem(
  kind: Collection,
  id: string,
  value: Record<string, unknown>,
) {
  const { type, col } = T[kind];
  const name = `update${col[0].toUpperCase()}${col.slice(1)}`;
  const d = await gql<Record<string, Mutated>>(
    `mutation($id: UUID!, $set: ${type}UpdateInput!) {
      ${name}(set: $set, filter: { id: { eq: $id } }, atMost: 1) { affectedCount records { id } }
    }`,
    { id, set: value },
    true,
  );
  return d[name].affectedCount > 0;
}

export async function deleteItem(
  kind: Collection,
  id: string,
): Promise<"ok" | "in-use"> {
  const { col } = T[kind];

  if (kind === "categories") {
    const used = await gql<{ productCollection: Page<{ id: string }> }>(
      `query($id: UUID!) {
        productCollection(first: 1, filter: { categoryId: { eq: $id } }) { edges { node { id } } }
      }`,
      { id },
      true,
    );
    if (used.productCollection.edges.length > 0) return "in-use";
  }

  const name = `deleteFrom${col[0].toUpperCase()}${col.slice(1)}`;
  await gql(
    `mutation($id: UUID!) { ${name}(filter: { id: { eq: $id } }, atMost: 1) { affectedCount } }`,
    { id },
    true,
  );
  return "ok";
}

export async function saveSettings(s: Settings) {
  await gql(
    `mutation($set: StoreUpdateInput!) {
      updateStoreCollection(set: $set, filter: { id: { eq: 1 } }, atMost: 1) { affectedCount }
    }`,
    { set: s },
    true,
  );
}
