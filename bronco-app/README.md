# Bronco Trainer — Deploy Guide

This is your training app, packaged as a Progressive Web App (PWA). Once deployed, you'll get a real URL you can install to your phone's home screen — works offline, has its own icon, no Claude branding.

---

## What you'll do (about 10 min total, no command line needed)

1. Sign up for free GitHub + Vercel accounts (skip if you have them)
2. Upload this folder to GitHub
3. Connect Vercel to GitHub — it auto-deploys
4. Open the deployed URL on your phone in Safari
5. Add to Home Screen

That's it. No coding. No terminal.

---

## Step 1 — Sign up (free)

- **GitHub** — https://github.com/signup (stores your code)
- **Vercel** — https://vercel.com/signup (deploys it as a website). Choose "Continue with GitHub" to link the accounts.

---

## Step 2 — Upload the project to GitHub

1. Go to https://github.com/new
2. Name the repo `bronco-trainer` (or whatever you want)
3. Leave it Public or Private — both work
4. Click **Create repository**
5. On the next page, click **"uploading an existing file"** (the link in the middle of the page)
6. Drag the **entire contents** of the `bronco-app` folder into the upload area — the `src` folder, the `public` folder, `package.json`, `vite.config.js`, `index.html`, and this README
   - Easier: zip the whole folder, then upload the zip — but GitHub doesn't auto-extract zips, so you'll have to drag the contents instead
   - On Mac: open the folder, ⌘+A to select all, drag into the browser
   - On Windows: same, Ctrl+A → drag
7. Scroll down → **Commit changes**

---

## Step 3 — Deploy on Vercel

1. Go to https://vercel.com/new
2. You'll see a list of your GitHub repositories. Find `bronco-trainer` → click **Import**
3. Vercel auto-detects it's a Vite project. **Don't change anything.** Just click **Deploy**.
4. Wait ~60 seconds. You'll see a confetti animation when it's done.
5. You'll get a URL like `bronco-trainer-abc123.vercel.app`. Tap it — that's your live app.

---

## Step 4 — Install on your phone

1. Open **Safari** on your iPhone (NOT the Claude app, NOT Chrome)
2. Go to your Vercel URL from Step 3
3. Wait for the app to load fully (one time only — after this it works offline)
4. Tap the **Share button** at the bottom of Safari (square with arrow up)
5. Scroll down → **Add to Home Screen**
6. Name it "Bronco" → **Add**
7. Close Safari. Find the Bronco icon on your home screen.
8. Tap it. It opens full-screen, no browser bar, no Claude — just your app.

**Android (Chrome):** Same idea — tap the three dots menu → "Install app" or "Add to Home Screen".

---

## What you get

✅ Works **offline** after first load — gym basements with no signal? Fine.
✅ Real app icon, real app name on your phone
✅ Full-screen, no browser chrome
✅ All your data persists locally (lift logs, completion tracking, settings)
✅ Free forever — Vercel's free tier easily handles personal use

---

## Want to update the program later?

Edit any file in your GitHub repo (web UI is fine, click the pencil icon on the file). Vercel automatically redeploys within ~30 seconds. Open the app on your phone and it'll fetch the new version on next launch.

---

## Custom domain (optional)

Vercel gives you a `.vercel.app` URL by default. If you want `bronco.yourname.com` or similar:

1. Buy a domain (Namecheap, Cloudflare, $10–15/year)
2. In Vercel project settings → **Domains** → add your domain
3. Follow Vercel's DNS instructions

Skip this entirely if you don't care about the URL.

---

## Troubleshooting

**"Add to Home Screen" doesn't appear in Safari?** Make sure you're in **Safari**, not Chrome or in-app browser. The PWA install only works there on iOS.

**App opens but is blank?** Hard refresh: in Safari, hold the reload button → "Reload Without Cache".

**Want to reset your data?** In the app: Settings tab → Reset All Data. Or in Safari: Settings → Safari → Advanced → Website Data → search "vercel" → swipe to delete.

**Need to make changes you don't know how to do?** Bring the question back to a Claude chat with the GitHub URL — easy to walk through.
