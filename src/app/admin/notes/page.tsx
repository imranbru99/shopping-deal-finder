import type { Metadata } from "next";
import { deleteNote } from "@/server/actions/notes";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatWhen } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Buy notes" };

export default async function AdminNotesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("products.read");
  const query = await searchParams;
  const notes = await prisma.dealNote.findMany({
    include: { product: true, author: true },
    orderBy: { createdAt: "desc" },
    take: 80,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Notes" title="Buy notes" description="Drafts written from the lowest in-stock offer, plus any note a shopper edited." />
      <Flash ok={query.ok} error={query.error} />
      <ul className="grid gap-3">
        {notes.map((note) => (
          <li key={note.id} className="card p-5">
            <p className="text-sm text-muted">
              <a className="font-semibold text-ink underline-offset-2 hover:underline" href={`/admin/products/${note.productId}`}>{note.product.name}</a>
              {" · "}
              {note.author?.name ?? "Someone"} · {formatWhen(note.createdAt)}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{note.body}</p>
            <div className="mt-3">
              <ConfirmForm action={deleteNote} message="Delete this note?" label="Delete" hidden={{ id: note.id, returnTo: "admin" }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
