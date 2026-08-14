# 09 DEV ONBOARDING — Step-by-Step Developer Setup Guide

**System**: NotaSys v2 — Notary Office Management System  
**Repository**: `https://github.com/sohnngoc/NotaSystem`  
**Prerequisites**: Node.js >= 24.15.0, npm >= 11.12.1, Git

---

## 1. Quick Start Installation

Execute the following commands in your terminal to set up a local workspace:

```bash
# 1. Clone the repository
git clone https://github.com/sohnngoc/NotaSystem.git
cd NotaSystem

# 2. Checkout stable Phase 2 checkpoint tag
git checkout phase-2-complete

# 3. Install dependencies using exact lockfile
npm ci

# 4. Create local environment configuration
cp .env.example .env.local
```

---

## 2. Environment Configuration

Edit `.env.local` and insert API keys from your Supabase Dashboard:

```env
# Supabase Cloud Project Configuration
NEXT_PUBLIC_SUPABASE_URL=https://prztwexbafefsfutrrfs.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_key_here

# Server-Only Secret Key (NEVER expose to client code)
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_key_here
```

---

## 3. Run Quality Verification Suite

Verify that your local environment passes all baseline quality gates:

```bash
# Check code formatting
npm run format:check

# Run TypeScript type check (0 errors required)
npm run typecheck

# Run ESLint (0 warnings required)
npm run lint

# Run Unit Tests (Vitest)
npm run test

# Run Production Build
npm run build
```

---

## 4. Start Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Key Routes to Verify Smoke Test:

- `/` — Overview Dashboard
- `/intake` — Reception Intake
- `/dossiers` — Dossier List & Kanban Board
- `/customers` — Customer Directory
- `/assets` — Asset Directory (Land GCNs & Vehicle Plates)
- `/appointments` — Customer Appointments
- `/fast-services` — Fast Services Hub
- `/admin/templates` — Contract Templates & Witness Clauses
- `/archive` — File Archive Dashboard
