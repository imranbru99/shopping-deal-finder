import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Deal Finder stores accounts, wish lists, offers, and contact messages.",
};

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-serif text-4xl">Privacy</h1>
      <div className="prose-deal">
        <p>This app keeps data in a SQLite file on the machine that runs it. It does not send wish lists or offer URLs to a retailer, an ad network, or a paid price API.</p>
        <h2>Account</h2>
        <p>Registration stores your name, email, and a bcrypt hash of the password. The session is an httpOnly JWT cookie signed with AUTH_SECRET. JavaScript on the page cannot read that cookie. The cookie lasts seven days.</p>
        <h2>Wish list</h2>
        <p>Products, offers, alerts, and buy notes are tied to the account that owns the product. Staff and admins can see household lists because their roles include that permission. Shoppers see their own products.</p>
        <h2>Contact form</h2>
        <p>Name, email, optional household, plan, and message are saved in ContactMessage so an admin can read them. Do not send payment card numbers. The app has no place to store them.</p>
        <h2>What we do not collect</h2>
        <p>There is no third-party analytics script, no store scraping, and no checkout. Listing URLs are the ones you type. Theme choice is stored in localStorage on your browser as deal-theme.</p>
      </div>
    </article>
  );
}
