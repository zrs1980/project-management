# CLAUDE.md — NetSuite Implementation Client Portal

> This file provides project context for AI coding assistants (Claude Code, Cursor, Windsurf, etc.).
> Read this before writing any code, answering any architectural question, or generating any files.

---

## Project Overview

**Name:** NetSuite Implementation Client Portal
**Type:** Multi-tenant SaaS project management platform
**Purpose:** Manage NetSuite ERP implementation engagements end-to-end. Replaces email threads, shared drives, and spreadsheets with a structured, secure, collaborative workspace for internal consultants and their customers.

**Core value proposition:**
- Internal PMs and consultants manage multiple customer engagements from a single dashboard
- Customers get a professional, branded portal to track their implementation progress
- Strict multi-tenant isolation ensures no customer can ever see another customer's data
- Frictionless onboarding: customers join via email invitation or Google OAuth — no software to install

**PRD location:** `docs/PRD.md` (or `NetSuite_Client_Portal_PRD.docx` in project root)

---

## Tech Stack

### Frontend
- **Framework:** React 18 + TypeScript (strict mode)
- **Styling:** Tailwind CSS (utility-first; no CSS modules or styled-components)
- **State management:** Zustand for global state; TanStack Query (React Query) for server state
- **Routing:** React Router v6
- **Forms:** React Hook Form + Zod for validation
- **UI Components:** shadcn/ui (built on Radix UI primitives)
- **Icons:** Lucide React
- **Build tool:** Vite

### Backend
- **Runtime:** Node.js 20 LTS
- **Framework:** NestJS with TypeScript
- **API style:** RESTful JSON API (`/api/v1/...`)
- **ORM:** Prisma (schema-first, migrations managed via `prisma migrate`)
- **Validation:** class-validator + class-transformer on DTOs
- **Auth:** Passport.js with JWT strategy + Google OAuth 2.0 strategy
- **Real-time:** Socket.io (WebSocket) for live notifications and activity feeds
- **Task queues:** BullMQ + Redis for async jobs (email sending, notifications)

### Database & Storage
- **Primary DB:** Supabase (PostgreSQL 15+ with Row-Level Security (RLS) enabled) — use Supabase client for all DB access; Prisma connects via Supabase's connection pooler (port 6543)
- **Auth helper:** Supabase Auth can be used for session management; JWT tokens issued by Supabase are validated by the NestJS Passport JWT strategy
- **Cache / Sessions:** Redis 7
- **File storage:** Supabase Storage (backed by S3); use Supabase Storage client for uploads/downloads; fall back to MinIO for local dev if needed
- **Search:** PostgreSQL full-text search via Supabase (MVP); consider Meilisearch later
- **Real-time:** Supabase Realtime can supplement or replace Socket.io for live DB change events

### Email
- **Provider:** SendGrid (or AWS SES)
- **Templates:** Handlebars templates stored in `apps/api/src/email/templates/`

### Infrastructure
- **Monorepo:** pnpm workspaces with Turborepo
- **Container:** Docker + Docker Compose for local development
- **Hosting:** AWS (ECS Fargate for API, RDS for Postgres, ElastiCache for Redis, S3 + CloudFront for frontend)
- **CI/CD:** GitHub Actions
- **Secrets:** AWS Secrets Manager (never `.env` files in production)

---

## Repository Structure

```
/
├── apps/
│   ├── web/                  # React frontend (Vite)
│   │   ├── src/
│   │   │   ├── components/   # Shared UI components
│   │   │   ├── features/     # Feature-sliced modules (auth, projects, tasks, etc.)
│   │   │   ├── hooks/        # Custom React hooks
│   │   │   ├── lib/          # API client, utils, constants
│   │   │   ├── pages/        # Route-level page components
│   │   │   ├── stores/       # Zustand stores
│   │   │   └── types/        # Shared TypeScript types
│   │   └── vite.config.ts
│   │
│   └── api/                  # NestJS backend
│       ├── src/
│       │   ├── auth/         # Auth module (JWT, Google OAuth, invitation)
│       │   ├── orgs/         # Organization management
│       │   ├── teams/        # Team/group management
│       │   ├── projects/     # Project CRUD and membership
│       │   ├── tasks/        # Tasks, sub-tasks, comments
│       │   ├── files/        # File upload/download (S3)
│       │   ├── notifications/ # In-app + email notifications
│       │   ├── audit/        # Audit log service
│       │   ├── email/        # Email service + templates
│       │   ├── realtime/     # Socket.io gateway
│       │   └── common/       # Guards, decorators, interceptors, pipes
│       ├── prisma/
│       │   ├── schema.prisma
│       │   └── migrations/
│       └── test/
│
├── packages/
│   ├── types/                # Shared TypeScript types (API contracts)
│   └── utils/                # Shared utilities (date formatting, slugify, etc.)
│
├── docs/
│   ├── PRD.md
│   ├── architecture.md
│   └── api/                  # OpenAPI specs
│
├── docker-compose.yml        # Local dev: Postgres, Redis, MinIO, MailHog
├── CLAUDE.md                 # This file
└── turbo.json
```

