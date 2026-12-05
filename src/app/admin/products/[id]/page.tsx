import type { Metadata } from "next";
import { ProductDesk } from "@/components/desk/product-desk";

export const metadata: Metadata = { title: "Product" };

export default async function AdminProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  return <ProductDesk id={id} ok={query.ok} error={query.error} />;
}
