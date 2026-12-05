import type { Metadata } from "next";
import { DealBadge, EmptyState, Flash, PageHeader } from "@/components/ui";
import { productWhere } from "@/lib/access";
import { formatMoney } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requireUser } from "@/lib/guard";
import { loadWatchboard } from "@/lib/metrics";

export const metadata: Metadata = { title: "Watches" };

export default async function AlertsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requireUser();
  const query = await searchParams;
  const flags = await getFlags();
  const rows = await loadWatchboard(productWhere(ctx));
  const watched = rows.filter((row) => row.activeWatches > 0);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Watches"
        title="Price alerts"
        description="An active watch fires when an in-stock offer is at or under its threshold, or at or under the product target."
      />
      <Flash ok={query.ok} error={query.error} />
      {!flags.dealWatchEnabled ? <p className="banner-error">dealWatchEnabled is off. Thresholds stay saved, and notifications are not written.</p> : null}
      {watched.length === 0 ? (
        <EmptyState title="No active watches" body="Adding a product opens a watch at the target. You can pause it on the product page." href="/products/new" label="Add a product" />
      ) : (
        <div className="table-wrap card">
          <table>
            <thead>
              <tr>
                <th className="th">Product</th>
                <th className="th">Watches</th>
                <th className="th">Best</th>
                <th className="th">Status</th>
              </tr>
            </thead>
            <tbody>
              {watched.map((row) => (
                <tr key={row.product.id}>
                  <td className="td">
                    <a className="font-semibold underline-offset-2 hover:underline" href={`/products/${row.product.id}`}>{row.product.name}</a>
                  </td>
                  <td className="td">{row.activeWatches} active · target {formatMoney(row.product.targetPriceCents)}</td>
                  <td className="td">{row.best ? formatMoney(row.best.priceCents) : "—"}</td>
                  <td className="td"><DealBadge under={row.under} hasStock={Boolean(row.best)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
