"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formChecked, formString, moneyOrError } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { enqueuePriceCheck } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "@/lib/types";
import { issue, offerSchema } from "@/lib/validators";
import { evaluatePriceWatch } from "@/lib/watch";
import { visibleProduct } from "../catalog";
import { touch } from "../revalidate";

function seenAtFrom(raw: string) {
  if (!raw) return new Date();
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export async function saveOffer(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("offers.write");
  const id = formString(formData, "id");
  const productId = formString(formData, "productId");
  const product = await visibleProduct(ctx, productId);
  if (!product) return { error: "That product is not on your list." };

  const parsed = offerSchema.safeParse({
    store: formString(formData, "store"),
    url: formString(formData, "url"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const money = moneyOrError(formString(formData, "price"), "a price");
  if ("error" in money) return { error: money.error };
  const seenAt = seenAtFrom(formString(formData, "seenAt"));
  if (!seenAt) return { error: "Enter a valid date for when you saw the price." };

  const data = {
    store: parsed.data.store,
    url: parsed.data.url,
    priceCents: money.cents,
    inStock: formChecked(formData, "inStock"),
    seenAt,
    productId: product.id,
  };

  let offerId = id;
  if (id) {
    const existing = await prisma.offer.findUnique({ where: { id } });
    if (!existing || existing.productId !== product.id) return { error: "That offer is not on this product." };
    await prisma.offer.update({ where: { id }, data });
  } else {
    const offer = await prisma.offer.create({ data });
    offerId = offer.id;
  }

  const flags = await getFlags();
  const evaluation = await evaluatePriceWatch(product.id);
  if (flags.dealWatchEnabled) await enqueuePriceCheck(product.id, ctx.user.id);
  await writeAudit({
    userId: ctx.user.id,
    action: id ? "offer.update" : "offer.create",
    entity: "Offer",
    entityId: offerId,
    meta: { priceCents: money.cents, inStock: data.inStock, notified: evaluation.notified },
  });
  touch([
    `/products/${product.id}`,
    "/products",
    "/dashboard",
    "/alerts",
    "/admin/offers",
    "/admin/products",
    "/admin",
    "/notifications",
  ]);
  if (evaluation.notified) {
    return { ok: "Offer saved. It is at or under the target, so a notification was written." };
  }
  return { ok: "Offer saved. The best in-stock price was recalculated on the server." };
}

export async function deleteOffer(formData: FormData) {
  const ctx = await requirePermission("offers.delete");
  const id = formString(formData, "id");
  const offer = await prisma.offer.findUnique({ where: { id } });
  if (!offer) redirect("/products?error=missing");
  const product = await visibleProduct(ctx, offer.productId);
  if (!product) redirect("/products?error=missing");
  await prisma.offer.delete({ where: { id } });
  const flags = await getFlags();
  await evaluatePriceWatch(product.id);
  if (flags.dealWatchEnabled) await enqueuePriceCheck(product.id, ctx.user.id);
  await writeAudit({ userId: ctx.user.id, action: "offer.delete", entity: "Offer", entityId: id });
  touch([`/products/${product.id}`, "/products", "/dashboard", "/admin/offers"]);
  redirect(`/products/${product.id}?ok=deleted`);
}
