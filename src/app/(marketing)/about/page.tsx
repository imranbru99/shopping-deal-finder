import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Why Deal Finder keeps prices you enter instead of scraping stores or taking payment.",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-copper">About</p>
      <h1 className="mt-2 font-serif text-4xl md:text-5xl">A list for people who already know which stores they trust.</h1>
      <div className="prose-deal">
        <p>
          Households lose track of the same purchase across three tabs: the target they agreed on, the price they saw last Tuesday, and whether that listing was actually in stock. Deal Finder is the notebook for that, with the comparison done on the server so a refreshed page cannot invent a cheaper winner.
        </p>
        <h2>What we refuse to automate</h2>
        <p>
          The app does not crawl retailer sites, bypass bot checks, or pretend a cached page is a live price. You type the store, the price, the URL, and the stock flag. A future price API can be attached through the job queue. Until that API exists, PRICE_CHECK only re-reads offers already saved.
        </p>
        <p>
          There is also no cart and no card charge. A buy note is a paragraph you can read before you open the listing yourself.
        </p>
        <h2>Who it is for</h2>
        <p>
          A shopper keeps their own wish list. A household buyer with the staff role can help across lists, update offers, and run the queue, but cannot delete accounts or rewrite roles. An admin can. Permissions live in the database, not in a hidden client flag.
        </p>
      </div>
    </article>
  );
}
