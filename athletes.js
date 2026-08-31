import { applySettings, esc, imageUrl, listenToPublishedCollection } from "./site-data.js";

const grid = document.getElementById("athletes-grid");
grid.innerHTML = `<div class="empty">Loading athletes…</div>`;
applySettings();
const unsubscribe = listenToPublishedCollection("armAthletes", items => {
  grid.innerHTML = items.map(x => `<article class="card image-card reveal">${imageUrl(x) ? `<img src="${esc(imageUrl(x))}" alt="${esc(x.name || "Athlete")}">` : `<div class="media-placeholder"><span>BLACK DRAGON</span><small>PHOTO NOT UPLOADED</small></div>`}<div class="card-pad"><span class="badge">${esc(x.category || "Club athlete")}</span><h3>${esc(x.name || "Unnamed athlete")}</h3>${x.role ? `<p class="muted">${esc(x.role)}</p>` : ""}${x.bio ? `<p class="muted">${esc(x.bio)}</p>` : ""}</div></article>`).join("") || `<div class="empty">No athletes have been published yet.</div>`;
  document.dispatchEvent(new Event("content:ready"));
}, message => { grid.innerHTML = `<div class="empty">${esc(message)}</div>`; });
addEventListener("pagehide", unsubscribe, { once: true });