---

## Data Model — Key Entities

Understanding the data hierarchy is critical before writing any query or endpoint.

```
Platform
└── Organization          (one per customer company; hard tenant boundary)
    ├── OrganizationMember  (user ↔ org with org-level role)
    ├── Team               (group of users within an org OR internal team)
    │   └── TeamMember
    └── Project            (an implementation engagement)
        ├── ProjectMember   (individual user OR team assigned to project)
        ├── Phase           (Discovery, Design, Build, UAT, Go-Live, Hypercare)
        │   ├── Milestone   (date-bound deliverable, may require sign-off)
        │   └── Task        (atomic work item)
        │       ├── Comment
        │       └── Attachment
        ├── Document        (project-level file library)
        └── AuditLog        (immutable event log)
```

**Critical multi-tenancy rule:** Every database query that touches tenant data MUST include an `organization_id` filter. Never fetch tasks, projects, files, or members without scoping to the correct org. PostgreSQL RLS policies are the safety net — not the primary control.

---

## User Roles & Permissions (RBAC)

Roles are hierarchical. Always check roles in this order when writing authorization logic.

| Role | Scope | Key Permissions |
|------|-------|----------------|
| `SUPER_ADMIN` | Platform-wide | Full access to everything |
| `INTERNAL_ADMIN` | Own company | Manage all orgs, assign PMs, view all projects |
| `PROJECT_MANAGER` | Assigned projects | Create/edit projects, invite customers, manage tasks |
| `INTERNAL_CONSULTANT` | Assigned projects | Update tasks, upload files; cannot manage members |
| `CUSTOMER_ADMIN` | Own org's projects | Invite/remove own org members |
| `CUSTOMER_MEMBER` | Assigned projects | View, comment, upload; read-only on membership |
| `GUEST` | Specific items | Read-only on explicitly shared items |

**Implementation pattern:**
- Use NestJS Guards (`@UseGuards(JwtAuthGuard, RolesGuard)`)
- Role decorator: `@Roles('PROJECT_MANAGER', 'INTERNAL_ADMIN')`
- Always validate: user's org membership → project membership → required role
- Customer-side users (`CUSTOMER_ADMIN`, `CUSTOMER_MEMBER`) must NEVER access endpoints prefixed `/internal/`

---

## Authentication & Invitation Flow

### Auth Methods (both supported from day 1)
1. **Email + password** — bcrypt-hashed passwords, JWT access token (1h) + refresh token (30d, HTTP-only cookie)
2. **Google OAuth 2.0** — passport-google-oauth20; on first Google login, link to existing user by email or create new user

### Invitation Flow
1. PM sends invitation → generates `InvitationToken` (UUID, 72h expiry, stores target email + org + project + role)
2. Email sent with magic link: `https://app.example.com/accept-invite?token=<uuid>`
3. User clicks link → if new user: choose auth method → if existing user: auto-accept and redirect
4. On acceptance: create `OrganizationMember` + `ProjectMember` records, invalidate token
5. Expired or already-used tokens return a clear error with option to request a new invite

### Security rules
- Passwords: minimum 8 chars, bcrypt cost factor 12
- Failed login attempts: rate-limit after 5 failures (1 minute lockout), hard lockout after 10 (manual admin reset)
- Sessions: invalidate all tokens on password change
- JWT secret: loaded from environment only, never hardcoded

---

## API Conventions

### URL Structure
```
/api/v1/auth/...                        # Public auth endpoints
/api/v1/orgs/:orgId/...                 # Org-scoped resources
/api/v1/orgs/:orgId/projects/:projectId/...  # Project-scoped resources
/api/v1/internal/...                    # Internal-team-only endpoints
/api/v1/admin/...                       # Super admin endpoints
```

### Response Format
All responses follow this envelope:
```typescript
// Success
{ data: T, meta?: PaginationMeta }

// Error
{ error: { code: string, message: string, details?: Record<string, string[]> } }
```

