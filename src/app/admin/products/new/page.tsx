import type { Metadata } from "next";
import { ProductForm } from "@/components/desk/product-form";
import { PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Add product" };

export default async function AdminNewProductPage() {
  const ctx = await requirePermission("products.write");
  const owners = await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } });
  return (
    <div className="grid max-w-xl gap-6">
      <PageHeader eyebrow="Catalog" title="Add a product" description="Assign it to the shopper who should receive the price notification." />
      <section className="card p-5">
        <ProductForm owners={owners} canAssign={ctx.permissions.has("users.write")} />
      </section>
    </div>
  );
}
