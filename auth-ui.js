import { auth } from './firebase.js';
import { adminStatus, finishGoogleRedirect, logout } from './auth-service.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';

function makeLink(href, text, cls='auth-link') {
  const a=document.createElement('a'); a.href=href; a.textContent=text; a.className=cls; return a;
}

async function render(user) {
  for (const slot of document.querySelectorAll('[data-auth-slot]')) {
    slot.innerHTML='';
    if (!user) {
      slot.append(makeLink('login.html','SIGN IN','auth-link'));
      slot.append(makeLink('signup.html','JOIN','auth-cta'));
      slot.append(makeLink('admin/login.html','ADMIN','auth-link admin-link'));
      continue;
    }
    const account=makeLink('account.html', user.displayName ? user.displayName.toUpperCase() : 'ACCOUNT','auth-link');
    slot.append(account);
    const admin=makeLink('admin/login.html','ADMIN','auth-link admin-link');
    slot.append(admin);
    const out=document.createElement('button'); out.className='auth-link auth-logout'; out.textContent='LOG OUT';
    out.addEventListener('click', async()=>{ await logout(); location.reload(); }); slot.append(out);
    if (await adminStatus(user)) { admin.href='admin/index.html'; admin.classList.add('is-admin'); admin.textContent='ADMIN ↗'; }
  }
}

finishGoogleRedirect().catch(console.warn);
onAuthStateChanged(auth, render);
