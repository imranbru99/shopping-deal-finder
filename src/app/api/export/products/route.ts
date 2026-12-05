import { NextResponse } from "next/server";
import { productWhere } from "@/lib/access";
import { toCsv } from "@/lib/csv";
import { bestOffer, dropFromPeak, isUnderTarget } from "@/lib/deals";
import { getAuthContext } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return new NextResponse("Sign in to export products.", { status: 401 });
  if (!ctx.permissions.has("export.products")) return new NextResponse("You cannot export products.", { status: 403 });

  const products = await prisma.product.findMany({
    where: productWhere(ctx),
    include: { offers: true, alerts: true, user: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const csv = toCsv([
    ["Name", "Category", "Owner email", "Target cents", "Best store", "Best price cents", "In stock", "Under target", "Drop cents", "Active watches", "Listing URL", "Notes"],
    ...products.map((product) => {
      const best = bestOffer(product.offers);
      const drop = dropFromPeak(product.offers, best?.priceCents ?? null);
      const under = isUnderTarget(best?.priceCents ?? null, product.targetPriceCents);
      return [
        product.name,
        product.category,
        product.user.email,
        String(product.targetPriceCents),
        best?.store ?? "",
        best ? String(best.priceCents) : "",
        best ? "yes" : "no",
        under ? "yes" : "no",
        String(drop),
        String(product.alerts.filter((alert) => alert.active).length),
        best?.url ?? "",
        product.notes,
      ];
    }),
  ]);

  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="products.csv"',
      "Cache-Control": "no-store",
    },
  });
}
