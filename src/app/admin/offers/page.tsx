import type { Metadata } from "next";
import { deleteOffer } from "@/server/actions/offers";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatMoney, formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Offers" };

export default async function AdminOffersPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("products.read");
  const query = await searchParams;
  const offers = await prisma.offer.findMany({
    include: { product: true },
    orderBy: { seenAt: "desc" },
    take: 100,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Offers" title="Entered prices" description="These are prices a shopper saved. Nothing on this page was scraped." />
      <Flash ok={query.ok} error={query.error} />
      <div className="table-wrap card">
        <table>
          <thead>
            <tr>
              <th className="th">Store</th>
              <th className="th">Product</th>
              <th className="th">Price</th>
              <th className="th">Stock</th>
              <th className="th">Seen</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {offers.map((offer) => (
              <tr key={offer.id}>
                <td className="td">
                  <p className="font-semibold">{offer.store}</p>
                  <a className="text-sm text-muted underline-offset-2 hover:underline" href={offer.url} rel="noreferrer" target="_blank">Listing</a>
                </td>
                <td className="td"><a className="underline-offset-2 hover:underline" href={`/admin/products/${offer.productId}`}>{offer.product.name}</a></td>
                <td className="td">{formatMoney(offer.priceCents)}</td>
                <td className="td">{offer.inStock ? "In stock" : "Out of stock"}</td>
                <td className="td">{formatWhen(offer.seenAt)}</td>
                <td className="td">
                  {ctx.permissions.has("offers.delete") ? (
                    <ConfirmForm action={deleteOffer} message="Delete this offer?" label="Delete" hidden={{ id: offer.id }} />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
