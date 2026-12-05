export type OfferSnapshot = {
  id: string;
  priceCents: number;
  inStock: boolean;
  seenAt: Date;
  store: string;
  url: string;
};

export function bestOffer<T extends OfferSnapshot>(offers: T[]): T | null {
  const stocked = offers.filter((offer) => offer.inStock);
  if (stocked.length === 0) return null;
  return stocked.reduce((best, offer) => {
    if (offer.priceCents < best.priceCents) return offer;
    if (offer.priceCents === best.priceCents && offer.seenAt.getTime() < best.seenAt.getTime()) return offer;
    if (offer.priceCents === best.priceCents && offer.seenAt.getTime() === best.seenAt.getTime() && offer.id < best.id) return offer;
    return best;
  });
}

export function peakPriceCents(offers: { priceCents: number }[]) {
  if (offers.length === 0) return null;
  return offers.reduce((peak, offer) => Math.max(peak, offer.priceCents), 0);
}

export function dropFromPeak(offers: { priceCents: number }[], bestCents: number | null) {
  if (bestCents == null) return 0;
  const peak = peakPriceCents(offers);
  if (peak == null) return 0;
  return Math.max(0, peak - bestCents);
}

export function isUnderTarget(bestCents: number | null, targetCents: number) {
  return bestCents != null && bestCents <= targetCents;
}

export function priceHitTitle(name: string, priceCents: number, formatMoney: (cents: number) => string) {
  return `Price hit: ${name} at ${formatMoney(priceCents)}`;
}
