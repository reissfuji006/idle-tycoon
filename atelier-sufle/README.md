# Atelier Suflé

Website for **Atelier Suflé**: one-to-one flute lessons with Suhsuan Wang in Bonn, Köln and online, in English, German, Traditional and Simplified Chinese.

- Fast static pages (good for Google), published on **Firebase Hosting** from a **private** GitHub repository.
- Built for one goal: visitors understand the offer in seconds and send Suhsuan a message through a 3-field form. Her email address is not shown on the pages (only in the Impressum, where German law requires it).
- An **admin mode** on the site itself, invisible to visitors: Suhsuan opens it with the discreet **Admin** link in the footer (or `…/#admin`), signs in with Google and changes texts, photos, lessons, news and sections without touching code.

## How it works

```
content/site.json             All content: texts in 4 languages, photos, lists, sections, settings
assets/js/render.mjs          Draws the page from the content. Shared by the build and the admin mode
assets/js/main.mjs            Page start (behaviours, footer "Admin" link). No backend call for visitors
assets/js/behaviors.mjs       Music staff and flute sound, form, menu, mobile booking bar
assets/js/admin.mjs           Admin login (Google) and edit mode, loaded only on demand
assets/js/firebase-config.js  Firebase web settings (public by design) and App Check site key
assets/js/vendor/             Firebase SDK and Chinese converter, bundled (npm run vendor)
firebase/*.rules              Security rules: database and photos
firebase.json                 Hosting: published folder and HTTP security headers
scripts/build.mjs             Builds index.html, de/, zh-hant/, zh-hans/, sitemap.xml, robots.txt
scripts/dist.mjs              Assembles _site/: only public files, minified, content without private settings
scripts/pull-content.mjs      Reads the published content with a service account (server side)
.github/workflows/deploy.yml  Pull + build + publish on Firebase Hosting (push, every 30 min, on demand)
impressum.html, datenschutz.html, assets/css/legal.css   Legal pages (German law)
```

Publishing flow: Suhsuan clicks **Publish** → the content is saved in Firebase (readable by admins only) → within 30 minutes the workflow reads it with its service account, rebuilds the static pages and publishes them. Every published version is kept and can be restored.

## Security

What visitors receive cannot be hidden (a browser must download a page to show it; "inspect element" only shows what was downloaded, and blocking it is useless). So the design is: **nothing sensitive is ever sent to the browser, and everything that matters is enforced on Google's servers.**

- **Visitors only get static files**: pages, styles, scripts and photos. Their browser never talks to the database. No README, scripts, rules, package files or source content are published (`scripts/dist.mjs`); scripts and styles are minified.
- **Database closed**: content, history and the admin list are readable and writable by admins only (`firebase/firestore.rules`). The deploy workflow reads with a service account, server side.
- **Photos**: uploaded by admins only (images under 8 MB); nobody can list or browse the folder; each photo is reachable only through its unguessable download URL.
- **Admin login**: Google sign-in only (protected by the Google account and its 2-step verification). An account that is not in `/admins` is refused and signed out. Nobody can make themselves admin.
- **App Check (reCAPTCHA v3)**: once enabled, only this website can call Firebase; the public API key is useless to bots.
- **HTTP security headers** (`firebase.json`): Content-Security-Policy (scripts only from this site and the Google sign-in/reCAPTCHA hosts, no inline code), anti-clickjacking (`frame-ancestors 'none'`, `X-Frame-Options: DENY`), `nosniff`, strict referrer, permissions policy, HSTS.
- **Private repository**: the source code and this README are not public.
- **Form**: posts to FormSubmit; set the FormSubmit alias (below) so the email leaves the page source too.

Values in `firebase-config.js` (API key, project id, App Check site key) are public identifiers, not secrets. The only secret is the service account key, stored as an encrypted GitHub secret.

## Setup (once)

### 1. Firebase project
1. <https://console.firebase.google.com> → **Add project** `atelier-sufle` (Analytics not needed). Note the **project ID**.
2. **Upgrade to Blaze** (pay as you go; this site stays within the free quota). Set a **budget alert** of 1 € in Google Cloud Billing.
3. **Authentication → Sign-in method**: enable **Google** only. Under **Settings → User actions**, keep "Enable create (sign-up)" for Google; leave Email/Password **disabled**. **Settings → Authorized domains**: the `web.app` domain is included; add the own domain later.
4. **Firestore Database → Create database**: location **europe-west3 (Frankfurt)**, production mode. **Rules**: paste `firebase/firestore.rules` → Publish.
5. Firestore **Data** → collection `admins` → document ID `hsuan41213@gmail.com` (lowercase) → field `role` = `admin`.
6. **Storage → Get started**, location **europe-west3**. **Rules**: paste `firebase/storage.rules` → Publish.
7. **Project settings → Your apps → Web (</>)** → register "Atelier Suflé", tick **Firebase Hosting** → copy `apiKey`, `authDomain`, `projectId`, `storageBucket`, `appId` into `assets/js/firebase-config.js`.
8. In `content/site.json`, set `settings.siteUrl` to `https://<project-id>.web.app/` (or the own domain).

