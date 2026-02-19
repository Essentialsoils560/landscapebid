# LandscapeBid - Professional Estimating Software

## Overview

LandscapeBid is a full-stack web application for landscape contractors to create, manage, and track job bids/estimates. Users can create jobs with line items that include quantity, unit cost, and markup percentages, then track bid statuses (draft, sent, accepted, declined, closed/lost). The app provides a dashboard with key metrics (total quotes, quotes sent, awaiting response, jobs won), a companies section for quick access to per-company quote history, and shows the 10 most recent quotes. Jobs can be cloned for quoting the same work to different GCs. When a cloned job is accepted, all other jobs in the same clone group are automatically marked as "closed/lost".

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript, bundled with Vite
- **Routing**: Wouter (lightweight client-side router)
- **State Management**: TanStack React Query for server state caching and mutations
- **Forms**: React Hook Form with Zod validation via `@hookform/resolvers`
- **UI Components**: shadcn/ui (new-york style) built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (earthy green/amber landscape theme)
- **Fonts**: DM Sans (body) and Outfit (display headings)
- **Path aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend
- **Framework**: Express.js running on Node with TypeScript (via tsx)
- **HTTP Server**: Node's `createServer` wrapping Express
- **API Pattern**: RESTful JSON API under `/api/` prefix
- **API Contract**: Shared route definitions in `shared/routes.ts` with Zod schemas for input validation
- **Authentication**: Replit Auth via OpenID Connect (Passport.js with OIDC strategy), session-based with `express-session`
- **Session Store**: PostgreSQL-backed via `connect-pg-simple`

### Database
- **Database**: PostgreSQL (required, accessed via `DATABASE_URL` environment variable)
- **ORM**: Drizzle ORM with `drizzle-zod` for schema-to-validation bridge
- **Schema Location**: `shared/schema.ts` (main tables) and `shared/models/auth.ts` (auth tables)
- **Migrations**: Drizzle Kit with `db:push` command for schema sync
- **Tables**:
  - `users` - Auth users (id, email, name, profile image)
  - `sessions` - Session storage for Replit Auth (mandatory, do not drop)
  - `jobs` - Job/bid records (title, client name, status, linked to user)
  - `line_items` - Cost breakdown items (description, quantity, unit cost, markup %; cascade delete with job)
  - `cost_items` - Individual cost entries per line item (category, unitCost; cascade delete with line item)
  - `bid_categories` - Category templates with default markup (auto-seeded for new users)
  - `default_sub_categories` - Sub-categories per template (label, defaultCost; cascade delete with category)
  - `expense_library` - Reusable expense library items (name, defaultCost, category group; auto-seeded for new users)

### Key Design Decisions

1. **Shared code in `/shared`**: Schema definitions, types, Zod validators, and API route contracts are shared between client and server, ensuring type safety across the stack.

2. **Calculated pricing**: Unit price and total price for line items are computed in the application layer (cost × (1 + markup/100) × quantity) rather than stored in the database, ensuring consistency.

3. **Replit Auth integration**: Authentication is handled through Replit's OIDC provider located in `server/replit_integrations/auth/`. The auth system includes user upsert on login, session management, and middleware for protected routes. Do not modify the `sessions` or `users` tables as they're required by this integration.

4. **Build process**: Custom build script (`script/build.ts`) uses Vite for client and esbuild for server, with an allowlist approach for bundling server dependencies to optimize cold start times.

### Project Structure
```
client/           → React frontend
  src/
    components/   → UI components (shadcn/ui in ui/, app components at root)
    hooks/        → Custom hooks (use-auth, use-jobs, use-toast)
    lib/          → Utilities (queryClient, auth-utils, cn helper)
    pages/        → Route pages (Dashboard, EditJob, Login, not-found)
server/           → Express backend
  replit_integrations/auth/  → Replit Auth (OIDC + Passport)
  routes.ts       → API route handlers
  storage.ts      → Database access layer (IStorage interface)
  db.ts           → Drizzle/PostgreSQL connection
shared/           → Shared types, schemas, route contracts
  schema.ts       → Drizzle table definitions + Zod schemas
  routes.ts       → API contract with paths, methods, and validators
  models/auth.ts  → Auth-related table definitions
migrations/       → Drizzle migration files
```

## External Dependencies

- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable (required)
- **Replit Auth (OIDC)**: Authentication provider at `https://replit.com/oidc`, requires `REPL_ID`, `ISSUER_URL`, and `SESSION_SECRET` environment variables
- **Google Fonts**: DM Sans and Outfit loaded via CSS import and HTML link tags
- **Unsplash**: Background image on login page loaded via external URL