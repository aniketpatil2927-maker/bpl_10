# BPL Season 10 — Team Ownership Registration System

Complete full-stack team ownership registration, official Marathi A4 document generation (PDF & PNG), Excel reporting, and protected Admin management system for **BPL Season 10**.

## Project Structure

```
BPL10/
├── backend/              # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/       # Env & MySQL pool configuration
│   │   ├── controllers/  # Public & Admin HTTP handlers
│   │   ├── middleware/   # JWT auth, Zod validation, rate limiter, error handler
│   │   ├── models/       # TypeScript domain models
│   │   ├── routes/       # /api & /api/admin routes
│   │   ├── scripts/      # DB migration & seed scripts
│   │   ├── services/     # Business logic, Puppeteer PDF/PNG, ExcelJS
│   │   ├── templates/    # Official A4 BPL Season 10 HTML/SVG templates
│   │   ├── utils/        # Sanitization & atomic registration number generator
│   │   └── validators/   # Zod schemas
│   └── storage/documents # Generated A4 PDFs and PNG previews
├── frontend/             # React + Vite + TypeScript + Tailwind CSS
├── database/
│   ├── migrations/       # MySQL schema DDL
│   └── seed/             # 6 BPL teams seed SQL
└── docs/                 # Documentation
```

## Setup & Database Migration

1. Configure `backend/.env` (copy from `backend/.env.example`) and `frontend/.env` (copy from `frontend/.env.example`).
2. Install dependencies:
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```
3. Run MySQL migrations & seed data:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

## Development & Production Commands

- **Start Backend (Dev):** `npm run dev:backend`
- **Start Frontend (Dev):** `npm run dev:frontend`
- **Production Build (TypeScript + Vite):** `npm run build`
- **Start Production Backend:** `npm --prefix backend start`

## Admin Login & Security

- Login URL: `/admin/login`
- Default dev seed credentials come from `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` in `backend/.env`.
- Passwords are hashed using `bcryptjs` (12 salt rounds).
- Change the admin password immediately in **Admin Panel → Settings → Change Admin Password** (or re-run seed after updating `.env` / database).

## Document Generation Architecture

- **Template:** `backend/src/templates/bplSeason10Template.ts` (A4 portrait HTML/CSS with embedded `@fontsource/noto-sans-devanagari` `.woff2` fonts and inline SVG team shields).
- **Generator Service:** `backend/src/services/documentGenerator.ts` renders the template via headless Chrome/Edge (`puppeteer-core`) to both print-ready A4 PDF and 2x high-DPI PNG preview.
- Updating a registration in Admin automatically regenerates both PDF and PNG files.

## Excel Export

- Powered by `ExcelJS` (`backend/src/services/excelExportService.ts`).
- Exports `BPL_Season_10_Registrations_2027.xlsx` with bold header styling, frozen header row, auto-filters, formatted dates/currency, and auto-sized columns.

## API Endpoints

### Public Endpoints
- `GET /api/teams` — List active BPL teams
- `GET /api/public/settings` — Public form rules, prizes, and declaration text
- `POST /api/registrations` — Submit registration (rate-limited, Zod-validated, generates registration number + PDF/PNG)
- `GET /api/registrations/:registrationNo/status` — Retrieve single registration status
- `GET /api/registrations/:registrationNo/document?type=pdf|png&download=true|false` — View/download own document

### Protected Admin Endpoints (JWT Required)
- `POST /api/admin/login` — Admin authentication
- `GET /api/admin/me` — Current admin profile
- `GET /api/admin/dashboard` — Dashboard KPIs, team stats, daily counts, recent registrations
- `GET /api/admin/registrations` — Paginated, searchable, filterable registrations
- `GET /api/admin/registrations/:id` — Registration details
- `PUT /api/admin/registrations/:id` — Update registration & regenerate PDF/PNG
- `DELETE /api/admin/registrations/:id` — Delete registration and files
- `GET /api/admin/registrations/:id/document` — View/download/regenerate PDF or PNG
- `GET /api/admin/teams` — All teams with registration counts
- `GET /api/admin/settings` / `PUT /api/admin/settings` — Manage BPL document settings & rules
- `POST /api/admin/change-password` — Change current admin password
- `GET /api/admin/export/excel` — Download `.xlsx` export
- `GET /api/admin/export/pdf` — Download summary `.pdf` report
