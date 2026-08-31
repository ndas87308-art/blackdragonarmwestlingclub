import { auth } from './firebase.js';
import { signIn, signUp, googleSignIn, resetPassword, firebaseMessage, finishGoogleRedirect } from './auth-service.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';

const form=document.querySelector('#login-form') || document.querySelector('#signup-form');
const msg=document.querySelector('#auth-message');
const emailInput=document.querySelector('#email');
const passwordInput=document.querySelector('#password');
const nameInput=document.querySelector('#name');
const confirmInput=document.querySelector('#confirm');
const requestedRedirect = new URLSearchParams(location.search).get('redirect');
const safeRedirect = requestedRedirect && /^[-a-zA-Z0-9_]+\.html$/.test(requestedRedirect) ? requestedRedirect : 'index.html';
const setMsg=t=>{msg.textContent=t||''};
const busy=(b,on,text)=>{b.disabled=on;if(on){b.dataset.original=b.textContent;b.textContent=text}else b.textContent=b.dataset.original||b.textContent};

onAuthStateChanged(auth,user=>{ if(user && (location.pathname.endsWith('/login.html') || location.pathname.endsWith('/signup.html'))) location.replace(safeRedirect); });
finishGoogleRedirect().catch(e=>setMsg(firebaseMessage(e)));

if(document.querySelector('#login-form')){
  form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('.auth-submit');busy(b,true,'SIGNING IN…');setMsg('');try{await signIn({email:emailInput.value,password:passwordInput.value});location.assign(safeRedirect)}catch(err){setMsg(firebaseMessage(err))}finally{busy(b,false)} });
  document.querySelector('#google-login').onclick=async e=>{busy(e.currentTarget,true,'OPENING GOOGLE…');setMsg('');try{const u=await googleSignIn();if(u)location.assign(safeRedirect)}catch(err){setMsg(firebaseMessage(err))}finally{busy(e.currentTarget,false)}};
  document.querySelector('#forgot').onclick=async()=>{if(!emailInput.value.trim()){setMsg('Enter your email first.');return}try{await resetPassword(emailInput.value);setMsg('Password reset email sent. Check your inbox.')}catch(err){setMsg(firebaseMessage(err))}};
}else{
  const password=passwordInput, strength=document.querySelector('#strength');
  password.addEventListener('input',()=>{strength.textContent=password.value.length>=10?'Strong password.':password.value.length>=6?'Good — you can make it stronger.':'Use 6+ characters.'});
  form.addEventListener('submit',async e=>{e.preventDefault();if(password.value!==confirmInput.value){setMsg('Passwords do not match.');return}const b=form.querySelector('.auth-submit');busy(b,true,'CREATING…');setMsg('');try{await signUp({name:nameInput.value,email:emailInput.value,password:password.value});location.assign(safeRedirect)}catch(err){setMsg(firebaseMessage(err))}finally{busy(b,false)}});
  document.querySelector('#google-signup').onclick=async e=>{busy(e.currentTarget,true,'OPENING GOOGLE…');setMsg('');try{const u=await googleSignIn();if(u)location.assign(safeRedirect)}catch(err){setMsg(firebaseMessage(err))}finally{busy(e.currentTarget,false)}};
}
