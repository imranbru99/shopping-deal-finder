"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString, moneyOrError } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { enqueuePriceCheck } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "@/lib/types";
import { issue, productSchema } from "@/lib/validators";
import { evaluatePriceWatch } from "@/lib/watch";
import { visibleProduct } from "../catalog";
import { touch } from "../revalidate";

async function ownerFor(formData: FormData, fallback: string, canAssign: boolean, existingOwner?: string) {
  if (!canAssign) return existingOwner ?? fallback;
  const requested = formString(formData, "userId");
  if (!requested) return existingOwner ?? fallback;
  const owner = await prisma.user.findUnique({ where: { id: requested } });
  return owner?.id ?? null;
}

export async function saveProduct(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("products.write");
  const id = formString(formData, "id");
  const parsed = productSchema.safeParse({
    name: formString(formData, "name"),
    category: formString(formData, "category"),
    notes: formString(formData, "notes"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const money = moneyOrError(formString(formData, "targetPrice"), "a target price");
  if ("error" in money) return { error: money.error };

  const existing = id ? await visibleProduct(ctx, id) : null;
  if (id && !existing) return { error: "That product is not on your list." };

  const userId = await ownerFor(formData, ctx.user.id, ctx.permissions.has("users.write"), existing?.userId);
  if (!userId) return { error: "Choose a shopper who still has an account." };

  let productId = id;
  if (existing) {
    await prisma.product.update({
      where: { id: existing.id },
      data: { ...parsed.data, targetPriceCents: money.cents, userId },
    });
  } else {
    const product = await prisma.product.create({
      data: { ...parsed.data, targetPriceCents: money.cents, userId },
    });
    productId = product.id;
    await prisma.priceAlert.create({
      data: { productId: product.id, thresholdCents: money.cents, active: true },
    });
  }

  const flags = await getFlags();
  const evaluation = await evaluatePriceWatch(productId);
  if (flags.dealWatchEnabled) await enqueuePriceCheck(productId, ctx.user.id);
  await writeAudit({
    userId: ctx.user.id,
    action: existing ? "product.update" : "product.create",
    entity: "Product",
    entityId: productId,
    meta: { targetPriceCents: money.cents, notified: evaluation.notified },
  });
  touch(["/products", `/products/${productId}`, "/dashboard", "/alerts", "/admin", "/admin/products", "/admin/alerts"]);
  if (!existing) redirect(`/products/${productId}`);
  return {
    ok: evaluation.notified
      ? "Product saved. An in-stock offer is at or under the target, so a notification was written."
      : "Product saved.",
  };
}

export async function deleteProduct(formData: FormData) {
  const ctx = await requirePermission("products.delete");
  const id = formString(formData, "id");
  const product = await visibleProduct(ctx, id);
  if (!product) redirect("/products?error=missing");
  await prisma.product.delete({ where: { id: product.id } });
  await writeAudit({ userId: ctx.user.id, action: "product.delete", entity: "Product", entityId: id });
  touch(["/products", "/dashboard", "/alerts", "/notes", "/admin/products", "/admin/offers", "/admin"]);
  redirect(formString(formData, "returnTo") === "admin" ? "/admin/products?ok=deleted" : "/products?ok=deleted");
}
