import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { updateUser } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { TimezoneSelect } from "@/components/desk/product-form";
import { CheckField, Field, PageHeader, SelectField } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Edit user" };

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("users.write");
  const { id } = await params;
  const [user, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!user) notFound();
  return (
    <div className="grid max-w-xl gap-6">
      <PageHeader eyebrow={user.role.name} title={user.name} description="Leave the password blank to keep the current one." />
      <section className="card p-5">
        <ActionForm action={updateUser} submitLabel="Save user">
          <input type="hidden" name="id" value={user.id} />
          <Field label="Name" name="name" defaultValue={user.name} required />
          <Field label="Email" name="email" type="email" defaultValue={user.email} required />
          <Field label="New password" name="password" type="password" hint="Optional." />
          <SelectField label="Role" name="roleId" defaultValue={user.roleId}>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>{role.name}</option>
            ))}
          </SelectField>
          <Field label="Title" name="title" defaultValue={user.title} />
          <Field label="Phone" name="phone" defaultValue={user.phone} />
          <TimezoneSelect value={user.timezone} />
          <CheckField label="Notify on price hits" name="notifyPriceDrop" value="true" defaultChecked={user.notifyPriceDrop} />
        </ActionForm>
      </section>
    </div>
  );
}
