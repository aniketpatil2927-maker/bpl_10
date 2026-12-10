# Deployment Guide — BPL Season 10 (बेलवाडी प्रीमियर लीग)

This guide covers deploying the **Frontend to Vercel** and **Backend to Render** using temporary in-memory mock repositories (no database required in this phase).

---

## PART A — GitHub

1. Verify `.gitignore` excludes `node_modules/`, `dist/`, `.env`, `.env.*` (keeping `!.env.example`), `uploads/`, `generated/`, `logs/`, and `*.log`.
2. Commit and push to GitHub:
   ```bash
   git status
   git add -A
   git commit -m "Prepare frontend for Vercel and backend for Render"
   git push -u origin main
   ```
3. Confirm no secrets (`.env` files) are committed before moving to Render/Vercel.

---

## PART B — Render Backend (`backend/`)

1. Open [Render](https://dashboard.render.com) and click **New + → Web Service**.
2. Connect your GitHub repository (`aniketpatil2927-maker/bpl_10`).
3. Configure the service:
   - **Root Directory:** `backend`
   - **Environment / Runtime:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
4. Add **Environment Variables** on Render:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = *(strong random 32+ character string)*
   - `FRONTEND_URL` = `http://localhost:5173` *(update after Vercel deploy in Part E)*
   - `ADMIN_EMAIL` = *(your admin login email)*
   - `ADMIN_PASSWORD` = *(strong admin password)*
   - `REGISTRATION_YEAR` = `2027`
   - `PREVENT_DUPLICATE_MOBILE` = `true`
   *(Do **not** set `DATABASE_URL` yet — the backend starts automatically with temporary mock data.)*
5. Click **Create Web Service**. Render will assign a public URL such as:
   `https://bpl-season-10-api.onrender.com`

---

## PART C — Test Backend

Open in your browser or with `curl`:
```text
https://YOUR-RENDER-URL.onrender.com/health
```
Expected response:
```json
{
  "status": "ok",
  "service": "BPL Season 10 API",
  "database": "not_connected"
}
```
You can also verify teams:
```text
https://YOUR-RENDER-URL.onrender.com/api/teams
```

---

## PART D — Vercel Frontend (`frontend/`)

1. Open [Vercel](https://vercel.com) and click **Add New → Project**.
2. Import your GitHub repository (`aniketpatil2927-maker/bpl_10`).
3. Configure project settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variable**:
   - `VITE_API_URL` = `https://YOUR-RENDER-URL.onrender.com/api`
   *(Never place backend secrets like `JWT_SECRET`, `ADMIN_PASSWORD`, or DB passwords in Vercel.)*
5. Click **Deploy**. Note the deployed Vercel URL, e.g.:
   `https://your-bpl-app.vercel.app`
   (`frontend/vercel.json` ensures React Router routes like `/register`, `/admin/login`, `/admin/dashboard`, and `/admin/registrations/:id` never return 404 on direct refresh.)

---

## PART E — Connect Frontend to Backend (CORS)

1. Go back to your Render backend service → **Environment**.
2. Update:
   - `FRONTEND_URL` = `https://YOUR-FRONTEND.vercel.app`
   *(To allow both production and local dev, use comma-separated values: `https://YOUR-FRONTEND.vercel.app,http://localhost:5173`)*
3. Trigger a **Manual Deploy** / **Save & Redeploy** on Render.
4. Test the live flow end-to-end:
   - `https://YOUR-FRONTEND.vercel.app/register` → submit registration → verify `BPL-2027-006` + HTML preview/print
   - `https://YOUR-FRONTEND.vercel.app/admin/login` → log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` → verify Dashboard, Registrations, and Excel Export.

---

## Phase 2 (Future Database & Permanent Storage)

`DATABASE_URL` will be added in the next deployment phase along with permanent cloud document storage (`CloudStorageService`) so registrations and generated documents persist across Render restarts.
