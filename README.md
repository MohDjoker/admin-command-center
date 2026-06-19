# Admin Command Center — Deployment Guide

A full multi-user company management web app with role-based access (Admin / Editor / Viewer), built with Next.js + Supabase. Follow these steps in order — no coding experience needed.

---

## ✅ STEP 1 — Create your Supabase project

1. Go to **https://supabase.com** → sign up (free) → **New Project**
2. Name it (e.g. `company-admin`), set a strong database password (save it), choose the region closest to you
3. Wait ~2 minutes while it provisions

## ✅ STEP 2 — Set up the database

1. In your Supabase project, open **SQL Editor** (left sidebar)
2. Click **New Query**
3. Open the file `supabase-schema.sql` from this project, copy **all** of it, paste into the editor
4. Click **Run** (bottom right)
5. You should see "Success. No rows returned" — that means it worked

This creates 4 tables (`profiles`, `tasks`, `consumption`, `maintenance`) with security rules already configured for your 3 roles.

## ✅ STEP 3 — Get your API keys

1. In Supabase, go to **Settings** (gear icon) → **API**
2. Copy two values:
   - **Project URL** (looks like `https://xxxxx.supabase.co`)
   - **anon public** key (a long string starting with `eyJ...`)
3. Open the `.env.example` file in this project, rename it to `.env.local`, and paste in your two values:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-key-here
```

## ✅ STEP 4 — Push this code to GitHub

1. Go to **github.com** → sign up if needed → click **New repository**
2. Name it `admin-command-center` → Create
3. On your computer, open a terminal in this project folder and run:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/admin-command-center.git
git push -u origin main
```

(Replace `YOUR_USERNAME` with your GitHub username — GitHub shows you this exact command on the new repo page.)

## ✅ STEP 5 — Deploy to Vercel (this makes it live online)

1. Go to **https://vercel.com** → sign up with your GitHub account (free)
2. Click **Add New** → **Project**
3. Select your `admin-command-center` repo → **Import**
4. Before deploying, expand **Environment Variables** and add the same two values from Step 3:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Click **Deploy**
6. Wait ~1–2 minutes — you'll get a live URL like `admin-command-center.vercel.app` 🎉

Your site is now online and accessible from anywhere.

## ✅ STEP 6 — Create your Admin account

1. Visit your live URL → it redirects to `/login`
2. Click **Create account** → enter your email and a password → Create Account
3. Check your email and click the confirmation link (Supabase sends this automatically)
4. Go back to Supabase → **Table Editor** → `profiles` table
5. Find your row (by email) → click the `role` cell → change it from `viewer` to `admin` → press Enter

You are now the Admin. Refresh your site and you'll have full access, including the **Manage Users** page in the sidebar.

## ✅ STEP 7 — Invite your team

1. Send them your live URL
2. They click **Create account** and sign up themselves — they start as **Viewer** (read-only) automatically
3. You go to **Manage Users** in your sidebar → change their role to **Editor** or **Admin** as needed

---

## How roles work

| Role | Can View | Can Add/Edit | Can Delete | Manage Users |
|---|---|---|---|---|
| **Viewer** | ✅ | ❌ | ❌ | ❌ |
| **Editor** | ✅ | ✅ | ❌ | ❌ |
| **Admin** | ✅ | ✅ | ✅ | ✅ |

These rules are enforced at the database level (Row Level Security in Supabase), not just hidden in the interface — so even a technical user can't bypass them by editing the page.

## Updating the site later

Any time you want to change something, edit the files and run:
```bash
git add .
git commit -m "describe your change"
git push
```
Vercel automatically redeploys within ~1 minute of every push.

## Local testing (optional)

If you want to preview changes on your computer before pushing:
```bash
npm install
npm run dev
```
Then open `http://localhost:3000`

## Costs

Both Supabase and Vercel free tiers comfortably cover a small/medium company's usage (thousands of records, multiple users). You won't pay anything unless you scale significantly — and you'll see clear warnings before that happens.
