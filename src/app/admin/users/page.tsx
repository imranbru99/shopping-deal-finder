import type { Metadata } from "next";
import { createUser, deleteUser } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { TimezoneSelect } from "@/components/desk/product-form";
import { CheckField, Field, Flash, PageHeader, SelectField } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requirePermission("users.read");
  const query = await searchParams;
  const [users, roles] = await Promise.all([
    prisma.user.findMany({ include: { role: true, _count: { select: { products: true } } }, orderBy: { name: "asc" } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  const canDelete = ctx.permissions.has("users.delete");
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="People" title="Users" description="Staff can update accounts. Only an admin can delete one." />
      <Flash ok={query.ok} error={query.error} />
      <div className="table-wrap card">
        <table>
          <thead>
            <tr>
              <th className="th">Name</th>
              <th className="th">Role</th>
              <th className="th">Products</th>
              <th className="th">Joined</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td className="td">
                  <a className="font-semibold underline-offset-2 hover:underline" href={`/admin/users/${user.id}`}>{user.name}</a>
                  <p className="text-sm text-muted">{user.email}</p>
                </td>
                <td className="td">{user.role.name}</td>
                <td className="td">{user._count.products}</td>
                <td className="td">{formatDate(user.createdAt)}</td>
                <td className="td">
                  {canDelete && user.id !== ctx.user.id ? (
                    <ConfirmForm action={deleteUser} message={`Delete ${user.name}? Their wish list is removed with the account.`} label="Delete" hidden={{ id: user.id }} />
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {ctx.permissions.has("users.write") ? (
        <section className="card max-w-xl p-5">
          <h2 className="font-serif text-2xl">Add a person</h2>
          <div className="mt-3">
            <ActionForm action={createUser} submitLabel="Create user">
              <Field label="Name" name="name" required />
              <Field label="Email" name="email" type="email" required />
              <Field label="Password" name="password" type="password" required hint="At least 8 characters, with a letter and a number." />
              <SelectField label="Role" name="roleId" defaultValue={roles.find((role) => role.name === "USER")?.id}>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </SelectField>
              <Field label="Title" name="title" />
              <Field label="Phone" name="phone" />
              <TimezoneSelect value="America/New_York" />
              <CheckField label="Notify on price hits" name="notifyPriceDrop" value="true" defaultChecked />
            </ActionForm>
          </div>
        </section>
      ) : null}
    </div>
  );
}
