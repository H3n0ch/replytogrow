/**
 * Free for the first 56 members, then a one-time price. The group is the value, so it fills first.
 * "Members" counts everyone with access (members.paid), free seats included.
 * A paid tier needs a one-time product in Dodo at exactly this price; its id goes in `productEnv`.
 */
type PriceTier = { upTo: number | null; price: number; label: string; productEnv?: string };

export const PRICE_TIERS: readonly PriceTier[] = [
  { upTo: 56, price: 0, label: "Free spot" },
  { upTo: null, price: 49, label: "Lifetime access", productEnv: "DODO_PRODUCT_ID" },
];

export type Tier = {
  price: number;
  label: string;
  /** True while joining costs nothing: no checkout, access right away. */
  isFree: boolean;
  productId: string | undefined;
  /** Size of this tier, e.g. 56 for the first. Null on the last tier. */
  size: number | null;
  /** Spots left at this price. Null on the last tier. */
  left: number | null;
  nextPrice: number | null;
};

export function tierFor(members: number): Tier {
  let from = 0;
  for (let i = 0; i < PRICE_TIERS.length; i++) {
    const t = PRICE_TIERS[i];
    if (t.upTo === null || members < t.upTo) {
      return {
        price: t.price,
        label: t.label,
        isFree: t.price === 0,
        productId: t.productEnv ? process.env[t.productEnv] : undefined,
        size: t.upTo === null ? null : t.upTo - from,
        left: t.upTo === null ? null : t.upTo - members,
        nextPrice: PRICE_TIERS[i + 1]?.price ?? null,
      };
    }
    from = t.upTo;
  }
  throw new Error("PRICE_TIERS must end with an open tier");
}

/** "Free for the first 56 members, then $49 once." */
export function priceLadderText() {
  return (
    PRICE_TIERS.map((t) => {
      const price = t.price === 0 ? "Free" : `$${t.price} once`;
      return t.upTo === null ? `then ${price.toLowerCase()}` : `${price} for the first ${t.upTo} members`;
    }).join(", ") + "."
  );
}

export const HOST_HANDLE = process.env.X_HOST_HANDLE || "bretkerrones";
