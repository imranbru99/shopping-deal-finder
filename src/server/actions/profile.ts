"use server";

import { redirect } from "next/navigation";
import { writeAudit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { formChecked, formString } from "@/lib/format";
import { requireUser } from "@/lib/guard";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/session";
import type { ActionState } from "@/lib/types";
import { issue, passwordSchema, profileSchema } from "@/lib/validators";
import { touch } from "../revalidate";

export async function saveProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formString(formData, "name"),
    title: formString(formData, "title"),
    phone: formString(formData, "phone"),
    timezone: formString(formData, "timezone"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  await prisma.user.update({ where: { id: ctx.user.id }, data: parsed.data });
  await setSession({ sub: ctx.user.id, email: ctx.user.email, role: ctx.role });
  await writeAudit({ userId: ctx.user.id, action: "profile.update", entity: "User", entityId: ctx.user.id });
  touch(["/profile", "/admin/users"]);
  return { ok: "Profile saved." };
}

export async function savePreferences(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requireUser();
  const timezone = formString(formData, "timezone");
  const parsed = profileSchema.safeParse({
    name: ctx.user.name,
    title: ctx.user.title,
    phone: ctx.user.phone,
    timezone,
  });
  if (!parsed.success) return { error: "Choose a timezone from the list." };
  await prisma.user.update({
    where: { id: ctx.user.id },
    data: { timezone, notifyPriceDrop: formChecked(formData, "notifyPriceDrop") },
  });
  await writeAudit({ userId: ctx.user.id, action: "settings.update", entity: "User", entityId: ctx.user.id });
  touch(["/settings"]);
  return { ok: "Settings saved." };
}

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await requireUser();
  const current = formString(formData, "current");
  const next = formString(formData, "next");
  const parsed = passwordSchema.safeParse(next);
  if (!parsed.success) return { error: issue(parsed.error) };
  const matches = await verifyPassword(current, ctx.user.passwordHash);
  if (!matches) return { error: "The current password does not match." };
  await prisma.user.update({ where: { id: ctx.user.id }, data: { passwordHash: await hashPassword(parsed.data) } });
  await writeAudit({ userId: ctx.user.id, action: "profile.password", entity: "User", entityId: ctx.user.id });
  return { ok: "Password updated." };
}

export async function markNotification(formData: FormData) {
  const ctx = await requireUser();
  const id = formString(formData, "id");
  await prisma.notification.updateMany({ where: { id, userId: ctx.user.id }, data: { read: true } });
  touch(["/notifications", "/dashboard"]);
  redirect("/notifications?ok=saved");
}

export async function markAllNotifications() {
  const ctx = await requireUser();
  await prisma.notification.updateMany({ where: { userId: ctx.user.id, read: false }, data: { read: true } });
  touch(["/notifications", "/dashboard"]);
  redirect("/notifications?ok=cleared");
}
