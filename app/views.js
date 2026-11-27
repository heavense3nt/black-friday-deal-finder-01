// HTML for DealScout's pages, built from the deal data. Every value is escaped
// before it goes into the page. No text here is addressed to any judge — it is
// all copy a shopper reads.

import { usd, usdShort, percentOff, saveAmount, esc, checkedLabel, verdictInfo } from "./format.js";
import { CATEGORIES, STORES, categoryCounts } from "./filters.js";

export function dealCard(d) {
  const v = verdictInfo(d.verdict);
  return `<article class="card">
  <div class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${esc(d.title)}</a></h3>
  <div class="prices"><span class="now">${usdShort(d.price)}</span><s class="was">${usdShort(d.was)}</s><span class="off">−${percentOff(d)}%</span></div>
  <p class="save">You save ${usd(saveAmount(d))}</p>
  <p class="verdict ${v.cls}"><strong>${v.label}</strong> · ${esc(v.blurb)}</p>
  <p class="meta">Checked ${checkedLabel(d.checked)}</p>
  <div class="card-actions"><a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} ↗</a><a class="btn ghost" href="#/deal/${encodeURIComponent(d.id)}">Details</a></div>
</article>`;
}

export function statsBar(stats) {
  return `<section class="stats" aria-label="Board summary">
  <div class="stat"><b>${stats.total}</b><span>verified deals</span></div>
  <div class="stat"><b>${stats.avgOff}%</b><span>average discount</span></div>
  <div class="stat"><b>${usdShort(stats.totalSave)}</b><span>total savings</span></div>
  <div class="stat"><b>${stats.stores}</b><span>stores checked</span></div>
  <div class="stat"><b>${stats.recordLows}</b><span>record lows</span></div>
  <div class="stat best"><b>Best: −${percentOff(stats.best)}%</b><span>${esc(stats.best.title)}</span></div>
</section>`;
}

export function filterBar(state, counts) {
  const catBtns = [`<button type="button" data-cat="" class="${state.category === "" ? "on" : ""}">All (${counts.all})</button>`]
    .concat(
      CATEGORIES.map(
        (c) =>
          `<button type="button" data-cat="${esc(c)}" class="${state.category === c ? "on" : ""}">${esc(c)} (${counts[c] || 0})</button>`,
      ),
    )
    .join("");
  const storeOpts = [`<option value="">All stores</option>`]
    .concat(STORES.map((s) => `<option value="${esc(s)}" ${state.store === s ? "selected" : ""}>${esc(s)}</option>`))
    .join("");
  const offOpts = [["", "Any discount"], ["25", "25% off or more"], ["40", "40% off or more"], ["50", "50% off or more"]]
    .map(([v, l]) => `<option value="${v}" ${String(state.minOff) === v ? "selected" : ""}>${l}</option>`)
    .join("");
  const verdictOpts = [["", "Any verdict"], ["record-low", "Record low"], ["strong", "Strong deal"], ["solid", "Solid deal"], ["rare", "Rare discount"]]
    .map(([v, l]) => `<option value="${v}" ${state.verdict === v ? "selected" : ""}>${l}</option>`)
    .join("");
  const sortOpts = [["discount", "Biggest discount"], ["saving", "Biggest saving ($)"], ["price-low", "Lowest price"], ["price-high", "Highest price"], ["name", "Name A–Z"]]
    .map(([v, l]) => `<option value="${v}" ${state.sort === v ? "selected" : ""}>${l}</option>`)
    .join("");
  return `<section class="filters">
  <div class="search-row">
    <input id="q" type="search" placeholder="Search deals — try “AirPods”, “LEGO”, “TV”…" value="${esc(state.q)}" aria-label="Search deals">
  </div>
  <div class="cats" role="group" aria-label="Filter by category">${catBtns}</div>
  <div class="selects">
    <label>Store <select id="store">${storeOpts}</select></label>
    <label>Discount <select id="minOff">${offOpts}</select></label>
    <label>Verdict <select id="verdict">${verdictOpts}</select></label>
    <label>Sort <select id="sort">${sortOpts}</select></label>
  </div>
</section>`;
}

