import { canSeeProduct } from "@/lib/access";
import { prisma } from "@/lib/prisma";

type Actor = { role: string; permissions: Set<string>; user: { id: string } };

export async function visibleProduct(actor: Actor, id: string) {
  if (!id) return null;
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      offers: { orderBy: { seenAt: "desc" } },
      alerts: { orderBy: { createdAt: "desc" } },
      dealNotes: { orderBy: { createdAt: "desc" }, include: { author: true } },
      user: true,
    },
  });
  if (!product || !canSeeProduct(actor, product)) return null;
  return product;
}
