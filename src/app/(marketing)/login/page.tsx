import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { login } from "@/server/actions/auth";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/ui";
import { safeNext } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Log in", description: "Sign in to the Deal Finder wish list." };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await getSession();
  if (session) {
    const user = await prisma.user.findUnique({ where: { id: session.sub } });
    if (user) redirect("/dashboard");
    redirect("/logout");
  }
  const query = await searchParams;
  const next = safeNext(query.next ?? "");
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-serif text-4xl">Log in</h1>
      <p className="mt-2 text-muted">Use the account an admin created, or one of the local demo logins.</p>
      <div className="card mt-6 p-5">
        <ActionForm action={login} submitLabel="Log in">
          <input type="hidden" name="next" value={next} />
          <Field label="Email" name="email" type="email" autoComplete="username" required />
          <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        </ActionForm>
      </div>
      <details className="mt-4 text-sm">
        <summary>Local demo accounts</summary>
        <ul className="mt-2 grid gap-1 text-muted">
          <li>Admin: admin@dealfinder.test / Admin12345!</li>
          <li>Staff: staff@dealfinder.test / Staff12345!</li>
          <li>Shopper: user@dealfinder.test / User12345!</li>
        </ul>
      </details>
      <p className="mt-4 text-sm">
        New here? <a className="font-semibold underline-offset-2 hover:underline" href="/register">Create an account</a>
      </p>
    </div>
  );
}
