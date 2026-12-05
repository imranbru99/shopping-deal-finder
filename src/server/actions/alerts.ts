"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formChecked, formString, moneyOrError } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { enqueuePriceCheck } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "@/lib/types";
import { evaluatePriceWatch } from "@/lib/watch";
import { visibleProduct } from "../catalog";
import { touch } from "../revalidate";

export async function saveAlert(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("alerts.write");
  const id = formString(formData, "id");
  const productId = formString(formData, "productId");
  const product = await visibleProduct(ctx, productId);
  if (!product) return { error: "That product is not on your list." };
  const money = moneyOrError(formString(formData, "threshold"), "a threshold");
  if ("error" in money) return { error: money.error };
  const active = formChecked(formData, "active");

  let alertId = id;
  if (id) {
    const existing = await prisma.priceAlert.findUnique({ where: { id } });
    if (!existing || existing.productId !== product.id) return { error: "That watch is not on this product." };
    await prisma.priceAlert.update({ where: { id }, data: { thresholdCents: money.cents, active } });
  } else {
    const alert = await prisma.priceAlert.create({
      data: { productId: product.id, thresholdCents: money.cents, active },
    });
    alertId = alert.id;
  }

  const flags = await getFlags();
  const evaluation = await evaluatePriceWatch(product.id);
  if (flags.dealWatchEnabled && active) await enqueuePriceCheck(product.id, ctx.user.id);
  await writeAudit({
    userId: ctx.user.id,
    action: id ? "alert.update" : "alert.create",
    entity: "PriceAlert",
    entityId: alertId,
    meta: { thresholdCents: money.cents, active, notified: evaluation.notified },
  });
  touch([`/products/${product.id}`, "/alerts", "/dashboard", "/admin/alerts", "/notifications"]);
  return {
    ok: evaluation.notified ? "Watch saved. The current offer met it, so a notification was written." : "Watch saved.",
  };
}

export async function deleteAlert(formData: FormData) {
  const ctx = await requirePermission("alerts.write");
  const id = formString(formData, "id");
  const alert = await prisma.priceAlert.findUnique({ where: { id } });
  if (!alert) redirect("/alerts?error=missing");
  const product = await visibleProduct(ctx, alert.productId);
  if (!product) redirect("/alerts?error=missing");
  await prisma.priceAlert.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "alert.delete", entity: "PriceAlert", entityId: id });
  touch([`/products/${product.id}`, "/alerts", "/dashboard", "/admin/alerts"]);
  redirect(`/products/${product.id}?ok=deleted`);
}
