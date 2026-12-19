# Architecture

## Overview

Meal Planning App - weekly meal planner with a simple week-plan grid and past-plan archive.

**Stack:**
- Frontend: TanStack Start (React 19) + Tailwind CSS v4
- Backend: Convex (real-time document DB + serverless functions)
- Deploy: Cloudflare Workers (via Vite plugin)
- Tooling: TypeScript strict, Vite+ (lint/format), Vitest

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Browser                              │
│  ┌─────────────────────────────────────────────────────────┐ │
│  │              TanStack Start (React 19)                  │ │
│  │  ┌──────────┐  ┌──────────────────────────────────────┐ │ │
│  │  │ Week Plan│  │     Past plans                       │ │ │
│  │  │  (home)  │  │     /plans/archive                   │ │ │
│  │  └────┬─────┘  └──────────────────┬───────────────────┘ │ │
│  │       │                           │                     │ │
│  │       └─────────────┬─────────────┘                     │ │
│  │                     │                                   │ │
│  │        ┌────────────▼─────────────────┐                │ │
│  │        │   TanStack Query + Convex     │                │ │
│  │        │   (real-time subscriptions)   │                │ │
│  │        └────────────┬─────────────────┘                │ │
│  └─────────────────────│──────────────────────────────────┘ │
└────────────────────────│────────────────────────────────────┘
                         │ WebSocket
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                    Convex Backend                            │
│                    ┌───────────────┐                         │
│                    │ planSections  │                         │
│                    │ shoppingList  │                         │
│                    │ (queries/     │                         │
│                    │  mutations)   │                         │
│                    └───────┬───────┘                         │
│                            │                                 │
│                    ┌───────▼───────┐                         │
│                    │   Document DB │                         │
│                    │ planSections  │                         │
│                    │ shoppingLists │                         │
│                    └───────────────┘                         │
└─────────────────────────────────────────────────────────────┘
```

## Directory Structure

```
.
├── convex/               # Backend (Convex functions + schema)
│   ├── schema.ts         # Database schema definitions
│   ├── planSections.ts   # Week-plan grid: this week, previous week, custom plans, past plans
│   ├── seed.ts           # Wipe plan sections and restore the empty home plan (e2e)
│   └── _generated/       # Auto-generated types
├── lib/                  # Shared code
│   ├── components/       # shadcn/ui primitives
│   ├── constants.ts      # App constants
│   ├── utils.ts          # Tailwind merge helper
│   ├── fp.ts             # Functional programming helpers
│   └── errors.ts         # Error utilities
├── src/
│   ├── routes/           # TanStack file-based routes (see Routing below)
│   │   ├── __root.tsx    # Root layout + shell
│   │   ├── index.tsx     # / → week plan on desktop, shopping list on a phone
│   │   ├── plan.tsx      # /plan → WeekPlanView
│   │   ├── shopping.tsx  # /shopping → ShoppingListView
│   │   ├── plans.archive.tsx       # /plans/archive → past plans list
│   │   └── plans.archive_.$id.tsx  # /plans/archive/$id → one past plan
│   ├── components/       # Feature components
│   │   ├── week-plan/    # Week plan grid and toolbar
│   │   ├── shopping-list/ # Household buy checklist
│   │   └── ArchivedPlansView.tsx  # Past plans list and detail live beside these folders
│   ├── router.tsx        # TanStack router setup + Convex provider
│   └── styles.css        # Tailwind CSS entry
└── .docs/                # Project documentation
```

## Data Model

The week-plan grid (this week, previous week, custom plans, past plans) is stored in `planSections` and served by `convex/planSections.ts`. The household shopping list is stored in `shoppingLists` and served by `convex/shoppingList.ts`.

### Schema (convex/schema.ts)

**planSections** - Household plan sections (main grid + custom plans)
| Field       | Type                                            | Description                              |
| ----------- | ----------------------------------------------- | ---------------------------------------- |
| householdId | string                                          | Multi-tenant identifier                  |
| section     | "main" \| "custom-plans"                        | Section discriminator                   |
| content     | MainGridContent \| CustomPlansContent            | Section content (weekdays/backlog or custom rows) |
| status      | "active" \| "archived"                          | Lifecycle state                          |
| stackRank   | 0 \| 1?                                         | Main-grid stack position (active only)   |
| createdAt   | number                                          | Creation timestamp (ms)                  |
| updatedAt   | number                                          | Last save timestamp (ms)                 |

**Indexes:**
- `planSections.by_household_section_status` - archive list queries
- `planSections.by_household_section_stackRank` - home main-grid queries

**shoppingLists** - One ordered buy checklist per household
| Field       | Type     | Description |
| ----------- | -------- | ----------- |
| householdId | string   | Multi-tenant identifier |
| items       | array    | Ordered items with id, name, count, checked, optional displayText |
| updatedAt   | number   | Last save timestamp (ms) |

**Indexes:**
- `shoppingLists.by_household` - household list lookup

## Core Features

### 1. Week Plan Grid
- Home route shows a simple free-text planner (Sat-Friday rows, backlog, weekly breakfast/lunch)
- Convex `planSections` persistence with debounced auto-save and lifecycle actions (new/clear weekly plan, new/clear custom plan)

### 2. Past plans
- Archived weekly and custom plans remain readable at `/plans/archive` and `/plans/archive/$id`
- Archive moves a section out of the active home stack without deleting its content

## Frontend Architecture

### Routing (TanStack Start)
File-based routing in `src/routes/`:
```
/                      → WeekPlanView on a wide screen; shopping list on a narrow screen
/plan                  → WeekPlanView
/shopping              → ShoppingListView
/plans/archive         → ArchivedPlansView (past plans list)
/plans/archive/$id     → ArchivedPlanDetailView (one past plan)
```

`plans.archive_.$id.tsx` uses a trailing `_` on the `archive_` segment. TanStack treats that as a pathless layout escape: the detail route is a sibling of `/plans/archive` in the route tree, and the `_` is stripped from the URL. The list route renders the tabbed view with no `<Outlet/>`, so a nested child would match navigation and never mount. The public path stays `/plans/archive/$id`.

### State Management
- **Server state**: Convex subscriptions via `@convex-dev/react-query`
- **Queries**: `useSuspenseQuery(convexQuery(...))` for real-time data
- **Mutations**: `useMutation(useConvexMutation(...))` for writes
- **Local UI state**: React useState (plan editing, dialogs)
- **Persistence**: Convex for week plan

### Component Patterns
- Feature components in `src/components/<feature>/`
- Shared primitives in `lib/components/` (shadcn/ui based)
- Skeleton components for Suspense fallbacks
- Modals via Radix Dialog primitives

### Data Flow
```
User Action → useMutation → Convex Mutation → DB Write
                                    ↓
                            Subscription Update
                                    ↓
                            useSuspenseQuery → UI Re-render
