alter table public.user_roles
  add column is_active boolean not null default true;

alter table public.deliveries
  drop constraint deliveries_order_id_type_key,
  add column source_seller_id uuid references public.profiles (id) on delete restrict,
  add column source_address_id uuid references public.addresses (id) on delete restrict;

alter table public.deliveries
  add constraint deliveries_source_matches_type check (
    (type = 'pickup' and source_seller_id is not null and source_address_id is not null)
    or (type = 'delivery' and source_seller_id is null and source_address_id is null)
  );

create unique index deliveries_pickup_seller_unique
  on public.deliveries (order_id, source_seller_id, source_address_id)
  where type = 'pickup';
create unique index deliveries_single_dropoff_unique
  on public.deliveries (order_id)
  where type = 'delivery';
create index deliveries_order_status_idx
  on public.deliveries (order_id, type, status);

grant update (is_active) on public.user_roles to authenticated;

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
      and is_active
  );
$$;

create or replace function public.assign_order_delivery(
  target_order_id uuid,
  target_delivery_partner_id uuid
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  order_record public.orders;
  partner_is_active boolean;
  seller_pickup_count integer;
  pickup_count integer;
begin
  if not public.has_role('admin') then
    raise exception 'Administrator access is required';
  end if;

  select user_roles.is_active
  into partner_is_active
  from public.user_roles
  where user_roles.user_id = target_delivery_partner_id
    and user_roles.role = 'delivery';

  if coalesce(partner_is_active, false) is not true then
    raise exception 'Choose an active delivery partner';
  end if;

  select orders.*
  into order_record
  from public.orders
  join public.payments on payments.order_id = orders.id
  where orders.id = target_order_id
    and payments.status = 'captured'
  for update of orders, payments;

  if not found or order_record.status <> 'confirmed' then
    raise exception 'Only paid, confirmed orders can be assigned';
  end if;

  if exists (select 1 from public.deliveries where order_id = target_order_id) then
    raise exception 'This order already has delivery tasks';
  end if;

  select count(distinct (order_items.seller_id, books.pickup_address_id))::integer
  into seller_pickup_count
  from public.order_items
  join public.books on books.id = order_items.book_id
  where order_items.order_id = target_order_id
    and order_items.book_id is not null;

  insert into public.deliveries (
    order_id,
    assigned_to,
    type,
    source_seller_id,
    source_address_id,
    address_snapshot,
    contact_name,
    contact_phone
  )
  select
    target_order_id,
    target_delivery_partner_id,
    'pickup',
    books.seller_id,
    addresses.id,
    jsonb_build_object(
      'line1', addresses.line1,
      'line2', addresses.line2,
      'area', addresses.area,
      'city', addresses.city,
      'state', addresses.state,
      'postal_code', addresses.postal_code
    ),
    addresses.recipient_name,
    addresses.phone
  from (
    select distinct on (order_items.seller_id, books.pickup_address_id)
      order_items.seller_id,
      order_items.book_id,
      books.pickup_address_id
    from public.order_items
    join public.books on books.id = order_items.book_id
    where order_items.order_id = target_order_id
      and order_items.book_id is not null
    order by order_items.seller_id, books.pickup_address_id, order_items.id
  ) as order_sellers
  join public.books on books.id = order_sellers.book_id
  join public.addresses on addresses.id = order_sellers.pickup_address_id;

  get diagnostics pickup_count = row_count;
  if pickup_count <> seller_pickup_count then
    raise exception 'A seller pickup address is missing for this order';
  end if;

  insert into public.deliveries (
    order_id,
    assigned_to,
    type,
    address_snapshot,
    contact_name,
    contact_phone
  )
  values (
    target_order_id,
    target_delivery_partner_id,
    'delivery',
    order_record.buyer_address_snapshot,
    order_record.buyer_address_snapshot ->> 'recipient_name',
    order_record.buyer_address_snapshot ->> 'phone'
  );

  return pickup_count + 1;
end;
$$;

revoke all on function public.assign_order_delivery(uuid, uuid) from public;
grant execute on function public.assign_order_delivery(uuid, uuid) to authenticated;

create or replace function public.get_admin_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  analytics jsonb;
begin
  if not public.has_role('admin') then
    raise exception 'Administrator access is required';
  end if;

  select jsonb_build_object(
    'revenue_paise',
    (select coalesce(sum(payments.amount_paise), 0)::bigint from public.payments where payments.status = 'captured'),
    'orders_total',
    (select count(*)::bigint from public.orders),
    'active_users',
    (select count(*)::bigint from public.profiles),
    'captured_payments',
    (select count(*)::bigint from public.payments where public.payments.status = 'captured'),
    'failed_payments',
    (select count(*)::bigint from public.payments where public.payments.status = 'failed'),
    'orders_by_status',
    coalesce((
      select jsonb_agg(jsonb_build_object('status', order_statuses.status, 'count', order_statuses.count))
      from (
        select orders.status::text as status, count(*)::integer as count
        from public.orders
        group by orders.status
      ) as order_statuses
    ), '[]'::jsonb),
    'top_subjects',
    coalesce((
      select jsonb_agg(jsonb_build_object('subject', subjects.subject, 'count', subjects.count))
      from (
        select books.subject, count(*)::integer as count
        from public.books
        where books.status = 'approved'
        group by books.subject
        order by count(*) desc, books.subject
        limit 6
      ) as subjects
    ), '[]'::jsonb)
  )
  into analytics;

  return analytics;
end;
$$;

revoke all on function public.get_admin_analytics() from public;
grant execute on function public.get_admin_analytics() to authenticated;

create or replace function public.reassign_failed_delivery(
  target_delivery_id uuid,
  target_delivery_partner_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  partner_is_active boolean;
begin
  if not public.has_role('admin') then
    raise exception 'Administrator access is required';
  end if;

  select user_roles.is_active
  into partner_is_active
  from public.user_roles
  where user_roles.user_id = target_delivery_partner_id
    and user_roles.role = 'delivery';
  if coalesce(partner_is_active, false) is not true then
    raise exception 'Choose an active delivery partner';
  end if;

  update public.deliveries
  set assigned_to = target_delivery_partner_id,
      status = 'assigned',
      completed_at = null
  where id = target_delivery_id
    and status = 'failed';

  if not found then
    raise exception 'Only failed delivery tasks can be reassigned';
  end if;
end;
$$;

revoke all on function public.reassign_failed_delivery(uuid, uuid) from public;
grant execute on function public.reassign_failed_delivery(uuid, uuid) to authenticated;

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
    raise exception 'Active delivery partner access is required';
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

  if current_delivery.type = 'delivery'
    and next_status = 'in_progress'
    and exists (
      select 1
      from public.deliveries
      where order_id = current_delivery.order_id
        and type = 'pickup'
        and status <> 'completed'
    ) then
    raise exception 'Complete all seller pickups before starting the delivery';
  end if;

  update public.deliveries
  set status = next_status,
      completed_at = case when next_status in ('completed', 'failed') then now() else null end,
      notes = coalesce(status_note, notes)
  where id = target_delivery_id
  returning * into current_delivery;

  if current_delivery.type = 'pickup'
    and next_status = 'completed'
    and not exists (
      select 1
      from public.deliveries
      where order_id = current_delivery.order_id
        and type = 'pickup'
        and status <> 'completed'
    ) then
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
