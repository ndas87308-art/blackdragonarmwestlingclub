import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const email = 'ndas87308@gmail.com';
const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT || './serviceAccountKey.json';
if (!admin.apps.length) {
  const serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
  admin.initializeApp({credential: admin.credential.cert(serviceAccount)});
}
const user = await admin.auth().getUserByEmail(email);
await admin.auth().setCustomUserClaims(user.uid, { ...(user.customClaims || {}), admin: true });
console.log(`Admin claim granted to ${email}. UID: ${user.uid}`);
console.log('Sign out/in or force-refresh the ID token before testing the Admin button.');