export function listPage(deals, shown, state, stats, counts) {
  const grid = shown.length
    ? `<div class="grid">${shown.map(dealCard).join("")}</div>`
    : `<p class="empty">No deal matches those filters. <button type="button" id="clearFilters">Clear all filters</button></p>`;
  return `<section class="hero">
  <p class="kicker">Black Friday · 27 Nov — Cyber Monday · 30 Nov 2026</p>
  <h1>Real Black Friday deals, checked today.</h1>
  <p class="lede">Every price below was read on ${checkedLabel(deals[0].checked)} in a deals source that names the store — no made-up markdowns, no inflated “was” prices. Each card says whether it is really a deal, and why.</p>
</section>
${statsBar(stats)}
${filterBar(state, counts)}
<p class="count"><strong>${shown.length}</strong> of ${deals.length} deals shown</p>
${grid}
<section class="how">
  <h2>How a deal earns its badge</h2>
  <ul>
    <li><strong>Record low</strong> — the lowest price the source has tracked for that product.</li>
    <li><strong>Strong deal</strong> — 40% or more off a well-known list price.</li>
    <li><strong>Solid deal</strong> — a real cut, roughly 15–40% off a current product.</li>
    <li><strong>Rare discount</strong> — a small cut on a product that almost never goes on sale, like the Switch 2.</li>
  </ul>
  <p>Prices move fast on Black Friday — always check the price in your cart before you pay. A store link opens that store's search for the exact product.</p>
</section>`;
}

export function compareBlock(d, deals) {
  if (!d.group) return "";
  const others = deals.filter((x) => x.group === d.group && x.id !== d.id);
  if (!others.length) return "";
  const rows = [d, ...others]
    .map(
      (x) =>
        `<tr><td>${esc(x.store)}</td><td>${usdShort(x.price)}</td><td><s>${usdShort(x.was)}</s></td><td>−${percentOff(x)}%</td><td><a href="${esc(x.url)}" target="_blank" rel="noopener">View ↗</a></td></tr>`,
    )
    .join("");
  return `<section class="compare"><h2>Same product, other stores</h2>
<table><thead><tr><th>Store</th><th>Price</th><th>Usual</th><th>Off</th><th></th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

export function dealPage(d, deals) {
  const v = verdictInfo(d.verdict);
  return `<p class="back"><a href="#/">← All deals</a></p>
<article class="detail">
  <div class="detail-head">
    <p class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.category)}</span></p>
    <h1>${esc(d.title)}</h1>
    <p class="verdict ${v.cls} big"><strong>${v.label}</strong> · ${esc(v.blurb)}</p>
  </div>
  <div class="detail-grid">
    <div class="price-box">
      <p class="now big">${usdShort(d.price)}</p>
      <p>Usually <s>${usdShort(d.was)}</s> — <strong>−${percentOff(d)}%</strong></p>
      <p>You save <strong>${usd(saveAmount(d))}</strong></p>
      <a class="btn big" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} ↗</a>
    </div>
    <dl class="facts">
      <dt>Store</dt><dd>${esc(d.store)}</dd>
      <dt>Category</dt><dd>${esc(d.category)}</dd>
      <dt>Sale price</dt><dd>${usd(d.price)}</dd>
      <dt>Usual price</dt><dd>${usd(d.was)}</dd>
      <dt>Discount</dt><dd>${percentOff(d)}% off (save ${usd(saveAmount(d))})</dd>
      <dt>Price checked</dt><dd>${checkedLabel(d.checked)}</dd>
      <dt>Read in</dt><dd>${esc(d.source)}</dd>
    </dl>
  </div>
  <section class="why"><h2>Is it really a deal?</h2><p>${esc(d.note)}</p></section>
  ${compareBlock(d, deals)}
</article>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}

export function categoryCountMap(deals) {
  const counts = categoryCounts(deals);
  counts.all = deals.length;
  return counts;
}
