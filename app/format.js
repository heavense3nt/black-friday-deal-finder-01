// Money, percent and time formatting for DealScout. One job: turn raw deal
// numbers into the strings the pages show, so no other file formats prices.

export function usd(n) {
  return `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function usdShort(n) {
  const v = Number(n);
  return Number.isInteger(v) ? `$${v.toLocaleString("en-US")}` : usd(v);
}

export function percentOff(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

export function saveAmount(d) {
  return d.was - d.price;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

// "27 Nov 2026, 12:00 UTC" from an ISO timestamp.
export function checkedLabel(iso) {
  const d = new Date(iso);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

export const VERDICTS = {
  "record-low": { label: "Record low", cls: "v-record", blurb: "Lowest price tracked" },
  strong: { label: "Strong deal", cls: "v-strong", blurb: "Big cut off list price" },
  solid: { label: "Solid deal", cls: "v-solid", blurb: "A real cut" },
  rare: { label: "Rare discount", cls: "v-rare", blurb: "Almost never on sale" },
};

export function verdictInfo(v) {
  return VERDICTS[v] ?? VERDICTS.solid;
}
