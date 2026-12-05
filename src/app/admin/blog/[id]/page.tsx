import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogForm } from "@/components/blog-form";
import { Flash, PageHeader } from "@/components/ui";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditBlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string }>;
}) {
  await requirePermission("blog.write");
  const { id } = await params;
  const query = await searchParams;
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) notFound();
  return (
    <div className="grid max-w-3xl gap-6">
      <PageHeader eyebrow="Blog" title={post.title} action={post.published ? <a className="btn btn-secondary" href={`/blog/${post.slug}`}>View</a> : null} />
      <Flash ok={query.ok} />
      <section className="card p-5">
        <BlogForm post={post} />
      </section>
    </div>
  );
}
