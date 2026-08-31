import { auth, db } from './firebase.js';
import {
  GoogleAuthProvider, createUserWithEmailAndPassword, getRedirectResult,
  onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, signOut, updateProfile
} from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js';
import { doc, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function firebaseMessage(error) {
  const map = {
    'auth/email-already-in-use':'An account already exists for this email.',
    'auth/invalid-credential':'Email or password is incorrect.',
    'auth/invalid-email':'Enter a valid email address.',
    'auth/unauthorized-domain':'This website is not authorized for Google sign-in. Add the current domain in Firebase Authentication → Settings → Authorized domains.',
    'auth/operation-not-allowed':'This sign-in method is not enabled in Firebase Authentication.',
    'auth/popup-closed-by-user':'Google sign-in was closed before it finished.',
    'auth/popup-blocked':'Your browser blocked the Google sign-in window. Allow pop-ups and try again.',
    'auth/network-request-failed':'Firebase could not be reached. Check your internet connection.',
    'auth/weak-password':'Use a password with at least 6 characters.',
    'auth/user-not-found':'No account was found for this email.',
    'auth/too-many-requests':'Too many attempts. Wait a little and try again.'
  };
  return map[error?.code] || error?.message || 'Something went wrong. Please try again.';
}

function validEmail(email) {
  const value = String(email || '').trim();
  if (!/^\S+@\S+\.\S+$/.test(value)) throw new Error('Enter a valid email address.');
  return value;
}

function providerLabel(user) {
  return user.providerData?.some(p => p.providerId === 'google.com') ? 'Google' : 'Email';
}

export async function syncProfile(user, name = '') {
  if (!user) return;
  const profile = doc(db, 'users', user.uid);
  const activity = doc(db, 'loginActivity', user.uid);
  const data = {
    uid:user.uid,
    name:String(name || user.displayName || '').trim(),
    email:user.email || '',
    photoURL:user.photoURL || '',
    provider:providerLabel(user),
    updatedAt:serverTimestamp(),
    lastLoginAt:serverTimestamp()
  };
  try {
    await runTransaction(db, async tx => {
      const [p,a] = await Promise.all([tx.get(profile), tx.get(activity)]);
      tx.set(profile, p.exists() ? data : {...data, createdAt:serverTimestamp()}, {merge:true});
      const activityData = {...data, accountStatus:'Active', lastLoginAt:serverTimestamp()};
      if (a.exists()) tx.update(activity, {...activityData, loginCount:Number(a.data().loginCount || 0)+1});
      else tx.set(activity, {...activityData, firstLoginAt:serverTimestamp(), loginCount:1});
    });
  } catch (e) {
    console.warn('Profile sync skipped:', e);
  }
}

export async function signUp({name,email,password}) {
  if (!String(name || '').trim()) throw new Error('Enter your name.');
  if (String(password || '').length < 6) throw new Error('Use a password with at least 6 characters.');
  const result = await createUserWithEmailAndPassword(auth, validEmail(email), password);
  await updateProfile(result.user, {displayName:String(name).trim()});
  await syncProfile(result.user, name);
  return result.user;
}

export async function signIn({email,password}) {
  if (!String(password || '')) throw new Error('Enter your password.');
  const result = await signInWithEmailAndPassword(auth, validEmail(email), password);
  await syncProfile(result.user);
  return result.user;
}

export async function googleSignIn() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await syncProfile(result.user);
    return result.user;
  } catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/cancelled-popup-request') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw e;
  }
}

export async function finishGoogleRedirect() {
  const result = await getRedirectResult(auth);
  if (result?.user) await syncProfile(result.user);
  return result?.user || null;
}

export async function resetPassword(email) {
  return sendPasswordResetEmail(auth, validEmail(email));
}

export async function logout() { return signOut(auth); }

export function waitForUser() {
  return new Promise(resolve => {
    const unsub = onAuthStateChanged(auth, user => { unsub(); resolve(user); });
  });
}

export async function isAdmin(user = auth.currentUser) {
  if (!user) return false;
  const token = await user.getIdTokenResult(true);
  return token.claims.admin === true;
}

export async function adminStatus(user = auth.currentUser) {
  if (!user) return false;
  try { return await isAdmin(user); } catch { return false; }
}
