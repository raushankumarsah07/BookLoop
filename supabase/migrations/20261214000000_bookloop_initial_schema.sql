create extension if not exists pgcrypto;

create type public.app_role as enum ('buyer', 'seller', 'delivery', 'admin');
create type public.category_type as enum ('class', 'board', 'subject');
create type public.book_condition as enum ('new_like', 'good', 'fair');
create type public.listing_status as enum ('pending', 'approved', 'rejected');
create type public.order_status as enum (
  'placed',
  'confirmed',
  'picked_up',
  'out_for_delivery',
  'delivered',
  'cancelled'
);
create type public.payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded');
create type public.delivery_type as enum ('pickup', 'delivery');
create type public.delivery_status as enum ('assigned', 'in_progress', 'completed', 'failed');
create type public.payout_status as enum ('pending', 'paid', 'on_hold');
create type public.notification_type as enum (
  'order_update',
  'listing_update',
  'payout_update',
  'system'
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text not null default '',
  phone text,
  avatar_url text,
  role public.app_role not null default 'buyer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  type public.category_type not null,
  name text not null,
  parent_id uuid references public.categories (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (type, name)
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  area text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles (id) on delete restrict,
  subject_category_id uuid not null references public.categories (id) on delete restrict,
  title text not null,
  author text not null,
  subject text not null,
  class_level smallint not null check (class_level between 1 and 12),
  board text not null check (board in ('CBSE', 'ICSE', 'STATE')),
  state_board_name text,
  edition text,
  condition public.book_condition not null,
  mrp_paise integer not null check (mrp_paise > 0),
  price_paise integer not null check (price_paise > 0 and price_paise <= mrp_paise),
  description text not null default '',
  pickup_address_id uuid references public.addresses (id) on delete set null,
  city text not null,
  area text not null,
  status public.listing_status not null default 'pending',
  rejection_reason text,
  is_available boolean not null default true,
  search_vector tsvector generated always as (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' || coalesce(author, '') || ' ' || coalesce(subject, '') || ' ' || coalesce(description, '')
    )
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint state_board_name_required
    check (board <> 'STATE' or nullif(btrim(state_board_name), '') is not null)
);

create table public.book_images (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books (id) on delete cascade,
  storage_path text not null unique,
  sort_order smallint not null default 0 check (sort_order between 0 and 4),
  created_at timestamptz not null default now(),
  unique (book_id, sort_order)
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, book_id)
);

create table public.wishlist (
  user_id uuid not null references public.profiles (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  status public.order_status not null default 'placed',
  buyer_address_snapshot jsonb not null,
  subtotal_paise integer not null check (subtotal_paise >= 0),
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  total_paise integer not null check (total_paise > 0),
  placed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint order_total_matches_subtotal check (total_paise = subtotal_paise + delivery_fee_paise)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  book_id uuid unique references public.books (id) on delete set null,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  title_snapshot text not null,
  author_snapshot text not null,
  condition_snapshot public.book_condition not null,
  price_paise integer not null check (price_paise > 0),
  commission_paise integer not null default 0 check (commission_paise >= 0),
  seller_net_paise integer not null check (seller_net_paise >= 0),
  created_at timestamptz not null default now(),
  constraint seller_amounts_match check (seller_net_paise + commission_paise = price_paise)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete restrict,
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_event_id text unique,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status public.payment_status not null default 'created',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  assigned_to uuid references public.profiles (id) on delete set null,
  type public.delivery_type not null,
  status public.delivery_status not null default 'assigned',
  address_snapshot jsonb not null,
  contact_name text not null,
  contact_phone text not null,
  notes text,
  assigned_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (order_id, type)
);

create table public.order_status_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  note text,
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.order_items (id) on delete restrict,
  buyer_id uuid not null references public.profiles (id) on delete restrict,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);

