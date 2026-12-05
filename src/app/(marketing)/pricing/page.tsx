import type { Metadata } from "next";
import { formatMoney, parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Household plans for the deal finder. Billing is not collected in this app.",
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Pricing</p>
      <h1 className="mt-2 max-w-2xl font-serif text-4xl md:text-5xl">Plans for the list. Payment is not taken here.</h1>
      <p className="mt-4 max-w-2xl text-muted">
        Prices below are monthly amounts stored in cents. This demo does not charge a card. Use contact if you want a household workspace set up.
      </p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <article key={plan.id} className={plan.highlighted ? "card border-pine p-6" : "card p-6"}>
            <h2 className="font-serif text-2xl">{plan.name}</h2>
            <p className="mt-2 font-serif text-4xl">{plan.priceMonthlyCents === 0 ? "Free" : `${formatMoney(plan.priceMonthlyCents)}`}</p>
            <p className="text-sm text-muted">{plan.priceMonthlyCents === 0 ? "No monthly fee" : "per month"}</p>
            <p className="mt-3 text-sm">{plan.description}</p>
            <ul className="mt-4 grid gap-2 text-sm">
              {parseFeatures(plan.features).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <a className="btn btn-primary mt-5" href={`/contact?plan=${encodeURIComponent(plan.name)}`}>
              Ask about {plan.name}
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
