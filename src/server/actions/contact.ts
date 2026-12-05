"use server";

import { redirect } from "next/navigation";
import { formString } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import type { ActionState } from "@/lib/types";
import { contactSchema, issue } from "@/lib/validators";

export async function sendContact(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = contactSchema.safeParse({
    name: formString(formData, "name"),
    email: formString(formData, "email").toLowerCase(),
    company: formString(formData, "company"),
    plan: formString(formData, "plan"),
    message: formString(formData, "message"),
  });
  if (!parsed.success) return { error: issue(parsed.error) };
  await prisma.contactMessage.create({ data: parsed.data });
  redirect("/contact?ok=sent");
}
