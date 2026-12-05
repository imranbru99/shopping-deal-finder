import type { Prisma } from "@prisma/client";
import { bestOffer, dropFromPeak, isUnderTarget } from "./deals";
import { addDays, startOfWeek, weekSeries } from "./format";
import { prisma } from "./prisma";

const boardInclude = {
  offers: true,
  alerts: true,
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ProductInclude;

export async function loadWatchboard(where: Prisma.ProductWhereInput = {}) {
  const products = await prisma.product.findMany({
    where,
    include: boardInclude,
    orderBy: { updatedAt: "desc" },
  });
  return products.map((product) => {
    const best = bestOffer(product.offers);
    const dropCents = dropFromPeak(product.offers, best?.priceCents ?? null);
    const under = isUnderTarget(best?.priceCents ?? null, product.targetPriceCents);
    const activeWatches = product.alerts.filter((alert) => alert.active).length;
    return { product, best, dropCents, under, activeWatches };
  });
}

export function boardTotals(rows: Awaited<ReturnType<typeof loadWatchboard>>) {
  const underTarget = rows.filter((row) => row.under).length;
  const watchCount = rows.reduce((sum, row) => sum + row.activeWatches, 0);
  const withDrop = rows.filter((row) => row.best);
  const biggest = withDrop.reduce<(typeof rows)[number] | null>((best, row) => {
    if (!best || row.dropCents > best.dropCents) return row;
    return best;
  }, null);
  return { underTarget, watchCount, biggest };
}

export async function productsByCategory(where: Prisma.ProductWhereInput = {}) {
  const rows = await prisma.product.groupBy({
    by: ["category"],
    where,
    _count: { _all: true },
  });
  return rows
    .map((row) => ({ label: row.category, value: row._count._all }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export async function alertsFiredWeeks() {
  const since = addDays(startOfWeek(new Date()), -7 * 7);
  const notes = await prisma.notification.findMany({
    where: { title: { startsWith: "Price hit:" }, createdAt: { gte: since } },
    select: { createdAt: true },
  });
  return weekSeries(notes.map((note) => note.createdAt));
}
