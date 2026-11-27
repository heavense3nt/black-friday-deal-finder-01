// DealScout boot and routing. Hash routes:
//   #/            the board, with search and filters
//   #/deal/<id>   one deal, with its price maths and store comparison
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./data.js";
import { applyFilters, boardStats } from "./filters.js";
import { listPage, dealPage, missingPage, categoryCountMap, dealCard as cardHtml } from "./views.js";

const app = document.getElementById("app");

const state = { q: "", category: "", store: "", minOff: "", verdict: "", sort: "discount" };

function readHashState() {
  const params = new URLSearchParams(location.hash.replace(/^#\/\?/, ""));
  return {
    q: params.get("q") || "",
    category: params.get("cat") || "",
    store: params.get("store") || "",
    minOff: params.get("off") || "",
    verdict: params.get("verdict") || "",
    sort: params.get("sort") || "discount",
  };
}

function writeHashState() {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category) params.set("cat", state.category);
  if (state.store) params.set("store", state.store);
  if (state.minOff) params.set("off", state.minOff);
  if (state.verdict) params.set("verdict", state.verdict);
  if (state.sort !== "discount") params.set("sort", state.sort);
  const s = params.toString();
  history.replaceState(null, "", s ? `#/?${s}` : "#/");
}

function renderList() {
  Object.assign(state, readHashState());
  const shown = applyFilters(deals, state);
  const stats = boardStats(deals);
  const counts = categoryCountMap(deals);
  document.title = "DealScout — Real Black Friday Deals, Checked Today";
  app.innerHTML = listPage(deals, shown, state, stats, counts);

  const q = app.querySelector("#q");
  q.addEventListener("input", () => {
    state.q = q.value;
    writeHashState();
    rerenderGridOnly();
  });
  app.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.category = btn.dataset.cat;
      writeHashState();
      renderList();
    });
  });
  for (const [id, key] of [["store", "store"], ["minOff", "minOff"], ["verdict", "verdict"], ["sort", "sort"]]) {
    app.querySelector(`#${id}`).addEventListener("change", (e) => {
      state[key] = e.target.value;
      writeHashState();
      renderList();
    });
  }
  const clear = app.querySelector("#clearFilters");
  if (clear) {
    clear.addEventListener("click", () => {
      Object.assign(state, { q: "", category: "", store: "", minOff: "", verdict: "", sort: "discount" });
      writeHashState();
      renderList();
    });
  }
}

function rerenderGridOnly() {
  const shown = applyFilters(deals, state);
  const count = app.querySelector(".count");
  if (count) count.innerHTML = `<strong>${shown.length}</strong> of ${deals.length} deals shown`;
  const grid = app.querySelector(".grid");
  const empty = app.querySelector(".empty");
  if (shown.length === 0) {
    if (grid) grid.outerHTML = `<p class="empty">No deal matches those filters. <button type="button" id="clearFilters">Clear all filters</button></p>`;
  } else if (grid) {
    grid.outerHTML = `<div class="grid">${shown.map((d) => cardHtml(d)).join("")}</div>`;
  } else if (empty) {
    empty.outerHTML = `<div class="grid">${shown.map((d) => cardHtml(d)).join("")}</div>`;
  }
  const clearBtn = app.querySelector("#clearFilters");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      Object.assign(state, { q: "", category: "", store: "", minOff: "", verdict: "", sort: "discount" });
      writeHashState();
      renderList();
    });
  }
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | DealScout`;
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
  } else {
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
