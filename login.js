import { auth } from '../../js/firebase.js';
import { signIn, googleSignIn, firebaseMessage, isAdmin, finishGoogleRedirect } from '../../js/auth-service.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';

const form = document.querySelector('#login-form');
const error = document.querySelector('#login-error');
const emailInput = document.querySelector('#email');
const passwordInput = document.querySelector('#password');
const loginButton = form?.querySelector('.login-btn');
const googleButton = document.querySelector('#google-login');

function show(message = '', type = 'error') {
  error.textContent = message;
  error.className = type === 'success' ? 'error success' : 'error';
}

async function enter(user) {
  if (!user) return;
  try {
    const admin = await isAdmin(user);
    if (admin) {
      show('Administrator verified. Opening control room…', 'success');
      location.replace('index.html');
    } else {
      show('Signed in successfully, but this account does not have the Firebase admin claim. Ask the club owner to grant admin access.');
    }
  } catch (e) {
    show(firebaseMessage(e));
  }
}

finishGoogleRedirect()
  .then(user => { if (user) enter(user); })
  .catch(e => show(firebaseMessage(e)));

onAuthStateChanged(auth, user => { if (user) enter(user); });

form?.addEventListener('submit', async e => {
  e.preventDefault();
  loginButton.disabled = true;
  loginButton.textContent = 'VERIFYING…';
  show('');
  try {
    const user = await signIn({ email: emailInput.value, password: passwordInput.value });
    await enter(user);
  } catch (e) {
    show(firebaseMessage(e));
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = 'ENTER CONTROL ROOM';
  }
});

googleButton?.addEventListener('click', async e => {
  e.currentTarget.disabled = true;
  e.currentTarget.innerHTML = '<b>G</b> OPENING GOOGLE…';
  show('');
  try {
    const user = await googleSignIn();
    if (user) await enter(user);
  } catch (err) {
    show(firebaseMessage(err));
  } finally {
    e.currentTarget.disabled = false;
    e.currentTarget.innerHTML = '<b>G</b> CONTINUE WITH GOOGLE';
  }
});
