import { applySettings, esc, imageUrl, listenToPublishedCollection } from "./site-data.js";

const grid = document.getElementById("events-grid");
grid.innerHTML = `<div class="empty">Loading events…</div>`;
applySettings();
const unsubscribe = listenToPublishedCollection("armEvents", items => {
  grid.innerHTML = items.map(x => `<article class="card event reveal">${imageUrl(x) ? `<img src="${esc(imageUrl(x))}" alt="${esc(x.title || "Armwrestling event")}">` : `<div class="media-placeholder"><span>BLACK DRAGON</span><small>NO EVENT POSTER</small></div>`}<div class="event-body"><span class="badge">${esc(x.status || "Upcoming")}</span><h2>${esc(x.title || "Event")}</h2><p class="muted">${esc(x.eventDate || "Date TBA")}${x.eventTime ? ` · ${esc(x.eventTime)}` : ""}${x.location ? ` · ${esc(x.location)}` : ""}</p><p class="muted">${esc(x.description || "")}</p>${x.registrationUrl ? `<a class="btn" href="${esc(x.registrationUrl)}" target="_blank" rel="noopener">Event details ↗</a>` : `<a class="btn alt" href="contact.html">Contact club</a>`}</div></article>`).join("") || `<div class="empty">No upcoming events yet.</div>`;
  document.dispatchEvent(new Event("content:ready"));
}, message => { grid.innerHTML = `<div class="empty">${esc(message)}</div>`; });
addEventListener("pagehide", unsubscribe, { once: true });