create table public.payouts (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null unique references public.order_items (id) on delete restrict,
  seller_id uuid not null references public.profiles (id) on delete restrict,
  gross_paise integer not null check (gross_paise > 0),
  commission_paise integer not null check (commission_paise >= 0),
  net_paise integer not null check (net_paise >= 0),
  status public.payout_status not null default 'pending',
  paid_at timestamptz,
  payout_reference text,
  created_at timestamptz not null default now(),
  constraint payout_amounts_match check (gross_paise = commission_paise + net_paise)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  message text not null,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.platform_settings (
  id smallint primary key default 1 check (id = 1),
  commission_bps integer not null default 1000 check (commission_bps between 0 and 10000),
  updated_at timestamptz not null default now()
);

create view public.seller_public_profiles
with (security_invoker = false)
as
select
  profiles.id,
  profiles.display_name,
  profiles.avatar_url,
  count(reviews.id)::integer as review_count,
  round(avg(reviews.rating), 1) as average_rating
from public.profiles
join public.user_roles on user_roles.user_id = profiles.id and user_roles.role = 'seller'
left join public.reviews on reviews.seller_id = profiles.id
group by profiles.id, profiles.display_name, profiles.avatar_url;

insert into public.platform_settings (id, commission_bps)
values (1, 1000)
on conflict (id) do nothing;

create index books_search_vector_idx on public.books using gin (search_vector);
create index books_class_board_idx on public.books (class_level, board);
create index books_subject_category_idx on public.books (subject_category_id);
create index books_price_idx on public.books (price_paise);
create index books_city_area_idx on public.books (city, area);
create index books_seller_status_idx on public.books (seller_id, status);
create index books_public_listing_idx on public.books (created_at desc) where status = 'approved' and is_available;
create index book_images_book_order_idx on public.book_images (book_id, sort_order);
create index cart_items_user_idx on public.cart_items (user_id, created_at desc);
create index wishlist_user_idx on public.wishlist (user_id, created_at desc);
create index orders_buyer_status_idx on public.orders (buyer_id, status, placed_at desc);
create index order_items_seller_idx on public.order_items (seller_id, created_at desc);
create index deliveries_assignee_status_idx on public.deliveries (assigned_to, status, assigned_at desc);
create index order_status_events_order_idx on public.order_status_events (order_id, created_at);
create index reviews_seller_idx on public.reviews (seller_id, created_at desc);
create index payouts_seller_status_idx on public.payouts (seller_id, status, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;

create or replace function public.has_role(required_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = required_role
  );
$$;

revoke all on function public.has_role(public.app_role) from public;
grant execute on function public.has_role(public.app_role) to authenticated;
grant execute on function public.has_role(public.app_role) to anon;

create or replace function public.submit_book_listing(listing jsonb, image_paths text[])
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  subject_id uuid;
  pickup_address_id uuid;
  new_book_id uuid;
  image_path text;
begin
  if (select auth.uid()) is null or not public.has_role('seller') then
    raise exception 'An authenticated seller account is required';
  end if;

  if coalesce(cardinality(image_paths), 0) not between 1 and 5 then
    raise exception 'A listing must include between one and five book photos';
  end if;

  foreach image_path in array image_paths loop
    if left(image_path, length((select auth.uid())::text) + 1)
      <> (select auth.uid())::text || '/' then
      raise exception 'Book photos must be stored in the signed-in seller folder';
    end if;
  end loop;

  select id
  into subject_id
  from public.categories
  where type = 'subject'
    and lower(name) = lower(listing ->> 'subject');

  if subject_id is null then
    raise exception 'Choose a subject from the available categories';
  end if;

  insert into public.addresses (
    user_id,
    label,
    recipient_name,
    phone,
    line1,
    line2,
    area,
    city,
    state,
    postal_code,
    is_default
  )
  values (
    (select auth.uid()),
    'Book pickup',
    listing -> 'pickup_address' ->> 'recipient_name',
    listing -> 'pickup_address' ->> 'phone',
    listing -> 'pickup_address' ->> 'line1',
    nullif(listing -> 'pickup_address' ->> 'line2', ''),
    listing -> 'pickup_address' ->> 'area',
    listing -> 'pickup_address' ->> 'city',
    listing -> 'pickup_address' ->> 'state',
    listing -> 'pickup_address' ->> 'postal_code',
    false
  )
  returning id into pickup_address_id;

  insert into public.books (
    seller_id,
    subject_category_id,
    title,
    author,
    subject,
    class_level,
    board,
    state_board_name,
    edition,
    condition,
    mrp_paise,
    price_paise,
    description,
    pickup_address_id,
    city,
    area,
    status
  )
  values (
    (select auth.uid()),
    subject_id,
    listing ->> 'title',
    listing ->> 'author',
    listing ->> 'subject',
    (listing ->> 'class_level')::smallint,
    listing ->> 'board',
    nullif(listing ->> 'state_board_name', ''),
    nullif(listing ->> 'edition', ''),
    (listing ->> 'condition')::public.book_condition,
    (listing ->> 'mrp_paise')::integer,
    (listing ->> 'price_paise')::integer,
    coalesce(listing ->> 'description', ''),
    pickup_address_id,
    listing -> 'pickup_address' ->> 'city',
    listing -> 'pickup_address' ->> 'area',
    'pending'
  )
  returning id into new_book_id;

  foreach image_path in array image_paths loop
    insert into public.book_images (book_id, storage_path, sort_order)
    values (new_book_id, image_path, array_position(image_paths, image_path) - 1);
  end loop;

  return new_book_id;
end;
$$;

revoke all on function public.submit_book_listing(jsonb, text[]) from public;
grant execute on function public.submit_book_listing(jsonb, text[]) to authenticated;

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_role public.app_role;
begin
  selected_role := case
    when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'::public.app_role
    else 'buyer'::public.app_role
  end;

  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    selected_role
  );

  insert into public.user_roles (user_id, role)
  values (new.id, selected_role);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

create or replace function public.update_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.update_updated_at();
create trigger addresses_updated_at before update on public.addresses
  for each row execute function public.update_updated_at();
create trigger books_updated_at before update on public.books
  for each row execute function public.update_updated_at();
create trigger orders_updated_at before update on public.orders
  for each row execute function public.update_updated_at();
create trigger payments_updated_at before update on public.payments
  for each row execute function public.update_updated_at();
create trigger deliveries_updated_at before update on public.deliveries
  for each row execute function public.update_updated_at();
create trigger settings_updated_at before update on public.platform_settings
  for each row execute function public.update_updated_at();

create or replace function public.update_delivery_status(
  target_delivery_id uuid,
  next_status public.delivery_status,
  status_note text default null
)
returns public.deliveries
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_delivery public.deliveries;
  next_order_status public.order_status;
begin
  if not public.has_role('delivery') then
    raise exception 'Delivery partner access is required';
  end if;

  select *
  into current_delivery
  from public.deliveries
  where id = target_delivery_id
    and assigned_to = (select auth.uid())
  for update;

  if not found then
    raise exception 'Delivery task not found or not assigned to this user';
  end if;

  if not (
    (current_delivery.status = 'assigned' and next_status in ('in_progress', 'failed'))
    or (current_delivery.status = 'in_progress' and next_status in ('completed', 'failed'))
  ) then
    raise exception 'Invalid delivery status transition';
  end if;

  update public.deliveries
  set status = next_status,
      completed_at = case when next_status in ('completed', 'failed') then now() else null end,
      notes = coalesce(status_note, notes)
  where id = target_delivery_id
  returning * into current_delivery;

  if current_delivery.type = 'pickup' and next_status = 'completed' then
    next_order_status := 'picked_up';
  elsif current_delivery.type = 'delivery' and next_status = 'in_progress' then
    next_order_status := 'out_for_delivery';
  elsif current_delivery.type = 'delivery' and next_status = 'completed' then
    next_order_status := 'delivered';
  else
    next_order_status := null;
  end if;

  if next_order_status is not null then
    update public.orders
    set status = next_order_status
    where id = current_delivery.order_id;

    insert into public.order_status_events (order_id, status, note, changed_by)
    values (current_delivery.order_id, next_order_status, status_note, (select auth.uid()));

    insert into public.notifications (user_id, type, title, message, href)
    select
      buyer_id,
      'order_update',
      'Your order has a new update',
      'Your order status is now ' || replace(next_order_status::text, '_', ' ') || '.',
      '/orders/' || current_delivery.order_id::text
    from public.orders
    where id = current_delivery.order_id;
  end if;

  return current_delivery;
end;
$$;

revoke all on function public.update_delivery_status(uuid, public.delivery_status, text) from public;
grant execute on function public.update_delivery_status(uuid, public.delivery_status, text) to authenticated;

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.categories enable row level security;
alter table public.addresses enable row level security;
alter table public.books enable row level security;
alter table public.book_images enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.deliveries enable row level security;
alter table public.order_status_events enable row level security;
alter table public.reviews enable row level security;
alter table public.payouts enable row level security;
alter table public.notifications enable row level security;
alter table public.platform_settings enable row level security;

create policy "Profiles are visible to their owner and admins"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.has_role('admin'));
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.has_role('admin'))
  with check (id = (select auth.uid()) or public.has_role('admin'));

