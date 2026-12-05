import type { Metadata } from "next";
import { deleteMedia, saveMedia } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { Field, Flash, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("media.write");
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Media" title="Asset metadata" description="This stores a filename, type, size, alt text, and URL. It does not upload a binary." />
      <Flash ok={query.ok} error={query.error} />
      <ul className="grid gap-3">
        {assets.map((asset) => (
          <li key={asset.id} className="card p-4">
            <p className="font-semibold">{asset.filename}</p>
            <p className="text-sm text-muted">{asset.mimeType} · {asset.sizeBytes} bytes · {asset.alt}</p>
            <a className="text-sm underline-offset-2 hover:underline" href={asset.url}>{asset.url}</a>
            <div className="mt-3">
              <ConfirmForm action={deleteMedia} message="Delete this media record?" label="Delete" hidden={{ id: asset.id }} />
            </div>
          </li>
        ))}
      </ul>
      <section className="card max-w-xl p-5">
        <h2 className="font-serif text-2xl">Add metadata</h2>
        <div className="mt-3">
          <ActionForm action={saveMedia} submitLabel="Save media">
            <Field label="Filename" name="filename" required />
            <Field label="MIME type" name="mimeType" required placeholder="image/svg+xml" />
            <Field label="Size in bytes" name="sizeBytes" inputMode="numeric" required />
            <Field label="Alt text" name="alt" />
            <Field label="URL" name="url" required hint="A site path such as /icon.svg or an https URL." />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
