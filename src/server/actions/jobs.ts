"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { formString } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { enqueuePriceCheck, processPendingJobs, runJob } from "@/lib/jobs";
import { prisma } from "@/lib/prisma";
import { touch } from "../revalidate";

export async function runQueue() {
  const ctx = await requirePermission("jobs.manage");
  const results = await processPendingJobs();
  await writeAudit({ userId: ctx.user.id, action: "jobs.run", entity: "Job", meta: { count: results.length } });
  touch(["/admin/jobs", "/admin", "/products", "/dashboard", "/notifications", "/alerts"]);
  redirect(`/admin/jobs?processed=${results.length}`);
}

export async function retryJob(formData: FormData) {
  const ctx = await requirePermission("jobs.manage");
  const id = formString(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) redirect("/admin/jobs?error=missing");
  await prisma.job.update({ where: { id }, data: { status: "pending", lastError: "", runAt: new Date() } });
  const result = await runJob(id);
  await writeAudit({ userId: ctx.user.id, action: "jobs.retry", entity: "Job", entityId: id, meta: { status: result.status } });
  touch(["/admin/jobs", "/products", "/dashboard", "/notifications"]);
  redirect(`/admin/jobs?retried=${result.status}`);
}

export async function queuePriceCheck(formData: FormData) {
  const ctx = await requirePermission("jobs.manage");
  const productId = formString(formData, "productId");
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) redirect("/admin/jobs?error=missing");
  await enqueuePriceCheck(productId, ctx.user.id);
  await writeAudit({ userId: ctx.user.id, action: "jobs.enqueue", entity: "Job", entityId: productId, meta: { type: "PRICE_CHECK" } });
  touch(["/admin/jobs", `/products/${productId}`]);
  redirect("/admin/jobs?ok=queued");
}
