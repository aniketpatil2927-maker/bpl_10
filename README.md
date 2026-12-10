# BPL Season 10 — बेलवाडी प्रीमियर लीग

Team Ownership Registration System for **बेलवाडी प्रीमियर लीग (BPL - Season 10)** backed by **Railway MySQL**.

## Architecture

```text
BPL User
   ↓
React / Vite (Vercel)
   ↓  HTTPS REST API
Node.js + Express (Render / Railway)
   ↓
Service Layer → Repository Layer → MySQL2 Connection Pool
   ↓
Railway MySQL (Persistent Storage)
```

- **Frontend (`frontend/`)**: React, Vite, TypeScript, Tailwind CSS, React Router, Zod, Lucide icons.
- **Backend (`backend/`)**: Node.js, Express.js, TypeScript, `mysql2/promise` pool, JWT authentication, `bcryptjs`, Zod validation, ExcelJS, Puppeteer-core HTML/PDF/PNG document generation.
- **Database (`backend/src/db/`)**: Idempotent SQL migrations, schema, and seed scripts for Railway MySQL and local MySQL.

## Local Setup

### Backend
```bash
cd backend
cp .env.example .env
# Fill DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET, ADMIN_SEED_PASSWORD
npm install
npm run db:migrate
npm run db:seed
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
- Backend Health: `http://localhost:5000/api/health` → `{ "status": "ok", "database": "connected" }`

## Production Build

### Backend
```bash
cd backend
npm install
npm run build
npm run db:migrate
npm run db:seed
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run build
npm run preview
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Railway MySQL, Render, and Vercel deployment instructions.
