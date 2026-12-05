import type { Metadata } from "next";
import { deleteMessage } from "@/server/actions/admin";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Contact inbox" };

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("messages.read");
  const query = await searchParams;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Inbox" title="Contact messages" description="Submitted from the public contact form and stored in SQLite." />
      <Flash ok={query.ok} error={query.error} />
      {messages.length === 0 ? <p className="text-sm text-muted">No messages yet.</p> : null}
      <ul className="grid gap-3">
        {messages.map((message) => (
          <li key={message.id} className="card p-5">
            <p className="text-sm text-muted">{formatWhen(message.createdAt)} · {message.email}{message.plan ? ` · ${message.plan}` : ""}</p>
            <h2 className="font-serif text-xl">{message.name}{message.company ? ` · ${message.company}` : ""}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm">{message.message}</p>
            <div className="mt-3">
              <ConfirmForm action={deleteMessage} message="Delete this message?" label="Delete" hidden={{ id: message.id }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