### HTTP Status Codes
- `200` OK, `201` Created, `204` No Content (DELETE)
- `400` Validation error, `401` Unauthenticated, `403` Forbidden (authenticated but insufficient role)
- `404` Not found, `409` Conflict (duplicate), `422` Unprocessable, `429` Rate limited
- `500` Internal server error (never expose stack traces)

### Pagination
All list endpoints support cursor-based pagination:
```
GET /api/v1/orgs/:orgId/projects?cursor=<id>&limit=20&sort=createdAt&dir=desc
```

---

## Coding Standards & Conventions

### TypeScript
- **Strict mode on everywhere** — no `any`, no `as any`, no `@ts-ignore` without a comment explaining why
- Prefer `interface` over `type` for object shapes; use `type` for unions/intersections
- All async functions must handle errors — no unhandled promise rejections
- Use Zod schemas for all external input validation (API request bodies, env vars)

### Naming
- Files: `kebab-case.ts` (e.g., `project-member.service.ts`)
- Classes: `PascalCase`
- Functions/variables: `camelCase`
- Constants: `SCREAMING_SNAKE_CASE`
- Database columns: `snake_case` (Prisma maps these to camelCase in TypeScript)
- React components: `PascalCase`, one component per file

### NestJS Patterns
- One module per feature domain (see repo structure above)
- Services contain business logic; controllers are thin (validate input, call service, return response)
- Use DTOs for all request/response shapes — never expose Prisma models directly to the API response
- Use `@CurrentUser()` custom decorator to inject the authenticated user in controllers
- All database calls go through the service layer — controllers never call Prisma directly

### React Patterns
- Feature-sliced structure: group by feature (`/features/projects/`), not by file type
- Co-locate component, hook, and types files within the feature folder
- Custom hooks for all data fetching (`useProjects`, `useTask`, etc.) — never fetch in components directly
- Avoid prop drilling beyond 2 levels — use Zustand or React Context
- Use `React.memo` and `useMemo` only when profiling shows a real performance issue (not preemptively)

### Database
- All schema changes via Prisma migrations — never modify the database directly
- Add indexes for all foreign keys and any column used in a `WHERE` clause
- Use database transactions for any operation that writes to multiple tables
- Soft delete pattern: `deletedAt: DateTime?` — never hard-delete user-generated content
- Audit log writes must be non-blocking (fire-and-forget via BullMQ queue)

---

## Security Rules — Non-Negotiable

These are hard rules. Do not bypass them under any circumstance, including "it's just for dev."

1. **Always scope queries by `organizationId`** — every query on tenant data must include this filter
2. **Never log sensitive data** — no passwords, tokens, PII, or file contents in logs
3. **Validate all input** — treat everything from the client as untrusted; use Zod/class-validator
4. **Use parameterized queries** — Prisma handles this; never build raw SQL strings with user input
5. **Pre-signed URLs for files** — never expose S3 credentials or bucket URLs directly; generate time-limited pre-signed URLs server-side
6. **Audit everything** — any state change (create, update, delete, login, permission change) must write an audit log entry
7. **Environment variables only** — secrets (DB URL, JWT secret, API keys) must come from env; never hardcode
8. **CORS** — restrict `Access-Control-Allow-Origin` to known frontend domains; no wildcard `*` in production

---

## Key Business Rules

These are domain-specific rules that must be enforced in the service layer:

- **A project belongs to exactly one organization** and cannot be transferred
- **Customer users are scoped to their organization** — they cannot be assigned to projects outside their org
- **Tasks marked `internal: true` are never returned in API responses to customer-role users**
- **Invitation tokens are single-use** — mark as `usedAt` on acceptance, reject if already used
- **Milestones requiring sign-off cannot be auto-completed** — they require an explicit customer approval action
- **Files are never permanently deleted** — set `deletedAt`, retain in S3 for the data retention period (minimum 2 years)
- **Audit logs are immutable** — no UPDATE or DELETE on the `AuditLog` table; enforce via RLS policy
- **An org must have at least one `CUSTOMER_ADMIN`** — prevent removing the last admin

---

## Local Development

### Prerequisites
- Node.js 20+, pnpm 9+, Docker Desktop

### Setup
```bash
# 1. Clone and install
git clone <repo-url> && cd netsuite-portal
pnpm install

# 2. Start infrastructure (Postgres, Redis, MinIO, MailHog)
docker-compose up -d

# 3. Copy env and configure
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# 4. Run migrations and seed
cd apps/api
pnpm prisma migrate dev
pnpm prisma db seed

# 5. Start dev servers (runs both frontend and backend)
cd ../..
pnpm dev
```

