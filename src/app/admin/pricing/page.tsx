import type { Metadata } from "next";
import { deletePricing, savePricing } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { CheckField, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { parseFeatures } from "@/lib/format";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Pricing plans" };

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requirePermission("pricing.write");
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="grid gap-6">
      <PageHeader eyebrow="Site" title="Pricing plans" description="Monthly price is stored in cents. 800 is $8.00. Use 0 for a free plan. This app does not charge cards." />
      <Flash ok={query.ok} error={query.error} />
      {plans.map((plan) => (
        <section key={plan.id} className="card p-5">
          <ActionForm action={savePricing} submitLabel="Save plan">
            <input type="hidden" name="id" value={plan.id} />
            <Field label="Name" name="name" defaultValue={plan.name} required />
            <Field label="Monthly price (USD)" name="priceMonthly" defaultValue={(plan.priceMonthlyCents / 100).toFixed(2)} required />
            <Field label="Sort order" name="sortOrder" inputMode="numeric" defaultValue={String(plan.sortOrder)} required />
            <TextArea label="Description" name="description" defaultValue={plan.description} required rows={3} />
            <TextArea label="Features" name="features" defaultValue={parseFeatures(plan.features).join("\n")} required rows={5} hint="One feature per line." />
            <CheckField label="Highlight on the pricing page" name="highlighted" value="true" defaultChecked={plan.highlighted} />
          </ActionForm>
          <div className="mt-3">
            <ConfirmForm action={deletePricing} message="Delete this plan?" label="Delete" hidden={{ id: plan.id }} />
          </div>
        </section>
      ))}
      <section className="card p-5">
        <h2 className="font-serif text-2xl">New plan</h2>
        <div className="mt-3">
          <ActionForm action={savePricing} submitLabel="Add plan">
            <Field label="Name" name="name" required />
            <Field label="Monthly price (USD)" name="priceMonthly" required defaultValue="0" />
            <Field label="Sort order" name="sortOrder" inputMode="numeric" defaultValue="4" required />
            <TextArea label="Description" name="description" required rows={3} />
            <TextArea label="Features" name="features" required rows={4} hint="One feature per line." />
            <CheckField label="Highlight on the pricing page" name="highlighted" value="true" />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
