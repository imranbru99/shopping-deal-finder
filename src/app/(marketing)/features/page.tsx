import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Features",
  description: "Wish lists, entered offers, lowest in-stock price, target alerts, buy notes, and a price-check job queue.",
};

const features = [
  {
    title: "Target in cents",
    body: "Every product has a target price stored as an integer number of cents. Comparisons use that integer. A price of 4150 is at or under a target of 4500. There is no floating-point rounding in the decision.",
  },
  {
    title: "Lowest in-stock offer",
    body: "The winner is the in-stock offer with the smallest price. Ties go to the offer seen earlier. An out-of-stock row can raise the historical peak, which is how a drop is measured, but it cannot be recommended.",
  },
  {
    title: "Real alert",
    body: "When you save an offer, the server compares it with the product target and with every active watch threshold. If the in-stock price is at or under either number, and deal watch is on, a notification is written for the owner.",
  },
  {
    title: "Buy note",
    body: "Draft a note from the current winner. It names the store, the price, how it sits against the target, and the URL you saved. You can edit the wording before you act on it.",
  },
  {
    title: "Job queue for later APIs",
    body: "PRICE_CHECK jobs sit in the Job table. npm run jobs and the admin Run pending jobs button process them. Today the worker re-checks stored offers. It is the hook for a price API later, not a scraper.",
  },
  {
    title: "Household roles",
    body: "Shoppers see their own products. Staff can work the household lists and the admin console, except deleting users and editing roles. Admins can do both. Every sensitive change is written to the audit log.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">Features</p>
      <h1 className="mt-2 font-serif text-4xl md:text-5xl">Comparison you can explain, because you entered the numbers.</h1>
      <div className="mt-8 grid gap-4">
        {features.map((feature) => (
          <article key={feature.title} className="card p-5">
            <h2 className="font-serif text-2xl">{feature.title}</h2>
            <p className="mt-2 text-muted">{feature.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
