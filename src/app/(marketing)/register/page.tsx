import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { register } from "@/server/actions/auth";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Create account", description: "Register as a shopper on Deal Finder." };

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-serif text-4xl">Create an account</h1>
      <p className="mt-2 text-muted">New accounts join as shoppers. An admin can later grant a household staff role.</p>
      <div className="card mt-6 p-5">
        <ActionForm action={register} submitLabel="Create account">
          <Field label="Name" name="name" autoComplete="name" required maxLength={80} />
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Field label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 8 characters, with a letter and a number." />
        </ActionForm>
      </div>
      <p className="mt-4 text-sm">
        Already registered? <a className="font-semibold underline-offset-2 hover:underline" href="/login">Log in</a>
      </p>
    </div>
  );
}
