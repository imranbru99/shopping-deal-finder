import type { Metadata } from "next";
import { BlogForm } from "@/components/blog-form";
import { PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";

export const metadata: Metadata = { title: "New post" };

export default async function NewBlogPage() {
  await requirePermission("blog.write");
  return (
    <div className="grid max-w-3xl gap-6">
      <PageHeader eyebrow="Blog" title="New post" />
      <section className="card p-5">
        <BlogForm />
      </section>
    </div>
  );
}
