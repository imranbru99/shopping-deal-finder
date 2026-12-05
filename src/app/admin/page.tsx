import type { Metadata } from "next";
import { HorizontalBars } from "@/components/charts";
import { PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { alertsFiredWeeks, productsByCategory } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminHomePage() {
  const [categories, weeks, users, products, fired, failedJobs, messages, audits] = await Promise.all([
    productsByCategory(),
    alertsFiredWeeks(),
    prisma.user.count(),
    prisma.product.count(),
    prisma.notification.count({ where: { title: { startsWith: "Price hit:" } } }),
    prisma.job.count({ where: { status: "failed" } }),
    prisma.contactMessage.count(),
    prisma.auditLog.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Admin" title="Household overview" description="Products by category, price alerts that have already been written, and the latest audit entries." />
      <section className="grid gap-4 md:grid-cols-4">
        {[
          ["Products", products],
          ["Alerts fired", fired],
          ["Users", users],
          ["Failed jobs", failedJobs],
        ].map(([label, value]) => (
          <article key={String(label)} className="card p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="font-serif text-3xl">{value}</p>
          </article>
        ))}
      </section>
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Products by category</h2>
          <HorizontalBars label="Products by category" items={categories} />
        </article>
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Alerts fired by week</h2>
          <HorizontalBars label="Price-hit notifications by week" items={weeks} />
        </article>
      </section>
      <section className="grid gap-4 md:grid-cols-2">
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Attention</h2>
          <p className="mt-2 text-sm">{failedJobs} failed job{failedJobs === 1 ? "" : "s"}.</p>
          <p className="text-sm">{messages} contact message{messages === 1 ? "" : "s"}.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="btn btn-secondary" href="/admin/jobs">Job monitor</a>
            <a className="btn btn-secondary" href="/admin/messages">Inbox</a>
          </div>
        </article>
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Recent audit</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {audits.map((entry) => (
              <li key={entry.id}>
                {entry.action} · {entry.entity} · {entry.user?.name ?? "System"} · {formatWhen(entry.createdAt)}
              </li>
            ))}
          </ul>
        </article>
      </section>
    </div>
  );
}
