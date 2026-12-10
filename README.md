# BPL Season 10 — बेलवाडी प्रीमियर लीग

Team Ownership Registration System for **बेलवाडी प्रीमियर लीग (BPL - Season 10)**.

## Architecture

```text
React / Vite (Vercel)
        ↓  HTTPS REST API
Render Node / Express API (Temporary Mock Repositories)
        ↓  Future Phase
MySQL Database (Not Connected Yet)
```

- **Frontend (`frontend/`)**: React, Vite, TypeScript, Tailwind CSS, React Router, Zod, Lucide icons.
- **Backend (`backend/`)**: Node.js, Express.js, TypeScript, JWT authentication, Zod validation, ExcelJS, Puppeteer-core HTML/PDF/PNG document generation, Repository abstraction (`Mock*Repository` active when `DATABASE_URL` is unset; `MySQL*Repository` ready for Phase 2).
- **Database (`database/`)**: MySQL schema & seed scripts prepared for the next phase.

## Local Setup

### Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

- Frontend URL: `http://localhost:5173`
- Backend Health: `http://localhost:5000/health`

### Environment Variables (`VITE_API_URL`)
- **Development:** `VITE_API_URL=http://localhost:5000/api`
- **Production (Vercel):** `VITE_API_URL=https://YOUR-RENDER-BACKEND.onrender.com/api`

## Production Build

### Backend
```bash
cd backend
npm install
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run build
npm run preview
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for full GitHub, Render, and Vercel deployment instructions.
