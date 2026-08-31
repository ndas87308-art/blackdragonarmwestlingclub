import { auth, db } from "../../js/firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[char]));
const imageUrl = item => item?.imageUrl || item?.image || "";
const subscriptions = [];

function messageFor(error, fallback) {
  if (error?.code === "permission-denied") {
    return "Firebase denied this operation. Make sure this account has the admin:true custom claim and Firestore rules are deployed.";
  }
  if (error?.code === "unauthenticated") return "Your Firebase session has ended. Please sign in again.";
  if (error?.code === "unavailable") {
    return "The Firebase request timed out or the service is temporarily unavailable. Please try again.";
  }
  if (error?.code === "failed-precondition") return "Firebase is missing a required configuration or index.";
  if (error?.code === "not-found") return "The Firebase document no longer exists.";
  return fallback || error?.message || "Firebase operation failed.";
}

function sortContent(items) { return [...items].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0)); }
function watchCollection(name, onData, onError) {
  let receivedInitialSnapshot = false;
  const timeout = setTimeout(() => { if (!receivedInitialSnapshot) onError?.(); }, 12000);
  const unsubscribe = onSnapshot(collection(db, name), snapshot => {
    receivedInitialSnapshot = true;
    clearTimeout(timeout);
    onData(sortContent(snapshot.docs.map(item => ({ id:item.id, ...item.data() }))));
  }, () => { clearTimeout(timeout); onError?.(); });
  const stop = () => { clearTimeout(timeout); unsubscribe(); };
  subscriptions.push(stop);
  return stop;
}

async function requireAdmin() {
  const user = await new Promise(resolve => {
    let unsubscribe = () => {};
    unsubscribe = onAuthStateChanged(auth, value => { unsubscribe(); resolve(value); });
  });
  if (!user) { location.replace("login.html"); return null; }
  try {
    await user.getIdToken(true);
    const token = await user.getIdTokenResult();
    if (token.claims.admin !== true) {
      $(".admin-note").textContent = "This signed-in account is not an administrator.";
      await signOut(auth);
      setTimeout(() => location.replace("login.html"), 1200);
      return null;
    }
    $(".admin-note").textContent = `Admin verified · ${user.email || "authenticated account"}`;
    return user;
  } catch {
    $(".admin-note").textContent = "Admin verification could not be completed. Please sign in again.";
    return null;
  }
}

async function verifyAdminBeforeWrite() {
  const user = auth.currentUser;
  if (!user) throw new Error("Your Firebase session has ended. Please sign in again.");
  const token = await user.getIdTokenResult(true);
  console.log("[ADMIN] Authenticated UID:", user.uid);
  console.log("[ADMIN] Authenticated email:", user.email || "");
  console.log("[ADMIN] Admin claim:", token.claims.admin);
  if (token.claims.admin !== true) {
    throw new Error("This account does not currently have the Firebase admin:true custom claim.");
  }
  return user;
}

function wireNav() {
  const toggle = $(".side-toggle"), side = $(".side");
  if (toggle && side) toggle.onclick = () => side.classList.toggle("open");
  document.querySelectorAll("[data-logout]").forEach(link => link.onclick = async event => {
    event.preventDefault();
    try { await signOut(auth); location.replace("login.html"); }
    catch { $(".admin-note").textContent = "Logout could not be completed. Please try again."; }
  });
}

async function compressImageToDataUrl(file) {
  if (!file) return null;
  if (!file.type.startsWith("image/")) throw new Error("Choose a valid image file.");
  if (file.size > 12 * 1024 * 1024) throw new Error("Image must be 12 MB or smaller before compression.");

  const bitmap = await createImageBitmap(file);
  const maxDimension = 1600;
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) throw new Error("Your browser could not prepare the image.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  // Firestore documents are limited to 1 MiB. Keep the encoded image comfortably below that limit.
  const maxDataUrlChars = 650_000;
  const formats = ["image/webp", "image/jpeg"];
  let best = "";
  for (const format of formats) {
    for (let quality = 0.86; quality >= 0.42; quality -= 0.08) {
      const candidate = canvas.toDataURL(format, quality);
      if (candidate.length <= maxDataUrlChars) {
        best = candidate;
        break;
      }
    }
    if (best) break;
  }
  if (!best) {
    throw new Error("This image is too detailed to store safely in Firestore. Choose a smaller image.");
  }
  return { imageUrl: best, imageSource: "firestore", imageName: file.name, imageType: best.slice(5, best.indexOf(";")) };
}

