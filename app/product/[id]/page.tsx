import type { Metadata } from "next";
import { productMetadata } from "@/lib/productMeta";
import ProductPageBody from "@/components/ProductPageBody";

export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return productMetadata(id);
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  return <ProductPageBody id={id} />;
}
