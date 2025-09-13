# Next.js Product API (Neon PostgreSQL)

Simple Next.js (App Router) backend exposing Product CRUD APIs powered by Neon PostgreSQL.

## Quick Start

1. **Install**  
   ```bash
   npm i
   ```

2. **Configure env**  
   Copy `.env.example` to `.env.local` and set:
   - `DATABASE_URL` from Neon (enable `?sslmode=require`)
   - `SEED_ON_START=true` if you want automatic mock data on cold start

3. **Run**  
   ```bash
   npm run dev
   ```
   Server will run at http://localhost:3000

## API

Prefix: `/api/v1`

- `GET /api/v1/products` → List with pagination, search, filters, sorting  
  Query: `page`, `pageSize`, `q`, `productType`, `isActive`, `sortBy`, `sortDir`

- `GET /api/v1/products/:id` → Get by id

- `POST /api/v1/products` → Create  
  Body: JSON Product (without id)

- `PUT /api/v1/products/:id` → Update

- `DELETE /api/v1/products/:id` → Delete

## Deploy to Vercel

- Set `DATABASE_URL` and `SEED_ON_START` in Vercel Project → Settings → Environment Variables
- Push this repo to GitHub and import to Vercel
- Build & deploy

