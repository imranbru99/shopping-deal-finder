"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth";
import { PERMISSIONS, SYSTEM_ROLES } from "@/lib/constants";
import { formChecked, formString, moneyOrError } from "@/lib/format";
import { upsertSetting } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { prismaMessage } from "@/lib/prisma-error";
import { setSession } from "@/lib/session";
import type { ActionState } from "@/lib/types";
import {
  blogSchema,
  issue,
  mediaSchema,
  notificationSchema,
  passwordSchema,
  pricingSchema,
  roleSchema,
  testimonialSchema,
  userWriteSchema,
} from "@/lib/validators";
import { touch } from "../revalidate";

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("users.write");
  const parsed = userWriteSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    roleId: formString(formData, "roleId"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const password = passwordSchema.safeParse(formString(formData, "password"));
  if (!password.success) return { error: issue(password.error) };
  const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId } });
  if (!role) return { error: "Choose a role that exists." };
  if (ctx.role !== "ADMIN" && role.name === "ADMIN") return { error: "Only an admin can assign the admin role." };

  try {
    const user = await prisma.user.create({
      data: {
        ...parsed.data,
        passwordHash: await hashPassword(password.data),
        notifyPriceDrop: formChecked(formData, "notifyPriceDrop"),
      },
    });
    await writeAudit({ userId: ctx.user.id, action: "user.create", entity: "User", entityId: user.id });
  } catch (error) {
    const message = prismaMessage(error, "An account with that email already exists.");
    if (message) return { error: message };
    throw error;
  }
  touch(["/admin/users"]);
  redirect("/admin/users?ok=saved");
}

export async function updateUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("users.write");
  const id = formString(formData, "id");
  const parsed = userWriteSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    roleId: formString(formData, "roleId"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  const role = await prisma.role.findUnique({ where: { id: parsed.data.roleId } });
  if (!existing || !role) return { error: "That account could not be updated." };
  if (ctx.role !== "ADMIN" && (existing.role.name === "ADMIN" || role.name === "ADMIN")) {
    return { error: "Only an admin can change an admin account." };
  }
  if (existing.role.name === "ADMIN" && role.name !== "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) return { error: "Keep at least one admin on the workspace." };
  }

  const password = formString(formData, "password");
  let passwordHash = existing.passwordHash;
  if (password) {
    const parsedPassword = passwordSchema.safeParse(password);
    if (!parsedPassword.success) return { error: issue(parsedPassword.error) };
    passwordHash = await hashPassword(parsedPassword.data);
  }

  try {
    await prisma.user.update({
      where: { id },
      data: {
        ...parsed.data,
        passwordHash,
        notifyPriceDrop: formChecked(formData, "notifyPriceDrop"),
      },
    });
  } catch (error) {
    const message = prismaMessage(error, "An account with that email already exists.");
    if (message) return { error: message };
    throw error;
  }

  if (ctx.user.id === id) await setSession({ sub: id, email: parsed.data.email, role: role.name });
  await writeAudit({ userId: ctx.user.id, action: "user.update", entity: "User", entityId: id });
  touch(["/admin/users", `/admin/users/${id}`, "/profile"]);
  return { ok: "User saved." };
}

export async function deleteUser(formData: FormData) {
  const ctx = await requirePermission("users.delete");
  const id = formString(formData, "id");
  if (id === ctx.user.id) redirect("/admin/users?error=missing");
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) redirect("/admin/users?error=missing");
  if (existing.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" } } });
    if (admins <= 1) redirect("/admin/users?error=missing");
  }
  await prisma.user.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "user.delete", entity: "User", entityId: id });
  touch(["/admin/users", "/admin/products", "/products"]);
  redirect("/admin/users?ok=deleted");
}

export async function saveRole(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("roles.write");
  const id = formString(formData, "id");
  const existing = id ? await prisma.role.findUnique({ where: { id } }) : null;
  if (id && !existing) return { error: "That role is gone." };
  const name = existing && (SYSTEM_ROLES as readonly string[]).includes(existing.name) ? existing.name : formString(formData, "name");
  const parsed = roleSchema.safeParse({ name, description: formString(formData, "description") });
  if (!parsed.success) return { error: issue(parsed.error) };

  const keys = formData.getAll("permission").filter((value): value is string => typeof value === "string");
  const known = new Set(PERMISSIONS.map((item) => item.key));
  if (keys.some((key) => !known.has(key))) return { error: "One of those permissions is not defined." };
  if (parsed.data.name === "ADMIN" && !keys.includes("admin.access")) {
    return { error: "The admin role must keep admin access." };
  }

  const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
  const role = existing
    ? await prisma.role.update({ where: { id: existing.id }, data: { description: parsed.data.description } })
    : await prisma.role.create({ data: { name: parsed.data.name, description: parsed.data.description } });

  await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
  if (permissions.length > 0) {
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
    });
  }
  await writeAudit({ userId: ctx.user.id, action: existing ? "role.update" : "role.create", entity: "Role", entityId: role.id });
  touch(["/admin/roles", `/admin/roles/${role.id}`]);
  if (!existing) redirect(`/admin/roles/${role.id}?ok=saved`);
  return { ok: "Role saved. People with this role pick up the new permissions on the next request." };
}

