import { writeAudit } from "./audit";
import { evaluatePriceWatch } from "./watch";
import { prisma } from "./prisma";

export async function enqueueJob(type: string, payload: Record<string, unknown>, userId?: string | null) {
  return prisma.job.create({
    data: {
      type,
      payload: JSON.stringify(payload),
      createdById: userId || null,
      status: "pending",
    },
  });
}

export async function enqueuePriceCheck(productId: string, userId?: string | null) {
  const pending = await prisma.job.findFirst({
    where: { type: "PRICE_CHECK", status: "pending", payload: { contains: `"${productId}"` } },
  });
  if (pending) return pending;
  return enqueueJob("PRICE_CHECK", { productId }, userId);
}

export async function runJob(id: string) {
  const claimed = await prisma.job.updateMany({
    where: { id, status: { in: ["pending", "failed"] } },
    data: { status: "running", attempts: { increment: 1 }, startedAt: new Date(), lastError: "" },
  });
  if (claimed.count === 0) {
    const existing = await prisma.job.findUnique({ where: { id } });
    return { id, status: existing?.status ?? "missing", error: "Job was not waiting to run." };
  }

  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) return { id, status: "missing", error: "Job not found" };

  try {
    let payload: { productId?: string } = {};
    try {
      payload = JSON.parse(job.payload) as { productId?: string };
    } catch {
      throw new Error("Job payload is not valid JSON");
    }
    if (job.type !== "PRICE_CHECK") throw new Error(`Unknown job type ${job.type}`);
    if (!payload.productId) throw new Error("PRICE_CHECK payload is missing productId");
    const result = await evaluatePriceWatch(payload.productId);
    await writeAudit({
      userId: job.createdById,
      action: "job.price_check",
      entity: "Product",
      entityId: payload.productId,
      meta: {
        notified: result.notified,
        hit: result.hit,
        reason: result.reason,
        bestCents: result.best?.priceCents ?? null,
      },
    });
    await prisma.job.update({
      where: { id },
      data: { status: "completed", finishedAt: new Date(), lastError: "" },
    });
    return { id, status: "completed" as const, notified: result.notified, reason: result.reason };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Job failed";
    await prisma.job.update({
      where: { id },
      data: { status: "failed", lastError: message, finishedAt: new Date() },
    });
    return { id, status: "failed" as const, error: message };
  }
}

export async function processPendingJobs(limit = 50) {
  const jobs = await prisma.job.findMany({
    where: { status: "pending", runAt: { lte: new Date() } },
    orderBy: { createdAt: "asc" },
    take: limit,
  });
  const results = [];
  for (const job of jobs) {
    results.push(await runJob(job.id));
  }
  return results;
}
