# BookLoop

BookLoop is a marketplace for second-hand school textbooks, connecting students who need affordable books with people who can pass theirs on.

## Stack

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS
- Supabase Auth, Postgres, Storage, Row Level Security, and Realtime
- Razorpay for INR payments (payment routes are added in the checkout phase)
- Vercel deployment target

## Local setup

1. Install Node.js 20.9 or newer and npm.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a Supabase project and copy `.env.example` to `.env.local`. Set:

   ```dotenv
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

   Supabase's legacy anon key is accepted as `NEXT_PUBLIC_SUPABASE_ANON_KEY` if needed. Never put a Supabase service-role key in a `NEXT_PUBLIC_` variable.

4. Apply the database migration and seed:
   - In the Supabase SQL Editor, run `supabase/migrations/20261214000000_bookloop_initial_schema.sql`.
   - Create a BookLoop account and choose **Sell books too**.
   - Run `supabase/seed.sql` to add class, board, and subject categories plus sample listings for the first seller account.
   - For local Supabase CLI workflows, start a local project with `npx supabase start`; after linking/initializing the project, `npx supabase db reset` applies migrations and `supabase/seed.sql`.

5. In Supabase Authentication settings:
   - Enable email/password sign-in and configure the confirmation email URL to `http://localhost:3000/auth/callback`.
   - Add `http://localhost:3000/auth/callback` to the allowed redirect URLs.
   - Enable Google OAuth and configure its provider credentials and redirect URL if Google sign-in is desired.
   - Enable the phone provider and configure an SMS provider to use phone OTP. SMS provider usage can incur charges.

6. Start the app:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Sign-in and sign-up live at `/auth/sign-in` and `/auth/sign-up`.

## Roles and administration

New users can select buyer or seller. A user can add seller access later through `user_roles`; delivery and admin access must only be granted by an administrator. To bootstrap the first admin, obtain the user's UUID from Supabase Auth and run the following in the SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = 'YOUR_AUTH_USER_UUID';

insert into public.user_roles (user_id, role)
values ('YOUR_AUTH_USER_UUID', 'admin')
on conflict (user_id, role) do nothing;
```

Replace the example UUID before running the statements. Do not expose service-role credentials to a browser.

## Database and security

The migration creates the marketplace schema, full-text book search index, indexes for filters and dashboards, the public `book-images` Storage bucket, and RLS policies. Every user-owned table is scoped by `auth.uid()`; role grants are separate from the profile's primary role so a buyer may also sell. Payment, order, and payout writes are server-only. Delivery partners can update assigned task status through the guarded `update_delivery_status` database function.

Seeded sample listings are linked to the earliest existing seller account. If there are no seller accounts when `supabase/seed.sql` runs, the category seed still completes; create a seller account and run the seed again to create the sample listings.

## Razorpay configuration

Razorpay order creation, payment verification, and the webhook are part of the checkout phase. Keep `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY` server-only. In Razorpay, configure the webhook URL as `https://YOUR_DOMAIN/api/webhooks/razorpay` and subscribe to payment capture/failure events after the endpoint is implemented.

## Validation

```bash
npm run lint
npm run build
```

Configure Supabase environment variables before exercising authentication. The public home page remains available without those credentials.
