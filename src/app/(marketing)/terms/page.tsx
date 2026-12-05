import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
  description: "Terms for using Deal Finder as a personal wish list, not as a store.",
};

export default function TermsPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-4xl">Terms</h1>
      <div className="prose-deal">
        <p>Deal Finder is a record of products and offers you enter. It is not a merchant, not a price guarantee, and not a payment processor.</p>
        <h2>Your numbers</h2>
        <p>You are responsible for the store name, price, URL, and stock flag you save. The lowest in-stock price is only as current as those rows. A PRICE_CHECK job does not visit the store. If a future API is connected, its results should still land in the same offer table so the comparison rules stay visible.</p>
        <h2>No purchase</h2>
        <p>A buy note and a notification are reminders. Opening a listing happens in your browser, on the site you linked. This app does not place orders.</p>
        <h2>Accounts</h2>
        <p>Do not share the demo passwords outside a local machine. Admins can change roles. Staff cannot delete users or edit role permissions. You can close your own session from Log out.</p>
        <h2>Acceptable use</h2>
        <p>Do not use the app to store stolen payment data, to probe other people accounts, or to automate access to stores that did not give you an API. The job queue is for price checks you are allowed to run.</p>
      </div>
    </article>
  );
}
