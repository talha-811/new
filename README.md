# Crete Chem — Construction Chemicals Catalog & Admin Dashboard

A clean, zero-Prisma Next.js + PostgreSQL (`pg`) single-page catalog landing page and authenticated Admin Dashboard for **Crete Chem** (*We Understand Concrete*).

## Features

- **Single-Page Product Catalog**: Products organized under **Services → Subcategories → Products**, with service tabs, subcategory filter pills, and live search.
- **Direct WhatsApp Quotation & Google Maps Directions**: Every CTA and product card links directly to WhatsApp (`+923008548956`) pre-filled with `"I want a quotation of your products"`, and Directions buttons open your Google Maps address.
- **Protected Admin Dashboard (`/admin`)**:
  - Secure email/password login (`bcryptjs` + signed HTTP-only JWT cookie).
  - Full CRUD for **Services**, **Subcategories**, **Products**, and **Site Settings & Maps**.
- **Zero-Prisma PostgreSQL Driver (`pg`)**:
  - Standard `next build` on Vercel — no Prisma generation, no binary targets, no build-time database migrations.
  - Automatically detects `DATABASE_URL`, `POSTGRES_PRISMA_URL`, `POSTGRES_URL`, or `NEON_DATABASE_URL`, creates PostgreSQL tables on first request, and seeds all 5 services, 25 subcategories, initial products, settings, and the default admin user.

## Deploying to Vercel

1. Push this repository to GitHub and import it into [Vercel](https://vercel.com).
2. In your Vercel project, go to **Storage → Create Database → Neon Postgres** (or connect Supabase / Railway Postgres).
3. Under **Project Settings → Environment Variables**, ensure:
   - `DATABASE_URL` *(auto-set when connecting Neon / Vercel Postgres)*
   - `JWT_SECRET` *(any long random string)*
   - `ADMIN_EMAIL` *(optional, defaults to `admin@cretechem.com`)*
   - `ADMIN_PASSWORD` *(optional, defaults to `CreteChem@2026`)*
4. Deploy! Tables and initial seed data initialize automatically on the first request.

### Default Admin Credentials
- **Email**: `admin@cretechem.com`
- **Password**: `CreteChem@2026`

## Local Development

```bash
npm install
npm run dev
```
