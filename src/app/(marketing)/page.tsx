import type { Metadata } from "next";
import { HorizontalBars } from "@/components/charts";
import { JsonLd } from "@/components/json-ld";
import { formatMoney, parseFeatures } from "@/lib/format";
import { productsByCategory } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Compare the offers you enter",
  description: "Keep a household wish list, record store prices yourself, and see the lowest in-stock offer against your target.",
};

export default async function HomePage() {
  const [testimonials, plans, categories, productCount] = await Promise.all([
    prisma.testimonial.findMany({ where: { featured: true }, orderBy: { author: "asc" }, take: 3 }),
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" }, take: 3 }),
    productsByCategory(),
    prisma.product.count(),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: site.name,
        url: site.url,
        email: "hello@dealfinder.test",
      },
      {
        "@type": "SoftwareApplication",
        name: site.name,
        applicationCategory: "ShoppingApplication",
        operatingSystem: "Web",
        description: site.description,
        offers: plans.map((plan) => ({
          "@type": "Offer",
          name: plan.name,
          price: (plan.priceMonthlyCents / 100).toFixed(2),
          priceCurrency: "USD",
          url: `${site.url}/pricing`,
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <JsonLd data={jsonLd} />
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-copper">Household wish list</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight md:text-6xl">Keep the list. Enter the offers. Buy when the in-stock price is under your target.</h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Deal Finder stores the products your household wants, the store prices you type in, and a target in cents. The server picks the lowest in-stock price and drafts a buy note. It does not scrape retailers and it does not check out.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a className="btn btn-primary" href="/register">Create a login</a>
            <a className="btn btn-secondary" href="/features">See how comparison works</a>
          </div>
        </div>
        <aside className="card p-5" aria-label="Sample category chart">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Sample household list</p>
          <h2 className="mt-2 font-serif text-2xl">{productCount} products by category</h2>
          <HorizontalBars label="Products by category" items={categories} />
          <a className="btn btn-secondary mt-2" href="/login">Open the list</a>
        </aside>
      </section>
      <section className="mt-16 grid gap-4 md:grid-cols-3">
        {[
          ["Wish list", "Name the item, pick a category, and set a target. Money is stored as integer cents so $41.50 is 4150, not a float."],
          ["Offers you enter", "Record the store, price, listing URL, and whether it was in stock when you looked. Out-of-stock rows never become the winner."],
          ["Buy note", "When you are ready, draft a short note from the lowest in-stock offer. The note is a reminder. The app does not place the order."],
        ].map(([title, body]) => (
          <article key={title} className="card p-5">
            <h2 className="font-serif text-2xl">{title}</h2>
            <p className="mt-2 text-sm text-muted">{body}</p>
          </article>
        ))}
      </section>
      <section className="mt-16">
        <h2 className="font-serif text-3xl">Plans for a household, not a checkout</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <article key={plan.id} className={plan.highlighted ? "card border-pine p-5" : "card p-5"}>
              <h3 className="font-serif text-2xl">{plan.name}</h3>
              <p className="mt-2 font-serif text-3xl">{plan.priceMonthlyCents === 0 ? "Free" : formatMoney(plan.priceMonthlyCents)}</p>
              <p className="mt-2 text-sm text-muted">{plan.description}</p>
              <ul className="mt-3 grid gap-1 text-sm">
                {parseFeatures(plan.features).map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
      <section className="mt-16 grid gap-4 md:grid-cols-3">
        {testimonials.map((item) => (
          <blockquote key={item.id} className="card p-5">
            <p>{item.quote}</p>
            <footer className="mt-3 text-sm text-muted">
              {item.author}, {item.title} at {item.company}
            </footer>
          </blockquote>
        ))}
      </section>
    </div>
  );
}
