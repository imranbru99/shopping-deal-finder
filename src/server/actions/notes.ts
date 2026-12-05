"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { bestOffer } from "@/lib/deals";
import { draftBuyNote } from "@/lib/draft";
import { formString } from "@/lib/format";
import { requirePermission, requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "@/lib/types";
import { issue, noteSchema } from "@/lib/validators";
import { visibleProduct } from "../catalog";
import { touch } from "../revalidate";

export async function saveNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("notes.write");
  const id = formString(formData, "id");
  const parsed = noteSchema.safeParse({
    productId: formString(formData, "productId"),
    body: formString(formData, "body"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const product = await visibleProduct(ctx, parsed.data.productId);
  if (!product) return { error: "That product is not on your list." };

  if (id) {
    const existing = await prisma.dealNote.findUnique({ where: { id } });
    if (!existing || existing.productId !== product.id) return { error: "That note is not on this product." };
    if (existing.authorId && existing.authorId !== ctx.user.id && !ctx.permissions.has("admin.access")) {
      return { error: "You can edit notes you wrote." };
    }
    await prisma.dealNote.update({ where: { id }, data: { body: parsed.data.body } });
    await writeAudit({ userId: ctx.user.id, action: "note.update", entity: "DealNote", entityId: id });
  } else {
    const note = await prisma.dealNote.create({
      data: { productId: product.id, authorId: ctx.user.id, body: parsed.data.body },
    });
    await writeAudit({ userId: ctx.user.id, action: "note.create", entity: "DealNote", entityId: note.id });
  }
  touch([`/products/${product.id}`, "/notes", "/admin/notes"]);
  return { ok: "Buy note saved." };
}

export async function draftNote(formData: FormData) {
  const ctx = await requirePermission("notes.write");
  const productId = formString(formData, "productId");
  const product = await visibleProduct(ctx, productId);
  if (!product) redirect("/products?error=missing");
  const best = bestOffer(product.offers);
  if (!best) redirect(`/products/${product.id}?error=missing`);
  const body = draftBuyNote({
    productName: product.name,
    category: product.category,
    store: best.store,
    priceCents: best.priceCents,
    targetCents: product.targetPriceCents,
    url: best.url,
    shopperName: ctx.user.name,
  });
  const note = await prisma.dealNote.create({
    data: { productId: product.id, authorId: ctx.user.id, body },
  });
  await writeAudit({
    userId: ctx.user.id,
    action: "note.draft",
    entity: "DealNote",
    entityId: note.id,
    meta: { offerId: best.id, priceCents: best.priceCents },
  });
  touch([`/products/${product.id}`, "/notes", "/admin/notes"]);
  redirect(`/products/${product.id}?ok=drafted#notes`);
}

export async function deleteNote(formData: FormData) {
  const ctx = await requireUser();
  if (!ctx.permissions.has("notes.write") && !ctx.permissions.has("admin.access")) redirect("/forbidden");
  const id = formString(formData, "id");
  const note = await prisma.dealNote.findUnique({ where: { id } });
  if (!note) redirect("/notes?error=missing");
  const product = await visibleProduct(ctx, note.productId);
  if (!product) redirect("/notes?error=missing");
  if (note.authorId && note.authorId !== ctx.user.id && !ctx.permissions.has("admin.access")) redirect("/forbidden");
  await prisma.dealNote.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "note.delete", entity: "DealNote", entityId: id });
  touch([`/products/${product.id}`, "/notes", "/admin/notes"]);
  redirect(formString(formData, "returnTo") === "admin" ? "/admin/notes?ok=deleted" : `/products/${product.id}?ok=deleted`);
}
