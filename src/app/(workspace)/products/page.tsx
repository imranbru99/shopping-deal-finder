import type { Metadata } from "next";
import { DealBadge, EmptyState, Flash, PageHeader, Pager } from "@/components/ui";
import { productWhere } from "@/lib/access";
import { CATEGORIES } from "@/lib/constants";
import { bestOffer, dropFromPeak, isUnderTarget } from "@/lib/deals";
import { formatMoney, pageWindow } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Wish list" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string; ok?: string; error?: string }>;
}) {
  const ctx = await requirePermission("products.read");
  const query = await searchParams;
  const { page, size, skip } = pageWindow(query.page);
  const where = {
    ...productWhere(ctx),
    ...(query.category && (CATEGORIES as readonly string[]).includes(query.category) ? { category: query.category } : {}),
    ...(query.q ? { name: { contains: query.q } } : {}),
  };
  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: { offers: true, user: true },
      orderBy: { updatedAt: "desc" },
      skip,
      take: size,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / size));

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Wish list"
        title="Products"
        description="Each row shows the lowest in-stock price computed on the server."
        action={
          <div className="flex flex-wrap gap-2">
            {ctx.permissions.has("export.products") ? (
              <a className="btn btn-secondary" href="/api/export/products">Export CSV</a>
            ) : null}
            {ctx.permissions.has("products.write") ? (
              <a className="btn btn-primary" href="/products/new">Add product</a>
            ) : null}
          </div>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      <form className="flex flex-wrap gap-2" method="get">
        <input className="field max-w-xs" name="q" defaultValue={query.q} placeholder="Search name" aria-label="Search products" />
        <select className="field max-w-xs" name="category" defaultValue={query.category ?? ""} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
        <button className="btn btn-secondary" type="submit">Filter</button>
      </form>
      {products.length === 0 ? (
        <EmptyState title="The list is empty" body="Add a product with a target price, then record the offers you actually saw." href="/products/new" label="Add product" />
      ) : (
        <div className="table-wrap card">
          <table>
            <thead>
              <tr>
                <th className="th">Product</th>
                <th className="th">Target</th>
                <th className="th">Best in stock</th>
                <th className="th">Drop</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => {
                const best = bestOffer(product.offers);
                const drop = dropFromPeak(product.offers, best?.priceCents ?? null);
                const under = isUnderTarget(best?.priceCents ?? null, product.targetPriceCents);
                return (
                  <tr key={product.id}>
                    <td className="td">
                      <a className="font-semibold underline-offset-2 hover:underline" href={`/products/${product.id}`}>{product.name}</a>
                      <p className="text-sm text-muted">{product.category} · {product.user.name}</p>
                    </td>
                    <td className="td">{formatMoney(product.targetPriceCents)}</td>
                    <td className="td">{best ? `${formatMoney(best.priceCents)} · ${best.store}` : "—"}</td>
                    <td className="td">{formatMoney(drop)}</td>
                    <td className="td"><DealBadge under={under} hasStock={Boolean(best)} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager page={page} pages={pages} path="/products" query={{ q: query.q, category: query.category }} />
    </div>
  );
}