### Local service URLs
| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| API | http://localhost:3000/api/v1 |
| MailHog (email preview) | http://localhost:8025 |
| MinIO console (S3) | http://localhost:9001 |
| Prisma Studio | `pnpm prisma studio` → http://localhost:5555 |

### Seed data (after `pnpm prisma db seed`)
| Credential | Role |
|-----------|------|
| `admin@internal.com` / `password` | `INTERNAL_ADMIN` |
| `pm@internal.com` / `password` | `PROJECT_MANAGER` |
| `customer-admin@acme.com` / `password` | `CUSTOMER_ADMIN` (Acme Corp org) |
| `member@acme.com` / `password` | `CUSTOMER_MEMBER` (Acme Corp org) |

---

## Testing

### Backend
- **Unit tests:** Jest — test services in isolation with mocked dependencies
- **Integration tests:** Jest + Supertest against a test database — test full request/response cycle
- **Coverage target:** 80% minimum on service layer
- Run: `pnpm test` (unit), `pnpm test:e2e` (integration)

### Frontend
- **Unit/component tests:** Vitest + React Testing Library
- **Focus on:** user interactions, not implementation details; test what users see and do
- Run: `pnpm test`

### Key areas that must have tests
- All auth flows (login, Google OAuth, invitation acceptance, token expiry)
- Multi-tenancy isolation (user from Org A cannot access Org B's resources)
- RBAC enforcement (customer member cannot call internal endpoints)
- Invitation token lifecycle (valid, expired, already-used)
- File upload/download authorization (pre-signed URL only for project members)

---

## Common Tasks — Quick Reference

### Add a new API endpoint
1. Create or update the DTO in `apps/api/src/<feature>/<feature>.dto.ts`
2. Add the method to `<feature>.service.ts` with business logic
3. Add the route to `<feature>.controller.ts` with guards and decorators
4. Export from `<feature>.module.ts` if needed by other modules
5. Add a corresponding type to `packages/types/src/<feature>.ts`
6. Write unit test for the service method

### Add a new database table
1. Update `apps/api/prisma/schema.prisma`
2. Run `pnpm prisma migrate dev --name <descriptive-name>` (uses `DIRECT_URL` for migrations)
3. Add RLS policy in Supabase dashboard or via SQL editor if this table stores tenant data (see `prisma/rls-policies.sql`)
4. Update seed file if needed

### Add a new frontend page
1. Create `apps/web/src/pages/<FeatureName>Page.tsx`
2. Add the route in `apps/web/src/App.tsx` with the appropriate auth guard
3. Create the feature folder `apps/web/src/features/<feature>/` with components and hooks
4. Add the API hook in `apps/web/src/features/<feature>/hooks/use<Feature>.ts`

---

## Environment Variables Reference

### API (`apps/api/.env`)
```
# Supabase
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<supabase-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-key>
# Prisma connects via Supabase connection pooler
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
REDIS_URL=redis://localhost:6379
JWT_SECRET=<min-32-char-random-string>
JWT_REFRESH_SECRET=<different-min-32-char-random-string>
GOOGLE_CLIENT_ID=<from-google-cloud-console>
GOOGLE_CLIENT_SECRET=<from-google-cloud-console>
GOOGLE_CALLBACK_URL=http://localhost:3000/api/v1/auth/google/callback
SENDGRID_API_KEY=<sendgrid-key>
EMAIL_FROM=noreply@yourcompany.com
AWS_REGION=us-east-1
AWS_S3_BUCKET=netsuite-portal-files-dev
AWS_ACCESS_KEY_ID=<for-local-or-use-IAM-role-in-prod>
AWS_SECRET_ACCESS_KEY=<for-local-only>
APP_URL=http://localhost:5173
```

### Frontend (`apps/web/.env`)
```
VITE_API_URL=http://localhost:3000/api/v1
VITE_GOOGLE_CLIENT_ID=<same-as-api>
```

---

## What This Platform Is NOT

Avoid scope creep. If asked to implement these, flag them as out-of-scope for MVP:

- ❌ Direct NetSuite API integration (Phase 3+)
- ❌ Native iOS / Android apps
- ❌ Billing, invoicing, or payment processing
- ❌ Gantt chart views (Phase 5)
- ❌ AI-powered risk flagging or insights
- ❌ Time tracking or consultant utilization reporting
- ❌ White-labeling / custom domain per customer (Phase 2+)

---

*Last updated: March 2026 — v1.0*
*Maintainer: Platform Engineering Team*
