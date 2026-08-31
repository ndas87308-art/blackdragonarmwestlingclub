import { applySettings, submitMessage } from "./site-data.js";
applySettings();
const form=document.getElementById("contact-form"), msg=document.getElementById("contact-message");
form.addEventListener("submit",async e=>{e.preventDefault(); const b=form.querySelector("button"); b.disabled=true; msg.textContent="Sending…"; try{const d=Object.fromEntries(new FormData(form)); await submitMessage(d); form.reset(); msg.textContent="Message sent. The club can now see your enquiry."; }catch(err){console.error(err); msg.textContent="Could not send your message. Please try again."; }finally{b.disabled=false;}});
