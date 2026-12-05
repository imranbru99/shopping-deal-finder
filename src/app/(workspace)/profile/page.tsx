import type { Metadata } from "next";
import { changePassword, saveProfile } from "@/server/actions/profile";
import { ActionForm } from "@/components/action-form";
import { TimezoneSelect } from "@/components/desk/product-form";
import { Field, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/guard";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const ctx = await requireUser();
  return (
    <div className="grid max-w-xl gap-6">
      <PageHeader eyebrow="Account" title="Profile" description={`${ctx.user.email} · ${ctx.role}`} />
      <section className="card p-5">
        <ActionForm action={saveProfile} submitLabel="Save profile">
          <Field label="Name" name="name" defaultValue={ctx.user.name} required />
          <Field label="Title" name="title" defaultValue={ctx.user.title} hint="For example, Primary shopper." />
          <Field label="Phone" name="phone" defaultValue={ctx.user.phone} />
          <TimezoneSelect value={ctx.user.timezone} />
        </ActionForm>
      </section>
      <section className="card p-5">
        <h2 className="font-serif text-2xl">Password</h2>
        <div className="mt-3">
          <ActionForm action={changePassword} submitLabel="Update password">
            <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
            <Field label="New password" name="next" type="password" autoComplete="new-password" required hint="At least 8 characters, with a letter and a number." />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