function addImageControls(form) {
  const input = $("#image");
  if (!input || $("#image-preview")) return;
  input.closest(".field").insertAdjacentHTML("beforeend", `<img id="image-preview" class="thumb" alt="Current image preview" hidden><label class="check"><input id="removeImage" type="checkbox"> Remove current image</label>`);
  input.addEventListener("change", () => {
    const file = input.files[0], preview = $("#image-preview");
    if (!file) return;
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    $("#removeImage").checked = false;
  });
}

function addContentControls(form, page) {
  const required = {
    athletes:["name"],
    events:["title", "eventDate", "location"],
    announcements:["title", "body"],
    podium:["place", "memberName", "eventName"],
    gallery:["title"]
  }[page] || [];
  required.forEach(name => { if (form.elements[name]) form.elements[name].required = true; });
  if (page === "events" && !form.elements.eventTime) {
    const dateField = form.elements.eventDate.closest(".field");
    dateField.insertAdjacentHTML("afterend", `<div class="field"><label for="eventTime">Time</label><input id="eventTime" name="eventTime" type="time"></div>`);
  }
  if (!form.elements.published) {
    const orderField = form.elements.sortOrder?.closest(".field");
    (orderField || form).insertAdjacentHTML("afterend", `<div class="field"><label class="check"><input id="published" name="published" type="checkbox" checked> Publish on website</label><small class="sub">Uncheck to keep this item as an admin-only draft.</small></div>`);
  }
}

function showPreview(url) {
  const preview = $("#image-preview");
  if (!preview) return;
  preview.hidden = !url;
  preview.src = url || "";
}

function contentData(form, page) {
  const data = {};
  for (const [key, value] of new FormData(form).entries()) {
    if (!["image", "currentImage", "currentImagePath"].includes(key)) data[key] = typeof value === "string" ? value.trim() : value;
  }
  data.sortOrder = Number(data.sortOrder || 0);
  data.published = Boolean(form.elements.published?.checked);
  if (page === "podium") data.place = Number(data.place || 0);
  if (form.elements.featured) data.featured = form.elements.featured.checked;
  return data;
}

