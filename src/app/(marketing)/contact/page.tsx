import type { Metadata } from "next";
import { sendContact } from "@/server/actions/contact";
import { ActionForm } from "@/components/action-form";
import { Field, Flash, SelectField, TextArea } from "@/components/ui";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Contact",
  description: "Send a note to the Deal Finder workspace. Messages are stored in this app.",
};

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ ok?: string; plan?: string }> }) {
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="font-serif text-4xl">Contact</h1>
      <p className="mt-2 text-muted">Messages are saved in the contact inbox on this server. They are not forwarded to a third-party form vendor.</p>
      <div className="mt-4">
        <Flash ok={query.ok} />
      </div>
      <div className="card mt-6 p-5">
        <ActionForm action={sendContact} submitLabel="Send message">
          <Field label="Name" name="name" required maxLength={80} />
          <Field label="Email" name="email" type="email" required />
          <Field label="Household or company" name="company" maxLength={120} />
          <SelectField label="Plan" name="plan" defaultValue={query.plan ?? ""}>
            <option value="">Not sure yet</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.name}>
                {plan.name}
              </option>
            ))}
          </SelectField>
          <TextArea label="Message" name="message" required minLength={10} rows={6} />
        </ActionForm>
      </div>
    </div>
  );
}
