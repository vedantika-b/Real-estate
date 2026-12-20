# EstateHub

EstateHub is a responsive Indian property marketplace built with React, Vite, Tailwind CSS, React Router, Lucide React, and Supabase. Supabase Auth and Postgres provide the backend services.

## Requirements

- Node.js 20.19 or newer
- npm
- A Supabase project for live authentication and data

## Setup

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and add the project URL and anon key from **Supabase → Project Settings → API**:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

   These are browser-side public values. Never put a Supabase `service_role` key in a `VITE_` variable or commit real credentials.

3. In **Supabase → Authentication → URL Configuration**, set the local site URL to `http://localhost:5173` and add `/login` and `/reset-password` redirect URLs. Add the equivalent production origin before deployment. Enable email confirmation if verified email is required for new accounts.

   The Vercel SPA rewrite is included at both the repository root and [`frontend/vercel.json`](./frontend/vercel.json), so direct visits to app routes (including password-reset links) reach the app entry point. If Vercel uses the repository root, set its output directory to `frontend/dist`; if the project root is `frontend`, use `dist`.

4. In the Supabase SQL Editor, run these scripts in order:

   1. [`supabase/migrations/20261219000000_initial_schema.sql`](./supabase/migrations/20261219000000_initial_schema.sql)
   2. [`supabase/migrations/20261220000000_property_details.sql`](./supabase/migrations/20261220000000_property_details.sql)
   3. [`supabase/migrations/20261221000000_marketplace_schema_security.sql`](./supabase/migrations/20261221000000_marketplace_schema_security.sql)
   4. [`supabase/migrations/20261221100000_auth_dashboards_and_admin.sql`](./supabase/migrations/20261221100000_auth_dashboards_and_admin.sql)

   The later migrations extend the existing schema (they do not recreate its core tables), add developer and marketplace support tables, install the private `property-images` storage bucket, and apply listing, user-role, dashboard, and admin RLS controls. Review the migration files before running them in a project that already contains custom schema changes.

5. Start the frontend:

   ```sh
   npm run dev
   ```

   Open `http://localhost:5173`.

6. Create a production build with `npm run build`.

## Workspace structure

```text
frontend/
  src/
    components/    Shared navigation, cards, and search UI
    data/          Clearly identified preview data
    lib/           Supabase client configuration
    pages/         Route-level screens
    services/      Supabase Auth and database operations
supabase/
  migrations/      SQL schema, indexes, triggers, and RLS policies
```

Without `.env`, the homepage and sample property discovery remain available for preview. Supabase-backed actions display a configuration message instead of simulating a successful write.

## Authentication and dashboards

`/login` supports user registration as a buyer, seller, or agent, email/password sign-in, email verification, and password reset. Role-specific account pages are available at `/dashboard/buyer`, `/dashboard/seller`, and `/dashboard/agent`. `/admin/login` is a separate sign-in page with no public signup; `/admin/dashboard` requires an admin role read from `profiles`. Protected UI routes are only a navigation boundary—the Supabase RLS policies and admin RPCs enforce database permissions.

## Database roles and listing approval

New profiles receive the `buyer` role. Buyers, sellers, and agents can save unpublished drafts and submit complete listings for review. Only an administrator can approve, reject, publish, or suspend a listing; the database enforces these restrictions independently of the frontend.

To bootstrap the first administrator, first create that user's account through Supabase Auth, then copy their user UUID from **Authentication → Users**. In the Supabase SQL Editor, run the following statement with that UUID:

```sql
update public.profiles
set role = 'admin'::public.user_role
where id = 'REPLACE-WITH-AUTH-USER-UUID';
```

Run this privileged bootstrap only in the Supabase SQL Editor after all migrations have been applied. Do not expose a service-role key in the frontend or let a user choose an admin role during signup. Signup roles are limited by the database trigger to buyer, seller, or agent. Administrators can later assign the `buyer`, `seller`, `agent`, or `admin` role through the protected admin workspace.

The admin workspace includes user roles, listing review and publication, projects, developers, enquiries, listing reports, and JSON-backed website content. Property moderation and role changes use database functions that verify the caller's current profile role.

## Design system

Shared UI primitives are exported from `frontend/src/components/ui/index.js`:

```jsx
import { Button, Card, Container, Input, Select } from './components/ui/index.js';
```

Use the CSS-variable-backed Tailwind tokens (`navy`, `gold`, `surface`, `secondary`, `charcoal`, `muted`, `line`, `success`, `warning`, and `danger`) for new UI. The brand palette is Deep Navy `#172B4D`, Warm Gold `#D5A64A`, Warm Off-white `#F8F7F3`, Soft Gray `#E9ECEF`, Charcoal `#263238`, and White `#FFFFFF`. Primary buttons pair gold with navy text for accessible contrast. The UI folder also exports `Modal`, `Badge`, `Loader`, `Skeleton`, `EmptyState`, `ErrorState`, and `Pagination`. Marketplace-specific `PropertyCard`, `SectionHeading`, `Navbar`, and `Footer` remain in `frontend/src/components`.
