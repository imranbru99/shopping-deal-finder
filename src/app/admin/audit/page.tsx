import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Audit log" };

export default async function AuditPage() {
  await requirePermission("audit.read");
  const rows = await prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 150,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Audit" title="Audit log" description="Sign-ins, product edits, price checks, and role changes. Rows are not edited from this screen." />
      <div className="table-wrap card">
        <table>
          <thead>
            <tr>
              <th className="th">When</th>
              <th className="th">Who</th>
              <th className="th">Action</th>
              <th className="th">Entity</th>
              <th className="th">Meta</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="td">{formatWhen(row.createdAt)}</td>
                <td className="td">{row.user?.name ?? "System"}</td>
                <td className="td">{row.action}</td>
                <td className="td">{row.entity}{row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ""}</td>
                <td className="td"><span className="line-clamp-2 max-w-sm text-xs">{row.meta || "—"}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
