import type { Prisma } from "@prisma/client";

type Actor = { role: string; permissions: Set<string>; user: { id: string } };

export function seesAllProducts(actor: Actor) {
  return actor.role === "ADMIN" || actor.role === "STAFF" || actor.permissions.has("users.read");
}

export function productWhere(actor: Actor): Prisma.ProductWhereInput {
  if (seesAllProducts(actor)) return {};
  return { userId: actor.user.id };
}

export function canSeeProduct(actor: Actor, product: { userId: string }) {
  return seesAllProducts(actor) || product.userId === actor.user.id;
}
