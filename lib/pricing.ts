/**
 * Free for the first 56 members, then a one-time price that rises as the group fills:
 * $19 for the first 50 paying members, $29 for paying members 51-150, then $49.
 * "Members" counts everyone with access (members.paid), free seats included, so `upTo` is cumulative.
 * A paid tier needs a one-time product in Dodo at exactly this price; its id goes in `productEnv`.
 */
type PriceTier = { upTo: number | null; price: number; label: string; productEnv?: string };

export const PRICE_TIERS: readonly PriceTier[] = [
  { upTo: 56, price: 0, label: "Free spot" },
  { upTo: 56 + 50, price: 19, label: "Early price", productEnv: "DODO_PRODUCT_TIER_1" },
  { upTo: 56 + 150, price: 29, label: "Launch price", productEnv: "DODO_PRODUCT_TIER_2" },
  { upTo: null, price: 49, label: "Lifetime access", productEnv: "DODO_PRODUCT_TIER_3" },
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

/** "Free for the first 56 members, $19 once for the next 50, $29 once for the next 100, then $49 once." */
export function priceLadderText() {
  let from = 0;
  const parts = PRICE_TIERS.map((t, i) => {
    const price = t.price === 0 ? "free" : `$${t.price} once`;
    if (t.upTo === null) return `then ${price}`;
    const size = t.upTo - from;
    from = t.upTo;
    return i === 0 ? `${price} for the first ${size} members` : `${price} for the next ${size}`;
  });
  const text = parts.join(", ") + ".";
  return text[0].toUpperCase() + text.slice(1);
}

export const HOST_HANDLE = process.env.X_HOST_HANDLE || "bretkerrones";
