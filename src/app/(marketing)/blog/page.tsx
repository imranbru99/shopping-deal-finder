import type { Metadata } from "next";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Blog",
  description: "Notes on target prices, in-stock comparison, and keeping a household wish list honest.",
};

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    include: { author: true },
  });
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Blog</p>
      <h1 className="mt-2 font-serif text-4xl">From the list</h1>
      <div className="mt-8 grid gap-4">
        {posts.map((post) => (
          <article key={post.id} className="card p-5">
            <p className="text-sm text-muted">{formatDate(post.publishedAt)}{post.author ? ` · ${post.author.name}` : ""}</p>
            <h2 className="mt-1 font-serif text-2xl">
              <a className="underline-offset-2 hover:underline" href={`/blog/${post.slug}`}>{post.title}</a>
            </h2>
            <p className="mt-2 text-muted">{post.excerpt}</p>
          </article>
        ))}
        {posts.length === 0 ? <p className="text-muted">No published posts yet.</p> : null}
      </div>
    </div>
  );
}
