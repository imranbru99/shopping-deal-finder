import type { Metadata } from "next";
import { queuePriceCheck, retryJob, runQueue } from "@/server/actions/jobs";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; processed?: string; retried?: string }>;
}) {
  await requirePermission("jobs.manage");
  const query = await searchParams;
  const [jobs, products] = await Promise.all([
    prisma.job.findMany({ include: { createdBy: true }, orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const processed = Number.parseInt(query.processed || "", 10);
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Queue"
        title="Price-check jobs"
        description="PRICE_CHECK compares offers already stored for one product. It does not call a store. A future price API should enqueue the same job type."
        action={
          <form action={runQueue}>
            <button className="btn btn-primary" type="submit">Run pending jobs</button>
          </form>
        }
      />
      <Flash ok={query.ok} error={query.error} />
      {Number.isFinite(processed) && query.processed ? <p className="banner-ok">Processed {processed} pending job(s).</p> : null}
      {query.retried ? <p className="banner-ok">Retry finished with status {query.retried}.</p> : null}
      <section className="card max-w-xl p-5">
        <h2 className="font-serif text-2xl">Enqueue PRICE_CHECK</h2>
        <form className="mt-3 grid gap-3" action={queuePriceCheck}>
          <label className="grid gap-1.5 text-sm font-semibold" htmlFor="productId">
            Product
            <select className="field font-normal" id="productId" name="productId" required>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </select>
          </label>
          <button className="btn btn-secondary w-fit" type="submit">Queue check</button>
        </form>
      </section>
      <div className="table-wrap card">
        <table>
          <thead>
            <tr>
              <th className="th">Type</th>
              <th className="th">Status</th>
              <th className="th">When</th>
              <th className="th">Detail</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td className="td">
                  <p className="font-semibold">{job.type}</p>
                  <p className="max-w-xs truncate text-xs text-muted">{job.payload}</p>
                </td>
                <td className="td">{job.status} · {job.attempts} attempt{job.attempts === 1 ? "" : "s"}</td>
                <td className="td">{formatWhen(job.createdAt)}{job.createdBy ? ` · ${job.createdBy.name}` : ""}</td>
                <td className="td">{job.lastError || "—"}</td>
                <td className="td">
                  {job.status === "failed" || job.status === "completed" ? (
                    <ConfirmForm action={retryJob} message="Run this job again?" label="Retry" hidden={{ id: job.id }} danger={false} />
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
