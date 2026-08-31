# Black Dragon Armwrestling Club — Firebase Edition

This package keeps the Black Dragon website design and adds the WASTRA-style Firebase account/admin architecture.

## Included
- Member sign in with email + password
- Member sign up with email + password
- Google sign in / Google sign up
- Forgot-password email
- Firebase Auth session persistence
- Account page + logout
- Dynamic Admin button on the public website
- Admin login with email/password or Google
- Admin custom-claim protection (`admin: true`)
- Firestore-backed athletes, events, announcements, podium, gallery, messages and club settings
- Admin image uploads compressed and stored in Firestore (no Firebase Storage required)
- Login activity
- Animated red/black dragon aura, cartoon dragon mascot, glowing buttons and motion effects

## Firebase one-time setup
1. Open the Firebase project used by this site.
2. In **Authentication → Sign-in method**, enable:
   - Email/Password
   - Google
3. In **Authentication → Settings → Authorized domains**, add the domain where you host this site (and localhost/127.0.0.1 for local testing if needed).
4. Deploy `firestore.rules`. Images are compressed and stored in Firestore, so Firebase Storage is not required.
5. Make sure your administrator Firebase user has the custom claim:
   `admin: true`

The client Firebase config is in `js/firebase.js` and is safe to expose as a Firebase web configuration. Never put a Firebase Admin service-account private key in this public website folder.

## Admin
Open `admin/login.html`. An account without the `admin` custom claim will be rejected even if the password is correct.

The public site always shows an **ADMIN** button. For an administrator it opens the dashboard; for other users it opens the secure admin login.


## Administrator setup
The secure administrator is `ndas87308@gmail.com`. The frontend never grants admin privileges by email. To grant the Firebase custom claim, install Node dependencies in this folder, place a Firebase service-account JSON file outside public hosting, then run `FIREBASE_SERVICE_ACCOUNT=./serviceAccountKey.json npm run set-admin` (PowerShell: `$env:FIREBASE_SERVICE_ACCOUNT=".\serviceAccountKey.json"; npm run set-admin`). Never upload the service-account JSON to your website or Git repository. After the claim is set, sign out and sign back in.


## Image storage

This version intentionally does not use Firebase Storage. Admin-uploaded player/event/gallery/hero images are compressed in the browser and stored as data URLs in the corresponding Firestore document. This keeps the site compatible with the project's current no-billing setup. Images are capped so documents stay below Firestore's 1 MiB document limit.
