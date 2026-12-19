# EstateHub architecture

## Application shape

```text
React + Vite + Tailwind
  ├── React Router pages
  ├── Shared UI components
  ├── Services (feature-focused Supabase queries)
  └── Supabase client
       ├── Supabase Auth
       └── Supabase Postgres with Row Level Security
```

- `frontend/src/pages` contains route-level screens.
- `frontend/src/components` contains reusable navigation, listing cards, search, and section components.
- `frontend/src/components/ui` contains the shared design-system primitives. Import them from `components/ui/index.js`.
- `frontend/src/services` contains Supabase Auth and marketplace data access.
- `frontend/src/lib/supabase.js` reads Vite environment variables and provides a guarded Supabase client.
- `supabase/migrations` contains database schema, indexes, signup profile trigger, and RLS policies.

## Current setup

The existing responsive marketplace screens and routes are preserved and rebranded as EstateHub. Live listing search, property detail, listing submission, projects, enquiries, and account registration/login use Supabase. Preview cards remain available without project credentials and are not presented as live database records.

The initial migration defines profiles, properties, projects, enquiries, project enquiries, and favorites. Public read access is limited to approved properties and published projects. Signed-in users can create and manage only their own pending listings and favorites. Enquiry tables allow inserts but do not grant public reads.

## Design system

The shared palette, type families, shadows, and radii live in `frontend/tailwind.config.js`; CSS variables and focus/motion preferences live in `frontend/src/styles.css`. Use the `navy`, `gold`, `surface`, `secondary`, `charcoal`, `muted`, `line`, `success`, `warning`, and `danger` tokens for new UI. The brand colors are Deep Navy `#172B4D`, Warm Gold `#D5A64A`, Warm Off-white `#F8F7F3`, Soft Gray `#E9ECEF`, Charcoal `#263238`, and White `#FFFFFF`; avoid one-off colors.

Reusable primitives exported from `frontend/src/components/ui/index.js`:

- `Button`: intent variants, sizes, icons, loading, and link rendering.
- `Input` and `Select`: labelled form controls with hint and validation states.
- `Modal`: labelled dialog with Escape and backdrop dismissal.
- `Badge`, `Card`, and `Container`: shared content surfaces and layout.
- `Loader`, `Skeleton`, `EmptyState`, `ErrorState`, and `Pagination`: consistent async, empty, error, and result-list states.

Marketplace-specific `PropertyCard`, `SectionHeading`, `Navbar`, and `Footer` live in `frontend/src/components` and compose the shared primitives.

## Next implementation phases

1. Add Supabase Storage buckets and policies for listing photos.
2. Add account-backed favorites and profile management.
3. Add project/developer administration and listing moderation workflows.
4. Add saved searches, notifications, enquiry history, and site-visit scheduling.
5. Add location/map integrations, accessibility checks, automated tests, and deployment configuration.

## Security notes

- Use only the Supabase project URL and anon key in browser configuration.
- Keep `service_role` keys and other secrets server-side; this frontend does not need them.
- Enforce data access with the migration's RLS policies. Do not rely on UI filtering for authorization.
- Public sample content is separate from Supabase data.
