import type { Metadata } from "next";
import { deleteTestimonial, saveTestimonial } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("testimonials.write");
  const query = await searchParams;
  const rows = await prisma.testimonial.findMany({ orderBy: { author: "asc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Testimonials" description="Featured quotes appear on the home page." />
      <Flash ok={query.ok} error={query.error} />
      {rows.map((row) => (
        <section key={row.id} className="card p-5">
          <ActionForm action={saveTestimonial} submitLabel="Save quote">
            <input type="hidden" name="id" value={row.id} />
            <TextArea label="Quote" name="quote" defaultValue={row.quote} required rows={4} />
            <Field label="Author" name="author" defaultValue={row.author} required />
            <Field label="Title" name="title" defaultValue={row.title} required />
            <Field label="Household or company" name="company" defaultValue={row.company} required />
            <CheckField label="Featured on the home page" name="featured" value="true" defaultChecked={row.featured} />
          </ActionForm>
          <div className="mt-3">
            <ConfirmForm action={deleteTestimonial} message="Delete this quote?" label="Delete" hidden={{ id: row.id }} />
          </div>
        </section>
      ))}
      <section className="card p-5">
        <h2 className="font-serif text-2xl">New quote</h2>
        <div className="mt-3">
          <ActionForm action={saveTestimonial} submitLabel="Add quote">
            <TextArea label="Quote" name="quote" required rows={4} />
            <Field label="Author" name="author" required />
            <Field label="Title" name="title" required />
            <Field label="Household or company" name="company" required />
            <CheckField label="Featured on the home page" name="featured" value="true" defaultChecked />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
