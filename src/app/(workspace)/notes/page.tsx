import type { Metadata } from "next";
import { EmptyState, Flash, PageHeader } from "@/components/ui";
import { productWhere } from "@/lib/access";
import { formatWhen } from "@/lib/format";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Buy notes" };

export default async function NotesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const ctx = await requireUser();
  const query = await searchParams;
  const notes = await prisma.dealNote.findMany({
    where: { product: productWhere(ctx) },
    include: { product: true, author: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Notes" title="Buy notes" description="Drafts are reminders built from the lowest in-stock offer. They do not place an order." />
      <Flash ok={query.ok} error={query.error} />
      {notes.length === 0 ? (
        <EmptyState title="No buy notes yet" body="Open a product that has an in-stock offer and draft a note." href="/products" label="Wish list" />
      ) : (
        <ul className="grid gap-3">
          {notes.map((note) => (
            <li key={note.id} className="card p-5">
              <p className="text-sm text-muted">
                <a className="font-semibold text-ink underline-offset-2 hover:underline" href={`/products/${note.productId}`}>{note.product.name}</a>
                {" · "}
                {note.author?.name ?? "Someone"} · {formatWhen(note.createdAt)}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{note.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
