import { applySettings, esc, imageUrl, listenToPublishedCollection } from "./site-data.js";

const grid = document.getElementById("gallery-grid");
grid.innerHTML = `<div class="empty">Loading gallery…</div>`;
applySettings();
const unsubscribe = listenToPublishedCollection("armGallery", items => {
  grid.innerHTML = items.map(x => imageUrl(x) ? `<article class="card image-card reveal"><img src="${esc(imageUrl(x))}" alt="${esc(x.title || "Club gallery")}"><div class="card-pad"><p class="muted">${esc(x.title || "Club gallery")}</p></div></article>` : "").join("") || `<div class="empty">No club photos have been published yet.</div>`;
  document.dispatchEvent(new Event("content:ready"));
}, message => { grid.innerHTML = `<div class="empty">${esc(message)}</div>`; });
addEventListener("pagehide", unsubscribe, { once: true });
