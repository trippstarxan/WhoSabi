/**
 * Price breakdown shown on the payment screens.
 * ASSUMPTION taken from the wireframe (₦30,000 job → ₦450 fee, ₦3,000 commission):
 * a 1.5% transaction fee paid by the client on top, and a 10% commission taken from
 * the provider. Confirm the real rules with the backend engineer before launch.
 */
export const FEE_RATE = 0.015;
export const COMMISSION_RATE = 0.1;

export function priceBreakdown(amount: number) {
  const fee = Math.round(amount * FEE_RATE);
  const commission = Math.round(amount * COMMISSION_RATE);
  return {
    amount,
    fee,
    commission,
    total: amount + fee,
    providerReceives: amount - commission,
  };
}
