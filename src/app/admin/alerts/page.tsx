import type { Metadata } from "next";
import { deleteAlert } from "@/server/actions/alerts";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatMoney } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Watches" };

export default async function AdminAlertsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("products.read");
  const query = await searchParams;
  const alerts = await prisma.priceAlert.findMany({
    include: { product: { include: { user: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Watches" title="Price alerts" description="Active rows are eligible when deal watch is on and an in-stock offer is at or under the threshold." />
      <Flash ok={query.ok} error={query.error} />
      <div className="table-wrap card">
        <table>
          <thead>
            <tr>
              <th className="th">Product</th>
              <th className="th">Owner</th>
              <th className="th">Threshold</th>
              <th className="th">State</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => (
              <tr key={alert.id}>
                <td className="td"><a className="font-semibold underline-offset-2 hover:underline" href={`/admin/products/${alert.productId}`}>{alert.product.name}</a></td>
                <td className="td">{alert.product.user.email}</td>
                <td className="td">{formatMoney(alert.thresholdCents)}</td>
                <td className="td">{alert.active ? "Active" : "Paused"}</td>
                <td className="td">
                  {ctx.permissions.has("alerts.write") ? (
                    <ConfirmForm action={deleteAlert} message="Delete this watch?" label="Delete" hidden={{ id: alert.id }} />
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
