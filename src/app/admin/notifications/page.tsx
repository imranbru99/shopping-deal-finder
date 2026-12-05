import type { Metadata } from "next";
import { createNotification, deleteNotification } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader, SelectField, TextArea } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Notifications" };

export default async function AdminNotificationsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("notifications.write");
  const query = await searchParams;
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Inbox" title="Notifications" description="Price hits land here automatically. You can also write one by hand." />
      <Flash ok={query.ok} error={query.error} />
      <section className="card max-w-xl p-5">
        <ActionForm action={createNotification} submitLabel="Send notification">
          <SelectField label="Person" name="userId" required>
            {users.map((user) => (
              <option key={user.id} value={user.id}>{user.name} ({user.email})</option>
            ))}
          </SelectField>
          <Field label="Title" name="title" required maxLength={140} />
          <TextArea label="Body" name="body" required rows={4} />
        </ActionForm>
      </section>
      <ul className="grid gap-3">
        {notes.map((note) => (
          <li key={note.id} className="card p-4">
            <p className="text-xs text-muted">{note.user.name} · {formatWhen(note.createdAt)} · {note.read ? "Read" : "Unread"}</p>
            <h2 className="font-serif text-xl">{note.title}</h2>
            <p className="mt-1 text-sm">{note.body}</p>
            <div className="mt-3">
              <ConfirmForm action={deleteNotification} message="Delete this notification?" label="Delete" hidden={{ id: note.id }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
