import { PublicFooter, PublicHeader } from "@/components/shells";
import { getAuthContext } from "@/lib/guard";

export default async function MarketingLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  return (
    <div className="desk-grid min-h-screen">
      <PublicHeader signedIn={Boolean(ctx)} />
      <main id="main">{children}</main>
      <PublicFooter />
    </div>
  );
}