export async function deleteRole(formData: FormData) {
  const ctx = await requirePermission("roles.write");
  const id = formString(formData, "id");
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) redirect("/admin/roles?error=missing");
  if ((SYSTEM_ROLES as readonly string[]).includes(role.name)) redirect("/admin/roles?error=missing");
  if (role._count.users > 0) redirect(`/admin/roles/${id}?error=missing`);
  await prisma.role.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "role.delete", entity: "Role", entityId: id });
  touch(["/admin/roles"]);
  redirect("/admin/roles?ok=deleted");
}

export async function saveWorkspaceSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("settings.write");
  const workspaceName = formString(formData, "workspaceName");
  const supportEmail = formString(formData, "supportEmail").toLowerCase();
  if (workspaceName.length < 2 || workspaceName.length > 80) return { error: "Name the workspace in 2 to 80 characters." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) return { error: "Enter a valid support email." };
  await upsertSetting("workspaceName", workspaceName);
  await upsertSetting("supportEmail", supportEmail);
  await upsertSetting("dealWatchEnabled", formChecked(formData, "dealWatchEnabled") ? "true" : "false");
  await writeAudit({
    userId: ctx.user.id,
    action: "settings.update",
    entity: "Setting",
    meta: { dealWatchEnabled: formChecked(formData, "dealWatchEnabled") },
  });
  touch(["/admin/settings", "/dashboard", "/products", "/"]);
  return { ok: "Settings saved." };
}

export async function saveBlog(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("blog.write");
  const id = formString(formData, "id");
  const parsed = blogSchema.safeParse({
    title: formString(formData, "title"),
    slug: formString(formData, "slug").toLowerCase(),
    excerpt: formString(formData, "excerpt"),
    content: formString(formData, "content"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const published = formChecked(formData, "published");
  try {
    if (id) {
      const existing = await prisma.blogPost.findUnique({ where: { id } });
      if (!existing) return { error: "That post is gone." };
      await prisma.blogPost.update({
        where: { id },
        data: { ...parsed.data, published, publishedAt: published ? existing.publishedAt : existing.publishedAt },
      });
      await writeAudit({ userId: ctx.user.id, action: "blog.update", entity: "BlogPost", entityId: id });
    } else {
      const post = await prisma.blogPost.create({
        data: { ...parsed.data, published, authorId: ctx.user.id },
      });
      await writeAudit({ userId: ctx.user.id, action: "blog.create", entity: "BlogPost", entityId: post.id });
      touch(["/admin/blog", "/blog", "/sitemap.xml"]);
      redirect(`/admin/blog/${post.id}?ok=saved`);
    }
  } catch (error) {
    const message = prismaMessage(error, "That slug is already used.");
    if (message) return { error: message };
    throw error;
  }
  touch(["/admin/blog", `/admin/blog/${id}`, "/blog", `/blog/${parsed.data.slug}`, "/sitemap.xml"]);
  return { ok: "Post saved." };
}

export async function deleteBlog(formData: FormData) {
  const ctx = await requirePermission("blog.write");
  const id = formString(formData, "id");
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) redirect("/admin/blog?error=missing");
  await prisma.blogPost.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "blog.delete", entity: "BlogPost", entityId: id });
  touch(["/admin/blog", "/blog", `/blog/${post.slug}`]);
  redirect("/admin/blog?ok=deleted");
}

