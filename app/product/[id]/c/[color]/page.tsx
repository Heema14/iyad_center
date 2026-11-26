import type { Metadata } from "next";
import { parseColor, productMetadata } from "@/lib/productMeta";
import ProductPageBody from "@/components/ProductPageBody";

export const revalidate = 60;

// رابط المشاركة بلون محدد: /product/ID/c/N حيث N رقم اللون في قائمة ألوان الموديل (يبدأ من 0)
type Props = { params: Promise<{ id: string; color: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, color } = await params;
  return productMetadata(id, parseColor(color));
}

export default async function ProductColorPage({ params }: Props) {
  const { id, color } = await params;
  return <ProductPageBody id={id} color={parseColor(color)} />;
}
