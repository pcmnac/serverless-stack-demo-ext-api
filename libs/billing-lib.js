/** Charge in cents: 4 USD per unit up to 10 units, 2 USD up to 100, then 1 USD. */
export function calculateCost(storage) {
  const rate = storage <= 10 ? 4 : storage <= 100 ? 2 : 1;
  return rate * storage * 100;
}
