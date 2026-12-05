import type { Metadata } from "next";
import { ProductForm } from "@/components/desk/product-form";
import { PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  const ctx = await requirePermission("products.write");
  const owners = ctx.permissions.has("users.write")
    ? await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } })
    : [];
  return (
    <div className="grid max-w-xl gap-6">
      <PageHeader eyebrow="Wish list" title="Add a product" description="Set the target in dollars. It is stored as cents, and a watch is opened at that same threshold." />
      <section className="card p-5">
        <ProductForm owners={owners} canAssign={ctx.permissions.has("users.write")} />
      </section>
    </div>
  );
}