create policy "Users can read their own role grants"
  on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('admin'));
create policy "Users can grant themselves seller access"
  on public.user_roles for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and role = 'seller'
    and not public.has_role('seller')
  );
create policy "Admins can manage role grants"
  on public.user_roles for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Categories are public"
  on public.categories for select to anon, authenticated
  using (true);
create policy "Admins can manage categories"
  on public.categories for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Users manage their own addresses"
  on public.addresses for all to authenticated
  using (user_id = (select auth.uid()) or public.has_role('admin'))
  with check (user_id = (select auth.uid()) or public.has_role('admin'));

create policy "Approved available books are public"
  on public.books for select to anon, authenticated
  using (
    (status = 'approved' and is_available)
    or seller_id = (select auth.uid())
    or public.has_role('admin')
  );
create policy "Sellers can submit listings"
  on public.books for insert to authenticated
  with check (
    seller_id = (select auth.uid())
    and status = 'pending'
    and public.has_role('seller')
  );
create policy "Sellers can edit unapproved listings"
  on public.books for update to authenticated
  using (
    seller_id = (select auth.uid())
    and status in ('pending', 'rejected')
    and public.has_role('seller')
  )
  with check (
    seller_id = (select auth.uid())
    and status in ('pending', 'rejected')
    and public.has_role('seller')
  );