```

## Backend Architecture (Convex)

### Query Functions
- `planSections.getHome` - active main grids and custom plans for the household
- `shoppingList.get` - household shopping list items
- `planSections.listArchived` - archived plan sections
- `planSections.getArchived` - one archived plan section

### Mutation Functions
- `planSections.saveMain` / `saveCustomPlans` - persist grid edits
- `planSections.clearMainTop` / `clearCustomPlans` - reset active content
- `planSections.archiveAndCreateNewMain` / `archiveAndCreateNewCustomPlans` - archive and start fresh
- `planSections.archivePreviousWeekMain` - move Previous week into Past plans
- `shoppingList.addTexts` / `setChecked` / `editItem` / `deleteItem` / `bumpCount` / `reorder` - shopping list writes

## Key Design Decisions

### 1. Hardcoded Household ID
MVP uses `HOUSEHOLD_ID = "household-1"` constant. Schema supports multi-tenancy but auth not implemented.

### 2. Real-time Subscriptions
All data fetched via Convex subscriptions → automatic UI updates when data changes (e.g., another tab edits the plan).

## Development Commands

```bash
pnpm dev           # Start Vite + Convex dev servers
pnpm build         # Production build
pnpm deploy        # Deploy to Cloudflare Workers
pnpm lint          # Lint check
pnpm types:check   # TypeScript check
pnpm test          # Run Vitest tests
```

## Future Considerations

See `.docs/FUTURE_PLANS.md` for planned features including:
- Authentication (Clerk/Auth.js)
- Nutritional tracking
- Pantry inventory
- Recipe import
