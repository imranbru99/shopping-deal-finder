import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteRole, saveRole } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { PERMISSIONS, SYSTEM_ROLES } from "@/lib/constants";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Edit role" };

export default async function EditRolePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  await requirePermission("roles.write");
  const { id } = await params;
  const query = await searchParams;
  const role = await prisma.role.findUnique({
    where: { id },
    include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
  });
  if (!role) notFound();
  const granted = new Set(role.permissions.map((row) => row.permission.key));
  const locked = (SYSTEM_ROLES as readonly string[]).includes(role.name);
  return (
    <div className="grid max-w-2xl gap-6">
      <PageHeader eyebrow="Role" title={role.name} description={role.description} />
      <Flash ok={query.ok} error={query.error} />
      <section className="card p-5">
        <ActionForm action={saveRole} submitLabel="Save role">
          <input type="hidden" name="id" value={role.id} />
          <Field label="Name" name="name" defaultValue={role.name} required readOnly={locked} />
          <TextArea label="Description" name="description" defaultValue={role.description} required rows={3} />
          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold">Permissions</legend>
            {PERMISSIONS.map((permission) => (
              <CheckField key={permission.key} id={`perm-${permission.key}`} label={`${permission.key} — ${permission.description}`} name="permission" value={permission.key} defaultChecked={granted.has(permission.key)} />
            ))}
          </fieldset>
        </ActionForm>
      </section>
      {!locked && role._count.users === 0 ? (
        <ConfirmForm action={deleteRole} message="Delete this unused role?" label="Delete role" hidden={{ id: role.id }} />
      ) : null}
    </div>
  );
}
