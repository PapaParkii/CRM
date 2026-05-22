# CRM Platform

Multi-tenant CRM for managing local business clients. Tracks customers, appointments, orders, payments, loyalty, and campaigns across multiple businesses — with per-business commission tracking.

## Stack

- **Next.js 15** (App Router, TypeScript)
- **Prisma** ORM + **PostgreSQL**
- **NextAuth v4** (JWT sessions, email/password)
- **Tailwind CSS**

---

## Setup

### 1. Prerequisites

- Node.js 18+
- A PostgreSQL database (free options: [Neon](https://neon.tech), [Supabase](https://supabase.com), [Railway](https://railway.app))

### 2. Install dependencies

```bash
cd C:\crm
npm install
```

### 3. Configure environment

Copy `.env.example` to `.env` and fill in your values:

```bash
copy .env.example .env
```

Edit `.env`:
```
DATABASE_URL="postgresql://user:pass@host:5432/crm?sslmode=require"
NEXTAUTH_SECRET="run: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\""
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Run database migrations

```bash
npm run db:push
```

### 5. Seed with demo data

```bash
npm run db:seed
```

This creates:
- **Platform Admin**: `admin@crm.local` / `admin123`
- **Business Admin** (Glamour Studio): `manager@glamourstudio.com` / `salon123`
- 2 sample businesses with customers, appointments, orders, payments

### 6. Start development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Deployment to Vercel + Neon

### 1. Create a Neon database

Go to [neon.tech](https://neon.tech) → New project → copy the connection string.

### 2. Push to GitHub

```bash
git init
git add .
git commit -m "Initial CRM platform"
git remote add origin https://github.com/your-org/crm
git push -u origin main
```

### 3. Deploy to Vercel

1. Import the GitHub repo at [vercel.com/new](https://vercel.com/new)
2. Add environment variables:
   - `DATABASE_URL` — your Neon connection string
   - `NEXTAUTH_SECRET` — a random 32-byte base64 string
   - `NEXTAUTH_URL` — your Vercel deployment URL (e.g. `https://crm.vercel.app`)
3. Deploy

After first deploy, run the seed via Vercel's function logs or temporarily add a seed API route.

---

## Project structure

```
src/
├── app/
│   ├── api/               # REST API route handlers
│   │   ├── auth/          # NextAuth
│   │   ├── businesses/    # CRUD + detail
│   │   ├── customers/     # CRUD + detail
│   │   ├── appointments/  # CRUD
│   │   ├── orders/        # Read
│   │   ├── payments/      # Read + create
│   │   ├── services/      # CRUD
│   │   ├── products/      # CRUD
│   │   ├── loyalty/       # Read
│   │   ├── campaigns/     # Read + create
│   │   └── dashboard/     # Platform metrics
│   ├── (auth)/login/      # Login page
│   └── (dashboard)/       # All protected pages
│       ├── page.tsx        # Main dashboard
│       ├── businesses/     # Businesses list + detail + new
│       ├── customers/      # Customers list + detail + new
│       ├── appointments/   # Appointments list + new
│       ├── orders/         # Orders list
│       ├── payments/       # Payments with commission
│       ├── staff/          # Staff list
│       ├── services/       # Services by category
│       ├── products/       # Products + inventory
│       ├── loyalty/        # Loyalty accounts by tier
│       └── campaigns/      # Campaign list + metrics
├── components/
│   ├── sidebar.tsx         # Nav sidebar
│   ├── stat-card.tsx       # Metric card
│   └── session-provider.tsx
├── lib/
│   ├── prisma.ts           # Prisma client singleton
│   ├── auth.ts             # NextAuth config
│   └── utils.ts            # formatCurrency, statusBadge, etc.
└── middleware.ts            # Protect all routes except /login
prisma/
├── schema.prisma           # All 16 ERD entities + User + commission_rate
└── seed.ts                 # Demo data + login accounts
```

---

## User roles

| Role | Access |
|------|--------|
| `platform_admin` | See ALL businesses, customers, payments, full commission dashboard |
| `business_admin` | See only their own business data, can edit business settings |
| `manager` | Same scope as business_admin |
| `staff` | Same scope, read-heavy |

---

## Commission tracking

Every `Business` has a `commissionRate` (default 10%). Commission is calculated as:

```
commission = SUM(completed payments) × commissionRate
```

Visible on:
- **Dashboard** → Business Revenue & Commission table
- **Payments** page → per-row commission column + totals
- **Business detail** → commission breakdown

---

## Useful commands

```bash
npm run dev          # Start dev server
npm run db:push      # Apply schema changes to DB (no migration files)
npm run db:migrate   # Create a migration file + apply
npm run db:seed      # Seed demo data
npm run db:studio    # Open Prisma Studio (visual DB browser)
npm run build        # Production build
```
