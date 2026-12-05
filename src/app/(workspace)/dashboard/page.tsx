import type { Metadata } from "next";
import { DealBadge, PageHeader } from "@/components/ui";
import { productWhere } from "@/lib/access";
import { formatMoney } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requireUser } from "@/lib/guard";
import { boardTotals, loadWatchboard } from "@/lib/metrics";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const ctx = await requireUser();
  const flags = await getFlags();
  const rows = await loadWatchboard(productWhere(ctx));
  const totals = boardTotals(rows);
  const underRows = rows.filter((row) => row.under).slice(0, 6);

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={flags.workspaceName}
        title="Dashboard"
        description="Items under target, the biggest drop from a saved peak, and how many watches are active. Best prices are computed on the server from in-stock offers."
      />
      {!flags.dealWatchEnabled ? (
        <p className="banner-error">Deal watch is off, so new offers will not write notifications until an admin enables the flag.</p>
      ) : null}
      <section className="grid gap-4 md:grid-cols-3">
        <article className="card p-5">
          <p className="text-sm text-muted">Under target</p>
          <p className="font-serif text-4xl">{totals.underTarget}</p>
          <p className="text-xs text-muted">In-stock price at or below the target.</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Biggest drop</p>
          <p className="font-serif text-4xl">{totals.biggest ? formatMoney(totals.biggest.dropCents) : "—"}</p>
          {totals.biggest ? (
            <a className="text-sm font-semibold underline-offset-2 hover:underline" href={`/products/${totals.biggest.product.id}`}>
              {totals.biggest.product.name}
            </a>
          ) : (
            <p className="text-xs text-muted">Add an in-stock offer to measure a drop.</p>
          )}
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Active watches</p>
          <p className="font-serif text-4xl">{totals.watchCount}</p>
          <a className="text-sm underline-offset-2 hover:underline" href="/alerts">Open watches</a>
        </article>
      </section>
      <section className="card p-5">
        <h2 className="font-serif text-2xl">Ready to consider</h2>
        {underRows.length === 0 ? <p className="mt-3 text-sm text-muted">Nothing is under target yet.</p> : null}
        <ul className="mt-3 grid gap-2 text-sm">
          {underRows.map((row) => (
            <li key={row.product.id} className="flex flex-wrap items-center justify-between gap-3">
              <a className="font-semibold underline-offset-2 hover:underline" href={`/products/${row.product.id}`}>
                {row.product.name}
              </a>
              <span className="flex items-center gap-2 text-muted">
                {row.best ? `${row.best.store} · ${formatMoney(row.best.priceCents)}` : "No stock"}
                <DealBadge under={row.under} hasStock={Boolean(row.best)} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
