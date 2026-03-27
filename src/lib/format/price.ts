export function formatPriceBRL(price: number) {
  const safePrice = Number.isFinite(price) ? price : 0;
  return `R$${safePrice.toFixed(2).replace(/\.00$/, "")}`;
}