export async function saveMedia(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("media.write");
  const id = formString(formData, "id");
  const size = Number.parseInt(formString(formData, "sizeBytes"), 10);
  const parsed = mediaSchema.safeParse({
    filename: formString(formData, "filename"),
    mimeType: formString(formData, "mimeType"),
    sizeBytes: size,
    alt: formString(formData, "alt"),
    url: formString(formData, "url"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  if (id) {
    await prisma.mediaAsset.update({ where: { id }, data: parsed.data });
    await writeAudit({ userId: ctx.user.id, action: "media.update", entity: "MediaAsset", entityId: id });
  } else {
    const asset = await prisma.mediaAsset.create({ data: parsed.data });
    await writeAudit({ userId: ctx.user.id, action: "media.create", entity: "MediaAsset", entityId: asset.id });
  }
  touch(["/admin/media"]);
  return { ok: "Media record saved. Files themselves stay where you host them. This stores the metadata." };
}

export async function deleteMedia(formData: FormData) {
  const ctx = await requirePermission("media.write");
  const id = formString(formData, "id");
  await prisma.mediaAsset.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "media.delete", entity: "MediaAsset", entityId: id });
  touch(["/admin/media"]);
  redirect("/admin/media?ok=deleted");
}

export async function saveTestimonial(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("testimonials.write");
  const id = formString(formData, "id");
  const parsed = testimonialSchema.safeParse({
    quote: formString(formData, "quote"),
    author: formString(formData, "author"),
    title: formString(formData, "title"),
    company: formString(formData, "company"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const data = { ...parsed.data, featured: formChecked(formData, "featured") };
  if (id) {
    await prisma.testimonial.update({ where: { id }, data });
    await writeAudit({ userId: ctx.user.id, action: "testimonial.update", entity: "Testimonial", entityId: id });
  } else {
    const row = await prisma.testimonial.create({ data });
    await writeAudit({ userId: ctx.user.id, action: "testimonial.create", entity: "Testimonial", entityId: row.id });
  }
  touch(["/admin/testimonials", "/"]);
  return { ok: "Testimonial saved." };
}

export async function deleteTestimonial(formData: FormData) {
  const ctx = await requirePermission("testimonials.write");
  const id = formString(formData, "id");
  await prisma.testimonial.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "testimonial.delete", entity: "Testimonial", entityId: id });
  touch(["/admin/testimonials", "/"]);
  redirect("/admin/testimonials?ok=deleted");
}

export async function savePricing(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("pricing.write");
  const id = formString(formData, "id");
  const parsed = pricingSchema.safeParse({
    name: formString(formData, "name"),
    description: formString(formData, "description"),
    sortOrder: Number.parseInt(formString(formData, "sortOrder") || "0", 10),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const rawPrice = formString(formData, "priceMonthly");
  let priceMonthlyCents = 0;
  if (rawPrice !== "0" && rawPrice !== "0.00") {
    const money = moneyOrError(rawPrice, "a monthly price");
    if ("error" in money) return { error: money.error };
    priceMonthlyCents = money.cents;
  }
  const features = formString(formData, "features")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (features.length === 0) return { error: "Add at least one feature, one per line." };
  const data = {
    name: parsed.data.name,
    description: parsed.data.description,
    sortOrder: parsed.data.sortOrder,
    priceMonthlyCents,
    features: JSON.stringify(features),
    highlighted: formChecked(formData, "highlighted"),
  };
  if (id) {
    await prisma.pricingPlan.update({ where: { id }, data });
    await writeAudit({ userId: ctx.user.id, action: "pricing.update", entity: "PricingPlan", entityId: id });
  } else {
    const plan = await prisma.pricingPlan.create({ data });
    await writeAudit({ userId: ctx.user.id, action: "pricing.create", entity: "PricingPlan", entityId: plan.id });
  }
  touch(["/admin/pricing", "/pricing", "/"]);
  return { ok: "Plan saved." };
}

export async function deletePricing(formData: FormData) {
  const ctx = await requirePermission("pricing.write");
  const id = formString(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "pricing.delete", entity: "PricingPlan", entityId: id });
  touch(["/admin/pricing", "/pricing"]);
  redirect("/admin/pricing?ok=deleted");
}

export async function createNotification(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requirePermission("notifications.write");
  const parsed = notificationSchema.safeParse({
    userId: formString(formData, "userId"),
    title: formString(formData, "title"),
    body: formString(formData, "body"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  const user = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!user) return { error: "Choose a person who still has an account." };
  const note = await prisma.notification.create({ data: parsed.data });
  await writeAudit({ userId: ctx.user.id, action: "notification.create", entity: "Notification", entityId: note.id });
  touch(["/admin/notifications", "/notifications"]);
  return { ok: "Notification sent to that account." };
}

export async function deleteNotification(formData: FormData) {
  const ctx = await requirePermission("notifications.write");
  const id = formString(formData, "id");
  await prisma.notification.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "notification.delete", entity: "Notification", entityId: id });
  touch(["/admin/notifications", "/notifications"]);
  redirect("/admin/notifications?ok=deleted");
}

export async function deleteMessage(formData: FormData) {
  const ctx = await requirePermission("messages.read");
  const id = formString(formData, "id");
  await prisma.contactMessage.delete({ where: { id } });
  await writeAudit({ userId: ctx.user.id, action: "message.delete", entity: "ContactMessage", entityId: id });
  touch(["/admin/messages"]);
  redirect("/admin/messages?ok=deleted");
}
