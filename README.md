# BookLoop

BookLoop is a marketplace for second-hand school textbooks, connecting students who need affordable books with people who can pass theirs on.

## Stack

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS
- Supabase Auth, Postgres, Storage, Row Level Security, and Realtime
- Razorpay for INR payments, signed server-side checkout, and idempotent webhooks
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
   SUPABASE_SERVICE_ROLE_KEY=your-server-only-service-role-key
   RAZORPAY_KEY_ID=rzp_test_your-key-id
   RAZORPAY_KEY_SECRET=your-server-only-key-secret
   RAZORPAY_WEBHOOK_SECRET=your-webhook-signing-secret
   ```

   Supabase's legacy anon key is accepted as `NEXT_PUBLIC_SUPABASE_ANON_KEY` if needed. Never put a Supabase service-role key in a `NEXT_PUBLIC_` variable.

4. Apply the database migration and seed:
   - In the Supabase SQL Editor, run the migrations in order: `20261214000000_bookloop_initial_schema.sql`, `20261214010000_bookloop_checkout.sql`, `20261214020000_bookloop_admin_delivery.sql`, and `20261214030000_bookloop_realtime.sql`.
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

The admin control room is available at `/dashboard/admin`. It reviews pending listings, invites or activates delivery partners, assigns paid orders, maintains categories and commission, and records manual seller payouts. Deactivating a delivery partner is blocked while they have active tasks. Delivery partners can work assigned tasks at `/dashboard/delivery`; buyer order history and tracking are available at `/orders`.

Delivered orders can be reviewed once per book. Order status events and buyer notifications are added to Supabase Realtime by the final migration; users can follow tracking updates live and receive in-app notifications.

## Database and security

The migration creates the marketplace schema, full-text book search index, indexes for filters and dashboards, the public `book-images` Storage bucket, and RLS policies. Every user-owned table is scoped by `auth.uid()`; role grants are separate from the profile's primary role so a buyer may also sell. Payment, order, and payout writes are server-only. Delivery partners can update assigned task status through the guarded `update_delivery_status` database function.

Seeded sample listings and their sample pickup address are linked to the earliest existing seller account. If there are no seller accounts when `supabase/seed.sql` runs, the category seed still completes; create a seller account and run the seed again to create the sample listings.

## Razorpay configuration

1. Add your Razorpay test credentials to `.env.local`; use `rzp_test_...` credentials for local testing.
2. Keep `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY` server-only. Only the Razorpay key ID is returned to the browser.
3. Configure the Razorpay webhook URL as `https://YOUR_DOMAIN/api/webhooks/razorpay`, copy its signing secret to `RAZORPAY_WEBHOOK_SECRET`, and subscribe to `payment.captured` and `payment.failed`.
4. Checkout creates the order and total in Postgres from the buyer's current cart, reserves the available books, and then creates a Razorpay order on the server. The payment callback signature and raw webhook signature are verified server-side. Captured payments confirm the order and create pending seller payout records; the admin settles those records manually.
5. Delivery is currently shown as free at checkout. The checkout database function reserves each one-off book so it cannot be purchased twice. Cancelling an unpaid reservation returns eligible books to the buyer's cart.

The checkout route and the webhook require Supabase's server-only service role key to apply verified payment events. Never use that key in a `NEXT_PUBLIC_` variable or expose it to client components.

## Validation

```bash
npm run lint
npm run build
```

Configure Supabase environment variables before exercising authentication. The public home page remains available without those credentials.
