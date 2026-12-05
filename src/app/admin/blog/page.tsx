import type { Metadata } from "next";
import { deleteBlog } from "@/server/actions/admin";
import { ConfirmForm } from "@/components/confirm-form";
import { Flash, PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Blog admin" };

export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("blog.write");
  const query = await searchParams;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" }, include: { author: true } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Blog" title="Posts" action={<a className="btn btn-primary" href="/admin/blog/new">New post</a>} />
      <Flash ok={query.ok} error={query.error} />
      <ul className="grid gap-3">
        {posts.map((post) => (
          <li key={post.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <a className="font-semibold underline-offset-2 hover:underline" href={`/admin/blog/${post.id}`}>{post.title}</a>
              <p className="text-sm text-muted">{post.published ? "Published" : "Draft"} · {formatDate(post.updatedAt)} · /blog/{post.slug}</p>
            </div>
            <ConfirmForm action={deleteBlog} message="Delete this post?" label="Delete" hidden={{ id: post.id }} />
          </li>
        ))}
      </ul>
    </div>
  );
}