create policy "Sellers can delete unapproved listings"
  on public.books for delete to authenticated
  using (
    seller_id = (select auth.uid())
    and status in ('pending', 'rejected')
    and public.has_role('seller')
  );
create policy "Admins can manage all books"
  on public.books for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Book images are public for approved books"
  on public.book_images for select to anon, authenticated
  using (
    exists (
      select 1 from public.books
      where books.id = book_images.book_id
        and books.status = 'approved'
        and books.is_available
    )
    or exists (
      select 1 from public.books
      where books.id = book_images.book_id
        and books.seller_id = (select auth.uid())
    )
    or public.has_role('admin')
  );
create policy "Sellers manage images for their unapproved books"
  on public.book_images for all to authenticated
  using (
    exists (
      select 1 from public.books
      where books.id = book_images.book_id
        and books.seller_id = (select auth.uid())
        and books.status in ('pending', 'rejected')
    )
    and public.has_role('seller')
  )
  with check (
    exists (
      select 1 from public.books
      where books.id = book_images.book_id
        and books.seller_id = (select auth.uid())
        and books.status in ('pending', 'rejected')
    )
    and public.has_role('seller')
  );
create policy "Admins can manage book images"
  on public.book_images for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Users manage their own cart"
  on public.cart_items for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.books
      where books.id = cart_items.book_id
        and books.status = 'approved'
        and books.is_available
        and books.seller_id <> (select auth.uid())
    )
  );

create policy "Users manage their own wishlist"
  on public.wishlist for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.books
      where books.id = wishlist.book_id
        and books.status = 'approved'
        and books.is_available
    )
  );

create policy "Buyers and admins can read orders"
  on public.orders for select to authenticated
  using (buyer_id = (select auth.uid()) or public.has_role('admin'));

create policy "Order participants can read order items"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and orders.buyer_id = (select auth.uid())
    )
    or seller_id = (select auth.uid())
    or public.has_role('admin')
  );

create policy "Buyers and admins can read payments"
  on public.payments for select to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = payments.order_id
        and orders.buyer_id = (select auth.uid())
    )
    or public.has_role('admin')
  );

create policy "Partners can see assigned deliveries"
  on public.deliveries for select to authenticated
  using (assigned_to = (select auth.uid()) or public.has_role('admin'));
create policy "Admins can manage deliveries"
  on public.deliveries for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Buyers can read their order timeline"
  on public.order_status_events for select to authenticated
  using (
    exists (
      select 1 from public.orders
      where orders.id = order_status_events.order_id
        and orders.buyer_id = (select auth.uid())
    )
    or public.has_role('admin')
  );

create policy "Reviews are public"
  on public.reviews for select to anon, authenticated
  using (true);
create policy "Buyers can review delivered purchases"
  on public.reviews for insert to authenticated
  with check (
    buyer_id = (select auth.uid())
    and exists (
      select 1
      from public.order_items
      join public.orders on orders.id = order_items.order_id
      where order_items.id = reviews.order_item_id
        and order_items.seller_id = reviews.seller_id
        and orders.buyer_id = (select auth.uid())
        and orders.status = 'delivered'
    )
  );

create policy "Sellers can read their payouts"
  on public.payouts for select to authenticated
  using (seller_id = (select auth.uid()) or public.has_role('admin'));
create policy "Admins can manage payouts"
  on public.payouts for all to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

create policy "Users can read their notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role('admin'));
create policy "Users can mark their notifications read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Admins can read platform settings"
  on public.platform_settings for select to authenticated
  using (public.has_role('admin'));
create policy "Admins can update platform settings"
  on public.platform_settings for update to authenticated
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

grant usage on schema public to anon, authenticated;
grant select on public.categories, public.books, public.book_images, public.reviews to anon, authenticated;
grant select on public.seller_public_profiles to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
revoke update on public.profiles from authenticated;
grant update (display_name, phone, avatar_url) on public.profiles to authenticated;
grant select, insert, delete on public.user_roles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant insert, update, delete on public.books to authenticated;
grant insert, update, delete on public.book_images to authenticated;
grant select, insert, update, delete on public.cart_items, public.wishlist to authenticated;
grant select on public.orders, public.order_items, public.payments to authenticated;
grant select, insert, update, delete on public.deliveries to authenticated;
grant select on public.order_status_events to authenticated;
grant insert on public.reviews to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.payouts to authenticated;
grant select, update on public.notifications to authenticated;
grant select, update on public.platform_settings to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'book-images',
  'book-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Book images can be viewed publicly"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'book-images');
create policy "Sellers can upload into their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'book-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.has_role('seller')
  );
create policy "Sellers can update their own uploaded images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'book-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.has_role('seller')
  )
  with check (
    bucket_id = 'book-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.has_role('seller')
  );
create policy "Sellers can delete their own uploaded images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'book-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.has_role('seller')
  );
