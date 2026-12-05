import { bestOffer, isUnderTarget, priceHitTitle } from "./deals";
import { formatMoney } from "./format";
import { getFlags } from "./flags";
import { prisma } from "./prisma";

export async function evaluatePriceWatch(productId: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { offers: true, alerts: true, user: true },
  });
  if (!product) throw new Error("Product not found");

  const best = bestOffer(product.offers);
  const flags = await getFlags();
  if (!best) {
    return { product, best, hit: false, notified: false, reason: "no-stock" as const };
  }
  const underTarget = isUnderTarget(best.priceCents, product.targetPriceCents);
  const alertHit = product.alerts.some((alert) => alert.active && best.priceCents <= alert.thresholdCents);
  const hit = underTarget || alertHit;

  if (!hit) {
    return { product, best, hit: false, notified: false, reason: "above-target" as const };
  }
  if (!flags.dealWatchEnabled) {
    return { product, best, hit: true, notified: false, reason: "flag-off" as const };
  }
  if (!product.user.notifyPriceDrop) {
    return { product, best, hit: true, notified: false, reason: "preference-off" as const };
  }

  const title = priceHitTitle(product.name, best.priceCents, formatMoney);
  const existing = await prisma.notification.findFirst({
    where: { userId: product.userId, title, read: false },
  });
  if (existing) {
    return { product, best, hit: true, notified: false, reason: "already-open" as const };
  }

  const gap = product.targetPriceCents - best.priceCents;
  const versus =
    gap >= 0
      ? `${formatMoney(gap)} under the ${formatMoney(product.targetPriceCents)} target.`
      : `${formatMoney(Math.abs(gap))} above the product target, and at or under an active watch threshold.`;

  await prisma.notification.create({
    data: {
      userId: product.userId,
      title,
      body: `${best.store} has ${product.name} in stock at ${formatMoney(best.priceCents)}. ${versus} Listing: ${best.url}`,
    },
  });
  return { product, best, hit: true, notified: true, reason: "notified" as const };
}
