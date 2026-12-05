import { formatMoney } from "./format";

export function draftBuyNote(input: {
  productName: string;
  category: string;
  store: string;
  priceCents: number;
  targetCents: number;
  url: string;
  shopperName: string;
}) {
  const delta = input.targetCents - input.priceCents;
  const stance =
    delta >= 0
      ? `That is ${formatMoney(delta)} under the ${formatMoney(input.targetCents)} target, so this is the offer to buy.`
      : `That is ${formatMoney(Math.abs(delta))} above the ${formatMoney(input.targetCents)} target. Wait unless you need it this week.`;
  return [
    `Buy note for ${input.productName} (${input.category}).`,
    `Lowest in-stock offer on the list: ${input.store} at ${formatMoney(input.priceCents)}.`,
    stance,
    `Listing the shopper saved: ${input.url}`,
    `Prepared for ${input.shopperName}. This note is a reminder only. Deal Finder does not check out and does not charge a card.`,
  ].join("\n\n");
}
