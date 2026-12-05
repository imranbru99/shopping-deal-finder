import type { Metadata } from "next";
import { deleteProduct } from "@/server/actions/products";
import { ConfirmForm } from "@/components/confirm-form";
import { DealBadge, Flash, PageHeader } from "@/components/ui";
import { bestOffer, dropFromPeak, isUnderTarget } from "@/lib/deals";
import { formatMoney } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "All products" };

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("products.read");
  const query = await searchParams;
  const products = await prisma.product.findMany({
    include: { offers: true, user: true },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Catalog"
        title="All products"
        description="Every household wish-list item. Export uses integer cents."
        action={
          <div className="flex flex-wrap gap-2">
            {ctx.permissions.has("export.products") ? <a className="btn btn-secondary" href="/api/export/products">Export CSV</a> : null}
            {ctx.permissions.has("products.write") ? <a className="btn btn-primary" href="/admin/products/new">Add product</a> : null}
          </div>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      <div className="table-wrap card">
        <table>
          <thead>
            <tr>
              <th className="th">Product</th>
              <th className="th">Owner</th>
              <th className="th">Target</th>
              <th className="th">Best</th>
              <th className="th">Drop</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const best = bestOffer(product.offers);
              const under = isUnderTarget(best?.priceCents ?? null, product.targetPriceCents);
              return (
                <tr key={product.id}>
                  <td className="td">
                    <a className="font-semibold underline-offset-2 hover:underline" href={`/admin/products/${product.id}`}>{product.name}</a>
                    <p className="text-sm text-muted">{product.category}</p>
                  </td>
                  <td className="td">{product.user.email}</td>
                  <td className="td">{formatMoney(product.targetPriceCents)}</td>
                  <td className="td">
                    <DealBadge under={under} hasStock={Boolean(best)} />
                    <p className="mt-1 text-sm">{best ? formatMoney(best.priceCents) : "—"}</p>
                  </td>
                  <td className="td">{formatMoney(dropFromPeak(product.offers, best?.priceCents ?? null))}</td>
                  <td className="td">
                    {ctx.permissions.has("products.delete") ? (
                      <ConfirmForm action={deleteProduct} message="Delete this product?" label="Delete" hidden={{ id: product.id, returnTo: "admin" }} />
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
