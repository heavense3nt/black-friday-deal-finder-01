// Filtering, sorting and stats for the deal board. Pure functions over the
// deal list: the UI in main.js only passes the current filter state in.

import { percentOff, saveAmount } from "./format.js";

export const CATEGORIES = [
  "Audio",
  "Laptops",
  "TVs",
  "Smart home",
  "Kitchen & home",
  "Wearables",
  "Tablets & e-readers",
  "Gaming",
  "Toys & LEGO",
  "Beauty",
  "Outdoor & fitness",
];

export const STORES = ["Amazon", "Best Buy", "Walmart", "Target"];

// state: { q, category, store, minOff, sort, verdict }
export function applyFilters(deals, state) {
  const q = (state.q || "").trim().toLowerCase();
  let out = deals.filter((d) => {
    if (state.category && d.category !== state.category) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.minOff && percentOff(d) < Number(state.minOff)) return false;
    if (state.verdict && d.verdict !== state.verdict) return false;
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    return true;
  });
  out = sortDeals(out, state.sort || "discount");
  return out;
}

export function sortDeals(deals, sort) {
  const list = [...deals];
  switch (sort) {
    case "discount":
      return list.sort((a, b) => percentOff(b) - percentOff(a) || saveAmount(b) - saveAmount(a));
    case "saving":
      return list.sort((a, b) => saveAmount(b) - saveAmount(a));
    case "price-low":
      return list.sort((a, b) => a.price - b.price);
    case "price-high":
      return list.sort((a, b) => b.price - a.price);
    case "name":
      return list.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return list;
  }
}

export function boardStats(deals) {
  const total = deals.length;
  const avgOff = total ? Math.round(deals.reduce((s, d) => s + percentOff(d), 0) / total) : 0;
  const best = deals.reduce((m, d) => (percentOff(d) > percentOff(m) ? d : m), deals[0]);
  const totalSave = deals.reduce((s, d) => s + saveAmount(d), 0);
  const stores = new Set(deals.map((d) => d.store)).size;
  const recordLows = deals.filter((d) => d.verdict === "record-low").length;
  return { total, avgOff, best, totalSave, stores, recordLows };
}

export function categoryCounts(deals) {
  const counts = {};
  for (const d of deals) counts[d.category] = (counts[d.category] || 0) + 1;
  return counts;
}
