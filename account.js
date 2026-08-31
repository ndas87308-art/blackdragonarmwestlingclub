import { auth } from './firebase.js';
import { logout } from './auth-service.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
const box=document.querySelector('#profile');
onAuthStateChanged(auth,user=>{if(!user){location.replace('login.html?redirect=account.html');return}box.innerHTML=`<div class="kicker">SIGNED IN</div><h2>${escapeHtml(user.displayName||'Black Dragon Member')}</h2><p class="muted">${escapeHtml(user.email||'')}</p>${user.photoURL?`<img class="account-avatar" src="${escapeHtml(user.photoURL)}" alt="">`:''}`});
document.querySelector('#logout').onclick=async()=>{await logout();location.replace('index.html')};
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