function validateContent(page, data, hasImage) {
  const required = {
    athletes:["name"],
    events:["title", "eventDate", "location"],
    announcements:["title", "body"],
    podium:["place", "memberName", "eventName"],
    gallery:["title"]
  }[page] || [];
  if (required.some(field => !data[field])) throw new Error("Complete all required fields before saving.");
  if (page === "gallery" && !hasImage) throw new Error("Choose an image before saving the gallery item.");
  if (data.registrationUrl && !/^https?:\/\//i.test(data.registrationUrl)) throw new Error("Registration links must begin with http:// or https://.");
}

function initDashboard() {
  const cards = [["armAthletes", "count-athletes"], ["armEvents", "count-events"], ["armPodium", "count-podium"], ["armMessages", "count-messages"]];
  cards.forEach(([collectionName, id]) => watchCollection(collectionName, items => { const target = $("#" + id); if (target) target.textContent = items.length; }, () => { const target = $("#" + id); if (target) target.textContent = "—"; }));
}

function initCrud() {
  const form = $("#content-form"), table = $("#content-table"), page = form.dataset.section, collectionName = form.dataset.collection;
  let cache = [];
  addContentControls(form, page);
  addImageControls(form);
  const render = items => {
    cache = items;
    table.innerHTML = cache.map(item => `<tr><td>${imageUrl(item) ? `<img class="thumb" src="${esc(imageUrl(item))}" alt="">` : "—"}</td><td><b>${esc(item.name || item.title || item.memberName || "Untitled")}</b>${item.published ? "" : " <small class=\"sub\">Draft</small>"}</td><td>${esc(item.category || item.role || item.status || item.eventName || item.body || item.eventDate || "")}</td><td><button class="action alt" data-edit="${item.id}">Edit</button> <button class="action alt" data-delete="${item.id}">Delete</button></td></tr>`).join("") || `<tr><td colspan="4"><div class="empty">No records yet.</div></td></tr>`;
  };
  const clear = (preserveNotice = false) => {
    form.reset();
    $("#editId").value = "";
    $("#currentImage").value = "";
    if (!preserveNotice) $("#form-message").textContent = "";
    showPreview("");
    form.querySelector("button[type=submit]").textContent = "Save " + page;
  };
  watchCollection(collectionName, render, () => { table.innerHTML = `<tr><td colspan="4"><div class="empty">Content could not be loaded. Check your Firebase permissions.</div></td></tr>`; });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit]"), notice = $("#form-message");
    if (button.disabled) return;
    button.disabled = true; notice.textContent = "Saving…";
    let newImage = null;
    try {
      await verifyAdminBeforeWrite();
      const id = $("#editId").value;
      const removeImage = $("#removeImage")?.checked;
      const file = $("#image")?.files[0];
      const data = contentData(form, page);
      validateContent(page, data, Boolean(file || (imageUrl({ imageUrl:$("#currentImage").value }) && !removeImage)));
      if (file) newImage = await compressImageToDataUrl(file);
      if (newImage) Object.assign(data, newImage);
      else if (removeImage) Object.assign(data, { imageUrl:"", imageSource:"", imageName:"", imageType:"" });
      let savedRef;
      if (id) {
        savedRef = doc(db, collectionName, id);
        await updateDoc(savedRef, { ...data, updatedAt:serverTimestamp() });
      } else {
        savedRef = await addDoc(collection(db, collectionName), {
          ...data,
          createdAt:serverTimestamp(),
          updatedAt:serverTimestamp()
        });
      }
      console.log("[ADMIN] Firestore save confirmed:", collectionName, savedRef.id);
      notice.textContent = "Saved to Firestore.";
      clear(true);
    } catch (error) {
      notice.textContent = messageFor(error, error?.message || "Could not save this item.");
    } finally { button.disabled = false; }
  });
  table.addEventListener("click", async event => {
    const id = event.target.dataset.edit || event.target.dataset.delete;
    if (!id) return;
    const item = cache.find(entry => entry.id === id);
    if (!item) return;
    if (event.target.dataset.delete) {
      if (!confirm(`Delete “${item.name || item.title || item.memberName || "this item"}”?`)) return;
      try {
        await verifyAdminBeforeWrite();
        await deleteDoc(doc(db, collectionName, id));
      }
      catch (error) { $("#form-message").textContent = messageFor(error, "The item could not be deleted."); return; }
      return;
    }
    $("#editId").value = id;
    $("#currentImage").value = imageUrl(item);
    for (const element of form.elements) if (element.name && element.name in item && element.type !== "file") element.type === "checkbox" ? element.checked = Boolean(item[element.name]) : element.value = item[element.name] ?? "";
    if (form.elements.published) form.elements.published.checked = item.published === true;
    showPreview(imageUrl(item));
    form.querySelector("button[type=submit]").textContent = "Update " + page;
    window.scrollTo({ top:0, behavior:"smooth" });
  });
  $("#cancel-edit").onclick = clear;
}

function initMessages() {
  const body = $("#messages-table");
  watchCollection("armMessages", rows => {
    rows.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    body.innerHTML = rows.map(item => `<tr><td>${esc(item.name)}</td><td>${esc(item.email)}</td><td style="white-space:normal;min-width:260px">${esc(item.message)}</td><td>${esc(item.status || "New")}</td><td>${item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString() : "—"}</td><td><button class="action alt" data-message="${item.id}" data-status="${item.status === "Read" ? "New" : "Read"}">${item.status === "Read" ? "Unread" : "Mark read"}</button></td></tr>`).join("") || `<tr><td colspan="6"><div class="empty">No messages yet.</div></td></tr>`;
  }, () => { body.innerHTML = `<tr><td colspan="6"><div class="empty">Messages could not be loaded.</div></td></tr>`; });
  body.onclick = async event => {
    const id = event.target.dataset.message;
    if (!id) return;
    try {
      await verifyAdminBeforeWrite();
      await updateDoc(doc(db, "armMessages", id), { status:event.target.dataset.status, updatedAt:serverTimestamp() });
    }
    catch (error) { $(".admin-note").textContent = messageFor(error, "Message status could not be updated."); }
  };
}