### 2. App Check (anti-bot)
1. <https://www.google.com/recaptcha/admin> → create a **reCAPTCHA v3** key for the site's domain(s) → put the **site key** in `firebase-config.js` (`appCheckSiteKey`).
2. Firebase **App Check** → register the web app with the reCAPTCHA v3 **secret key** → after a few days of normal use, click **Enforce** for Firestore, Storage and Authentication.

### 3. Restrict the API key
Google Cloud Console → **APIs & Services → Credentials** → the "Browser key" → **Application restrictions: Websites**: `https://<project-id>.web.app/*`, `https://<project-id>.firebaseapp.com/*` (and the own domain) → **API restrictions**: Identity Toolkit API, Token Service API, Cloud Firestore API, Cloud Storage for Firebase API, Firebase App Check API.

### 4. GitHub (private repository) and deployment
1. Create a **private** repository `atelier-sufle` and push this folder to its root.
2. Google Cloud Console → **IAM → Service accounts** → create `github-deploy` with roles **Firebase Hosting Admin** and **Cloud Datastore Viewer** → **Keys → Add key → JSON**.
3. GitHub → **Settings → Secrets and variables → Actions**: secret `FIREBASE_SERVICE_ACCOUNT` = the whole JSON key; variable `FIREBASE_PROJECT_ID` = the project ID. Then delete the downloaded key file.
4. **Actions → Build and deploy → Run workflow**. The site is live at `https://<project-id>.web.app/`.

### 5. Before going live
1. **Impressum**: fill in the postal address (required by § 5 DDG; a business address works, a P.O. box does not). The Impressum must also show an email address: a dedicated one can replace Suhsuan's.
2. **Contact form**: send a first message; FormSubmit emails Suhsuan a confirmation link (click once). That email also gives a random form address: put it in `settings.formEndpoint` in `content/site.json` (e.g. `https://formsubmit.co/abc123…`) so her email disappears from the page source.
3. **Owner account**: Suhsuan turns on **2-step verification** on her Google account.

## Admin mode: what Suhsuan can do

After signing in, a dark bar appears at the bottom of the page:

- **Edit page**: click any text to change it. Texts are per language (switch language in the bar). Traditional Chinese changes are copied to Simplified Chinese on Publish, unless the Simplified page was edited by hand.
- **Photos**: click a photo to replace it (resized automatically); add photos to Music or to news items.
- **Lists**: add, move or remove items in "For", "Lesson length", "Where", "How to start", Music photos and News.
- **Sections**: move, hide/show, add a new section anywhere; delete added sections.
- **News & events**: date, title, text, photo, link. Hidden from visitors until the first item is published.
- **Settings**: page title and description for Google (per language), contact email (form recipient), Instagram.
- **Publish** (online within 30 minutes) / **Discard changes** / **History** (restore any of the last 20 versions).

## SEO checklist

1. After publishing: **Google Search Console** → add the site → submit `sitemap.xml` (also Bing Webmaster Tools).
2. **Google Business Profile** "Atelier Suflé" (music/flute teacher, service area Bonn and Köln), linked to the German page; ask students and parents for reviews. Never invent reviews (illegal in Germany, UWG).
3. Site link in the Instagram bio.
4. Own domain (e.g. `ateliersufle.de`): Firebase **Hosting → Add custom domain**, add it to Auth authorized domains, reCAPTCHA domains and the API key restrictions, update `settings.siteUrl`.

## For developers

```
npm ci              install build tools
npm run build       build the pages from content/site.json
npm run dist        assemble the public folder _site/ (what is published)
npm run pull        read the published content (needs FIREBASE_SERVICE_ACCOUNT, or FIRESTORE_EMULATOR_HOST)
npm run vendor      re-bundle Firebase and the Chinese converter after upgrading them
python3 scripts/make_sound.py assets/audio 2 0.46   regenerate the flute sounds (keep BEAT in behaviors.mjs equal)
```

Local test with the emulators (Java 11+ and `firebase-tools`): `npm run build && npm run dist`, then `npx firebase-tools emulators:start --only auth,firestore,storage,hosting --project demo-sufle`. For an admin test, use a copy of `_site` whose `firebase-config.js` has `projectId: 'demo-sufle', useEmulators: true, allowPasswordLogin: true`, and add the emulator addresses to a test copy of the Content-Security-Policy (never commit either).

## Quality checks run before delivery

- Production bundle under the production headers (Hosting emulator): 4 language pages and the legal pages render with **no Content-Security-Policy violation**; sound, form and admin dialog work; the site cannot be framed; README, scripts, rules, package and workflow files return 404; the public content has no email.
- Server-side protection (emulators): anonymous and non-admin reads of the content, history and admin list refused (403); photo folder not listable; a photo is not readable by its path without its token; non-admin Google/email accounts refused; admin edit, upload and publish work under the security policy; the pipeline reads the content server side and visitors see it after the rebuild, still without any request to the database.
- Not testable in the build environment: the real Google sign-in window and reCAPTCHA (their hosts are blocked there).
- html-validate: no errors. axe-core (WCAG 2.2 AA): no violations.
