import { applySettings, esc, imageUrl, listenToPublishedCollection } from "./site-data.js";

const media = (url, alt) => url ? `<img src="${esc(url)}" alt="${esc(alt)}">` : `<div class="media-placeholder" aria-label="No image uploaded"><span>BLACK DRAGON</span><small>NO MEDIA UPLOADED</small></div>`;
const setStats = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = value; };
const subscriptions = [];

function renderAthletes(athletes) {
  setStats("stat-athletes", athletes.length);
  document.getElementById("home-athletes").innerHTML = athletes.slice(0, 3).map(x => `<article class="card image-card reveal">${media(imageUrl(x), x.name || "Athlete")}<div class="card-pad"><span class="badge">${esc(x.category || "Club athlete")}</span><h3>${esc(x.name || "Athlete")}</h3><p class="muted">${esc(x.role || x.bio || "")}</p></div></article>`).join("") || `<div class="empty">No athletes published yet.</div>`;
  document.dispatchEvent(new Event("content:ready"));
}

function renderEvents(events) {
  setStats("stat-events", events.length);
  const ordered = [...events].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  document.getElementById("home-events").innerHTML = ordered.slice(0, 3).map(x => `<article class="card event reveal">${media(imageUrl(x), x.title || "Event")}<div class="event-body"><span class="badge">${esc(x.status || "Upcoming")}</span><h2>${esc(x.title || "Event")}</h2><p class="muted">${esc(x.eventDate || "Date TBA")}${x.eventTime ? ` · ${esc(x.eventTime)}` : ""}${x.location ? ` · ${esc(x.location)}` : ""}</p><p class="muted">${esc(x.description || "")}</p>${x.registrationUrl ? `<a class="btn alt" href="${esc(x.registrationUrl)}" target="_blank" rel="noopener">Event details ↗</a>` : ""}</div></article>`).join("") || `<div class="empty">No upcoming events yet.</div>`;
  document.dispatchEvent(new Event("content:ready"));
}

function renderAnnouncements(announcements) {
  document.getElementById("home-announcements")?.remove();
  if (!announcements.length) return;
  const section = document.createElement("section");
  section.id = "home-announcements";
  section.className = "dark";
  section.innerHTML = `<div class="container"><div class="section-head"><div><div class="kicker">Club news</div><h2>LATEST <span>UPDATES.</span></h2></div></div><div class="grid grid-3">${announcements.slice(0, 3).map(x => `<article class="card card-pad reveal"><span class="badge">${esc(x.date || "Announcement")}</span><h3>${esc(x.title || "Club update")}</h3><p class="muted">${esc(x.body || "")}</p></article>`).join("")}</div></div>`;
  const main = document.querySelector("main");
  main.insertBefore(section, main.lastElementChild);
  document.dispatchEvent(new Event("content:ready"));
}

function renderPodium(podium) {
  setStats("stat-podium", podium.length);
  document.getElementById("home-podium")?.remove();
  if (!podium.length) return;
  const section = document.createElement("section");
  section.id = "home-podium";
  section.className = "dark";
  section.innerHTML = `<div class="container"><div class="section-head"><div><div class="kicker">Competition results</div><h2>ON THE <span>PODIUM.</span></h2></div></div><div class="grid grid-3">${podium.slice(0, 3).map(x => `<article class="card image-card reveal">${media(imageUrl(x), x.memberName || "Competition result")}<div class="card-pad"><span class="badge">${esc(x.place ? `Place ${x.place}` : "Result")}</span><h3>${esc(x.memberName || "Black Dragon athlete")}</h3><p class="muted">${esc(x.category || "")}${x.eventName ? ` · ${esc(x.eventName)}` : ""}</p></div></article>`).join("")}</div></div>`;
  const main = document.querySelector("main");
  main.insertBefore(section, main.lastElementChild);
  document.dispatchEvent(new Event("content:ready"));
}

function showHomeError(target, message) { document.getElementById(target).innerHTML = `<div class="empty">${esc(message)}</div>`; }

applySettings().then(s => { const intro = document.querySelector("[data-club-intro]"); if (intro) intro.textContent = s.intro; });
document.getElementById("home-athletes").innerHTML = `<div class="empty">Loading athletes…</div>`;
document.getElementById("home-events").innerHTML = `<div class="empty">Loading events…</div>`;
subscriptions.push(
  listenToPublishedCollection("armAthletes", renderAthletes, message => showHomeError("home-athletes", message)),
  listenToPublishedCollection("armEvents", renderEvents, message => showHomeError("home-events", message)),
  listenToPublishedCollection("armPodium", renderPodium),
  listenToPublishedCollection("armGallery", items => setStats("stat-gallery", items.length)),
  listenToPublishedCollection("armAnnouncements", renderAnnouncements)
);
addEventListener("pagehide", () => subscriptions.forEach(unsubscribe => unsubscribe()), { once: true });