function initLoginActivity() {
  const body = $("#login-table");
  watchCollection("loginActivity", rows => {
    rows.sort((a, b) => (b.lastLoginAt?.seconds || 0) - (a.lastLoginAt?.seconds || 0));
    body.innerHTML = rows.map(item => `<tr><td>${esc(item.name)}</td><td>${esc(item.email)}</td><td>${esc(item.provider)}</td><td>${item.lastLoginAt?.toDate ? item.lastLoginAt.toDate().toLocaleString() : "—"}</td><td>${item.firstLoginAt?.toDate ? item.firstLoginAt.toDate().toLocaleString() : "—"}</td><td>${esc(item.uid)}</td><td>${esc(item.loginCount || 0)}</td></tr>`).join("") || `<tr><td colspan="7"><div class="empty">No login activity yet.</div></td></tr>`;
  }, () => { body.innerHTML = `<tr><td colspan="7"><div class="empty">Login activity could not be loaded.</div></td></tr>`; });
}

async function initSettings(user) {
  const form = $("#settings-form"), message = $("#settings-message");
  let settings = { clubName:"BLACK DRAGON", tagline:"TRAIN. COMPETE. CONQUER.", intro:"A serious home for armwrestlers. Train with purpose, build real strength and step to the table ready.", phone:"", email:"", address:"", heroImage:"", heroImagePath:"" };
  try {
    const snapshot = await Promise.race([
      getDoc(doc(db, "armSettings", "main")),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Firebase request timed out.")), 10000))
    ]);
    if (snapshot.exists()) settings = { ...settings, ...snapshot.data() };
  }
  catch { message.textContent = "Settings could not be loaded."; }
  ["clubName", "tagline", "intro", "phone", "email", "address"].forEach(key => { form.elements[key].value = settings[key] || ""; });
  $("#firebase-settings").innerHTML = `Project: <b>${esc(auth.app.options.projectId)}</b><br>Signed in as: <b>${esc(user.email || "")}</b><br>Admin claim: <b>true</b>`;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit]");
    if (button.disabled) return;
    button.disabled = true; message.textContent = "Saving…";
    let newImage = null;
    try {
      await verifyAdminBeforeWrite();
      const data = Object.fromEntries(new FormData(form));
      Object.keys(data).forEach(key => data[key] = String(data[key]).trim());
      if (!data.clubName || !data.tagline || !data.intro) throw new Error("Complete the required club details.");
      const file = $("#hero-image").files[0];
      if (file) newImage = await compressImageToDataUrl(file);
      const next = { ...data, ...(newImage ? { heroImage:newImage.imageUrl, heroImageSource:"firestore", heroImageName:newImage.imageName, heroImageType:newImage.imageType } : { heroImage:settings.heroImage || "", heroImageSource:settings.heroImageSource || "", heroImageName:settings.heroImageName || "", heroImageType:settings.heroImageType || "" }), updatedAt:serverTimestamp(), updatedBy:user.uid };
      const settingsRef = doc(db, "armSettings", "main");
      await setDoc(settingsRef, next, { merge:true });
      console.log("[ADMIN] Firestore settings save confirmed:", settingsRef.path);
      settings = { ...settings, ...next };
      message.textContent = "Club settings saved to Firestore.";
    } catch (error) {
      message.textContent = messageFor(error, error?.message || "Club settings could not be saved.");
    } finally { button.disabled = false; }
  });
}

const user = await requireAdmin();
if (user) {
  wireNav();
  if ($("#count-athletes")) initDashboard();
  if ($("#content-form")) initCrud();
  if ($("#messages-table")) initMessages();
  if ($("#login-table")) initLoginActivity();
  if ($("#settings-form")) await initSettings(user);
}
addEventListener("pagehide", () => subscriptions.forEach(unsubscribe => unsubscribe()), { once:true });
