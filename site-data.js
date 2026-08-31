import { db } from "./firebase.js";
import {
  addDoc, collection, doc, getDoc, getDocs, onSnapshot, query,
  serverTimestamp, where
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

export const fallbackSettings = {
  clubName: "BLACK DRAGON",
  tagline: "TRAIN. COMPETE. CONQUER.",
  intro: "Official club information, athletes, competitions and announcements published by Black Dragon Armwrestling Club.",
  heroImage: "",
  phone: "",
  email: "",
  address: ""
};

function withTimeout(operation, timeout = 10000) {
  return Promise.race([
    operation,
    new Promise((_, reject) => setTimeout(() => reject(new Error("Firebase request timed out.")), timeout))
  ]);
}

function applySettingsToPage(s) {
  document.querySelectorAll("[data-club-name]").forEach(e => e.textContent = s.clubName || fallbackSettings.clubName);
  document.querySelectorAll("[data-tagline]").forEach(e => e.textContent = s.tagline || fallbackSettings.tagline);
  document.querySelectorAll("[data-club-phone]").forEach(e => e.textContent = s.phone || "Contact the club");
  document.querySelectorAll("[data-club-email]").forEach(e => e.textContent = s.email || "Email the club");
  document.querySelectorAll("[data-club-address]").forEach(e => e.textContent = s.address || "Contact for location");
  const hero = document.querySelector("[data-hero-image]");
  if (hero) {
    if (s.heroImage) {
      hero.style.backgroundImage = `url("${String(s.heroImage).replace(/["\\]/g, "\\$&")}")`;
      hero.classList.remove("hero-empty");
    } else {
      hero.style.backgroundImage = "";
      hero.classList.add("hero-empty");
    }
  }
  const intro = document.querySelector("[data-club-intro]");
  if (intro) intro.textContent = s.intro || fallbackSettings.intro;
}

export async function getSettings() {
  try {
    const snap = await withTimeout(getDoc(doc(db, "armSettings", "main")));
    return snap.exists() ? { ...fallbackSettings, ...snap.data() } : fallbackSettings;
  } catch (error) {
    console.warn("[PUBLIC] Settings could not be loaded:", error);
    return fallbackSettings;
  }
}

/**
 * Apply settings immediately and keep the page synchronized with the admin panel.
 * The listener is intentionally per page; it is cleaned up when the page is hidden.
 */
export async function applySettings() {
  const initial = await getSettings();
  applySettingsToPage(initial);

  let first = true;
  const unsubscribe = onSnapshot(
    doc(db, "armSettings", "main"),
    snap => {
      const settings = snap.exists() ? { ...fallbackSettings, ...snap.data() } : fallbackSettings;
      applySettingsToPage(settings);
      if (!first) document.dispatchEvent(new CustomEvent("settings:updated", { detail: settings }));
      first = false;
    },
    error => console.warn("[PUBLIC] Realtime settings listener failed:", error)
  );

  addEventListener("pagehide", () => unsubscribe(), { once: true });
  return initial;
}

export async function getCollection(name, count = 50) {
  try {
    const q = query(collection(db, name), where("published", "==", true));
    const snap = await withTimeout(getDocs(q));
    return sortContent(snap.docs.map(d => ({ id: d.id, ...d.data() }))).slice(0, count);
  } catch (error) {
    console.warn(`[PUBLIC] Failed to load ${name}:`, error);
    throw new Error("Unable to load club content.");
  }
}

function sortContent(items) {
  return [...items].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
}

export function listenToPublishedCollection(name, onData, onError, count = 50) {
  const q = query(collection(db, name), where("published", "==", true));
  let receivedInitialSnapshot = false;
  const loadingTimeout = setTimeout(() => {
    if (!receivedInitialSnapshot) {
      onError?.("Club content is taking too long to load. Please try again later.");
    }
  }, 12000);

  console.log(`[PUBLIC] Listening to ${name}`);

  const unsubscribe = onSnapshot(
    q,
    snap => {
      receivedInitialSnapshot = true;
      clearTimeout(loadingTimeout);
      const items = sortContent(
        snap.docs.map(d => ({ id: d.id, ...d.data() }))
      ).slice(0, count);
      console.log(`[PUBLIC] ${name}: ${items.length} published document(s)`);
      onData(items);
    },
    error => {
      clearTimeout(loadingTimeout);
      console.error(`[PUBLIC] ${name} listener failed:`, error);
      onError?.(
        error?.code === "permission-denied"
          ? "This content is not publicly readable. Check the Firestore rules."
          : "Club content could not be loaded. Please try again later."
      );
    }
  );

  return () => {
    clearTimeout(loadingTimeout);
    unsubscribe();
  };
}

export async function submitMessage(data) {
  const name = String(data.name || "").trim();
  const email = String(data.email || "").trim();
  const message = String(data.message || "").trim();
  if (!name || !email || !message) throw new Error("Please complete every field.");
  return addDoc(collection(db, "armMessages"), {
    name,
    email,
    message,
    status: "New",
    createdAt: serverTimestamp()
  });
}

export function esc(v = "") {
  return String(v).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
  }[c]));
}

export function imageUrl(item, fallback = "") {
  return item?.imageUrl || item?.image || fallback || "";
}
