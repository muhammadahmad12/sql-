/**
 * Demo sales rows when USE_SQL is not enabled.
 * @param {string} _query
 * @param {Record<string, unknown>} _filters
 */
export async function fetchSalesMock(_query, _filters) {
  const now = new Date().toISOString().slice(0, 10);
  return [
    { id: 1, date: now, product: "Widget A", qty: 2, amount: 49.99 },
    { id: 2, date: now, product: "Widget B", qty: 1, amount: 19.5 },
    { id: 3, date: now, product: "Service", qty: 1, amount: 120.0 },
  ];
}
