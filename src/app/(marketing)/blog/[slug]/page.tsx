import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/article";
import { JsonLd } from "@/components/json-ld";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || !post.published) return { title: "Post" };
  return { title: post.title, description: post.excerpt };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({ where: { slug }, include: { author: true } });
  if (!post || !post.published) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.publishedAt.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: post.author ? { "@type": "Person", name: post.author.name } : { "@type": "Organization", name: site.name },
    mainEntityOfPage: `${site.url}/blog/${post.slug}`,
  };
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <JsonLd data={jsonLd} />
      <p className="text-sm text-muted">
        {formatDate(post.publishedAt)}
        {post.author ? ` · ${post.author.name}` : ""}
      </p>
      <h1 className="mt-2 font-serif text-4xl md:text-5xl">{post.title}</h1>
      <p className="mt-4 text-lg text-muted">{post.excerpt}</p>
      <ArticleBody content={post.content} />
    </article>
  );
}
