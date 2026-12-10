# Deployment Guide — BPL Season 10 (बेलवाडी प्रीमियर लीग) with Railway MySQL

---

## PART A — GitHub

1. Verify `.gitignore` excludes `node_modules/`, `dist/`, `.env`, `.env.*` (keeping `!.env.example`), `uploads/`, `generated/`, `logs/`, and `*.log`.
2. Commit and push to GitHub:
   ```bash
   git status
   git add -A
   git commit -m "Integrate Railway MySQL persistent database"
   git push -u origin main
   ```

---

## PART B — Railway MySQL Database

1. Open [Railway](https://railway.app) → **New Project → Provision MySQL**.
2. Open the MySQL service **Variables** tab and copy:
   - `MYSQLHOST`
   - `MYSQLPORT`
   - `MYSQLUSER`
   - `MYSQLPASSWORD`
   - `MYSQLDATABASE`
   *(If deploying the backend directly on Railway inside the same project, Railway injects these variables automatically.)*

---

## PART C — Backend (`backend/`) on Render or Railway

1. Create a **Web Service** pointing to `backend/` in your GitHub repo.
2. Configure:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
3. Set **Environment Variables**:
   - `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` *(from Railway MySQL)*
   - `NODE_ENV=production`
   - `JWT_SECRET=<strong-32+-char-secret>`
   - `FRONTEND_URL=https://YOUR-FRONTEND.vercel.app`
   - `ADMIN_SEED_EMAIL=<admin-email>`
   - `ADMIN_SEED_PASSWORD=<strong-admin-password>`
4. Run database migrations and initial seed once against Railway MySQL:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
5. Verify health check:
   ```text
   https://YOUR-BACKEND-URL/api/health
   ```
   Expected when connected:
   ```json
   {
     "status": "ok",
     "database": "connected"
   }
   ```
   If Railway MySQL is unreachable, `/api/health` returns HTTP `503` with `{ "status": "error", "database": "disconnected" }`.

---

## PART D — Frontend (`frontend/`) on Vercel

1. Import the GitHub repository into [Vercel](https://vercel.com) with **Root Directory:** `frontend`.
2. Framework: `Vite`, Build Command: `npm run build`, Output Directory: `dist`.
3. Set environment variable:
   - `VITE_API_URL=https://YOUR-BACKEND-URL/api`
4. Deploy and update `FRONTEND_URL` on your backend to match the Vercel URL.
