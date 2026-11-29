const num = (v: string | undefined, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const pricing = {
  /** One-time price in USD. Must match the Dodo product behind DODO_LIFETIME_PRODUCT_ID. */
  lifetimePrice: num(process.env.LIFETIME_PRICE_USD, 49),
};

export const HOST_HANDLE = process.env.X_HOST_HANDLE || "bretkerrones";
