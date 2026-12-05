import type { Metadata } from "next";
import { saveRole } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("roles.read");
  const query = await searchParams;
  const roles = await prisma.role.findMany({
    include: { _count: { select: { users: true, permissions: true } } },
    orderBy: { name: "asc" },
  });
  const canWrite = ctx.permissions.has("roles.write");
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Access" title="Roles" description={canWrite ? "Edit permissions on a role. Staff can view this list and cannot change it." : "You can view roles. Editing them is limited to admins."} />
      <Flash ok={query.ok} error={query.error} />
      <ul className="grid gap-3">
        {roles.map((role) => (
          <li key={role.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold">{role.name}</p>
              <p className="text-sm text-muted">{role.description}</p>
              <p className="text-xs text-muted">{role._count.users} people · {role._count.permissions} permissions</p>
            </div>
            {canWrite ? <a className="btn btn-secondary btn-small" href={`/admin/roles/${role.id}`}>Edit</a> : null}
          </li>
        ))}
      </ul>
      {canWrite ? (
        <section className="card max-w-xl p-5">
          <h2 className="font-serif text-2xl">New role</h2>
          <p className="mt-1 text-sm text-muted">Create it, then tick permissions on the next screen.</p>
          <div className="mt-3">
            <ActionForm action={saveRole} submitLabel="Create role">
              <Field label="Name" name="name" required hint="Uppercase, like BUYER." />
              <TextArea label="Description" name="description" required rows={3} />
            </ActionForm>
          </div>
        </section>
      ) : null}
    </div>
  );
}
