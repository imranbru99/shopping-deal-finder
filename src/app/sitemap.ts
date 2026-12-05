import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await prisma.blogPost.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } });
  const paths = ["", "/about", "/features", "/pricing", "/blog", "/contact", "/login", "/register", "/privacy", "/terms"];
  return [
    ...paths.map((path) => ({
      url: `${site.url}${path || "/"}`,
      lastModified: new Date(),
    })),
    ...posts.map((post) => ({
      url: `${site.url}/blog/${post.slug}`,
      lastModified: post.updatedAt,
    })),
  ];
}
