/**
 * One-time lifetime price that rises with the number of paid members.
 * Each tier needs its own one-time product in Dodo at exactly this price; its id goes in `productEnv`.
 * Free members (host, invited friends, approved by hand) don't use up spots.
 */
export const PRICE_TIERS = [
  { upTo: 50, price: 19, label: "Founder price", productEnv: "DODO_PRODUCT_TIER_1" },
  { upTo: 150, price: 29, label: "Early price", productEnv: "DODO_PRODUCT_TIER_2" },
  { upTo: null, price: 49, label: "Lifetime access", productEnv: "DODO_PRODUCT_TIER_3" },
] as const;

/** The full price, crossed out next to the current one while a cheaper tier is open. */
export const FULL_PRICE = PRICE_TIERS[PRICE_TIERS.length - 1].price;

export type Tier = {
  price: number;
  label: string;
  /** True while the first (founder) tier is open. */
  isFounder: boolean;
  productId: string | undefined;
  /** Size of this tier, e.g. 50 for the first. Null on the last tier. */
  size: number | null;
  /** Spots left at this price. Null on the last tier. */
  left: number | null;
  nextPrice: number | null;
};

export function tierFor(paid: number): Tier {
  let from = 0;
  for (let i = 0; i < PRICE_TIERS.length; i++) {
    const t = PRICE_TIERS[i];
    if (t.upTo === null || paid < t.upTo) {
      return {
        price: t.price,
        label: t.label,
        isFounder: i === 0,
        productId: process.env[t.productEnv],
        size: t.upTo === null ? null : t.upTo - from,
        left: t.upTo === null ? null : t.upTo - paid,
        nextPrice: PRICE_TIERS[i + 1]?.price ?? null,
      };
    }
    from = t.upTo;
  }
  throw new Error("PRICE_TIERS must end with an open tier");
}

/** "$19 for the first 50 members, $29 up to 150, then $49." */
export function priceLadderText() {
  return PRICE_TIERS.map((t, i) =>
    t.upTo === null ? `then $${t.price}` : i === 0 ? `$${t.price} for the first ${t.upTo} members` : `$${t.price} up to ${t.upTo}`,
  ).join(", ") + ".";
}

export const STARTING_PRICE = PRICE_TIERS[0].price;

export const HOST_HANDLE = process.env.X_HOST_HANDLE || "bretkerrones";
