create or replace function public.create_checkout_order(target_address_id uuid)
returns table (order_id uuid, amount_paise integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  buyer_id uuid := (select auth.uid());
  cart_book_ids uuid[];
  cart_count integer;
  valid_book_count integer;
  subtotal bigint;
  commission_basis_points integer;
  address_snapshot jsonb;
  created_order_id uuid;
begin
  if buyer_id is null then
    raise exception 'Sign in before placing an order';
  end if;

  perform 1
  from public.cart_items
  where user_id = buyer_id
  order by book_id
  for update;

  select array_agg(book_id order by book_id), count(*)::integer
  into cart_book_ids, cart_count
  from public.cart_items
  where user_id = buyer_id;

  if coalesce(cart_count, 0) = 0 then
    raise exception 'Your cart is empty';
  end if;

  perform books.id
  from public.books
  where books.id = any(cart_book_ids)
  order by books.id
  for update;

  select count(*)::integer, coalesce(sum(books.price_paise::bigint), 0)
  into valid_book_count, subtotal
  from public.books
  where books.id = any(cart_book_ids)
    and books.status = 'approved'
    and books.is_available
    and books.seller_id <> buyer_id;

  if valid_book_count <> cart_count then
    raise exception 'One or more books in your cart are no longer available';
  end if;
  if subtotal > 2147483647 then
    raise exception 'Your cart total is above the supported checkout limit';
  end if;

  select jsonb_build_object(
    'recipient_name', addresses.recipient_name,
    'phone', addresses.phone,
    'line1', addresses.line1,
    'line2', addresses.line2,
    'area', addresses.area,
    'city', addresses.city,
    'state', addresses.state,
    'postal_code', addresses.postal_code
  )
  into address_snapshot
  from public.addresses
  where addresses.id = target_address_id
    and addresses.user_id = buyer_id;

  if address_snapshot is null then
    raise exception 'Choose a delivery address saved to your account';
  end if;

  select platform_settings.commission_bps
  into commission_basis_points
  from public.platform_settings
  where id = 1;

  insert into public.orders (
    buyer_id,
    status,
    buyer_address_snapshot,
    subtotal_paise,
    delivery_fee_paise,
    total_paise
  )
  values (
    buyer_id,
    'placed',
    address_snapshot,
    subtotal::integer,
    0,
    subtotal::integer
  )
  returning id into created_order_id;

  insert into public.order_items (
    order_id,
    book_id,
    seller_id,
    title_snapshot,
    author_snapshot,
    condition_snapshot,
    price_paise,
    commission_paise,
    seller_net_paise
  )
  select
    created_order_id,
    books.id,
    books.seller_id,
    books.title,
    books.author,
    books.condition,
    books.price_paise,
    (books.price_paise::bigint * commission_basis_points / 10000)::integer,
    books.price_paise
      - (books.price_paise::bigint * commission_basis_points / 10000)::integer
  from public.books
  where books.id = any(cart_book_ids);

  update public.books
  set is_available = false
  where id = any(cart_book_ids);

  delete from public.cart_items
  where user_id = buyer_id
    and book_id = any(cart_book_ids);

  insert into public.payments (order_id, amount_paise)
  values (created_order_id, subtotal);

  insert into public.order_status_events (order_id, status, note, changed_by)
  values (created_order_id, 'placed', 'Order placed; awaiting payment.', buyer_id);

  return query select created_order_id, subtotal::integer;
end;
$$;

revoke all on function public.create_checkout_order(uuid) from public;
grant execute on function public.create_checkout_order(uuid) to authenticated;

create or replace function public.attach_razorpay_order(
  target_order_id uuid,
  target_razorpay_order_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  buyer_id uuid := (select auth.uid());
begin
  if buyer_id is null or target_razorpay_order_id is null
    or length(target_razorpay_order_id) > 80 then
    raise exception 'Invalid checkout order';
  end if;

  update public.payments
  set razorpay_order_id = target_razorpay_order_id
  from public.orders
  where payments.order_id = target_order_id
    and orders.id = payments.order_id
    and orders.buyer_id = buyer_id
    and orders.status = 'placed'
    and payments.status = 'created'
    and payments.razorpay_order_id is null;

  if not found then
    raise exception 'Checkout order is no longer available';
  end if;
end;
$$;

revoke all on function public.attach_razorpay_order(uuid, text) from public;
grant execute on function public.attach_razorpay_order(uuid, text) to authenticated;

create or replace function public.cancel_checkout_order(target_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_buyer_id uuid := (select auth.uid());
  current_status public.order_status;
  current_payment_status public.payment_status;
begin
  if current_buyer_id is null then
    raise exception 'Sign in before cancelling an order';
  end if;

  select orders.status, payments.status
  into current_status, current_payment_status
  from public.orders
  join public.payments on payments.order_id = orders.id
  where orders.id = target_order_id
    and orders.buyer_id = current_buyer_id
  for update of orders, payments;

  if not found then
    raise exception 'Order not found';
  end if;

  if current_status = 'cancelled' then
    return;
  end if;
  if current_status <> 'placed' or current_payment_status = 'captured' then
    raise exception 'This order can no longer be cancelled';
  end if;

  update public.books
  set is_available = true
  where id in (
    select order_items.book_id
    from public.order_items
    where order_items.order_id = target_order_id
      and order_items.book_id is not null
  )
    and status = 'approved';

  insert into public.cart_items (user_id, book_id)
  select current_buyer_id, order_items.book_id
  from public.order_items
  join public.books on books.id = order_items.book_id
  where order_items.order_id = target_order_id
    and books.status = 'approved'
  on conflict (user_id, book_id) do nothing;

  update public.payments
  set status = 'failed'
  where order_id = target_order_id
    and status <> 'captured';

  update public.orders
  set status = 'cancelled'
  where id = target_order_id;

  insert into public.order_status_events (order_id, status, note, changed_by)
  values (target_order_id, 'cancelled', 'Checkout was cancelled; books were returned to your cart.', current_buyer_id);
end;
$$;

revoke all on function public.cancel_checkout_order(uuid) from public;
grant execute on function public.cancel_checkout_order(uuid) to authenticated;

create or replace function public.process_razorpay_webhook(
  event_id text,
  event_type text,
  payment_id text,
  razorpay_order_id text,
  amount_paise integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  payment_record public.payments;
  order_record public.orders;
begin
  if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
    raise exception 'Service role access is required';
  end if;

  if event_id is null or event_id = ''
    or event_type is null
    or event_type not in ('payment.captured', 'payment.failed')
    or payment_id is null or payment_id = ''
    or razorpay_order_id is null or razorpay_order_id = ''
    or amount_paise is null or amount_paise <= 0 then
    raise exception 'Invalid Razorpay payment event';
  end if;

  if exists (
    select 1
    from public.payments
    where razorpay_event_id = process_razorpay_webhook.event_id
  ) then
    return true;
  end if;

  select *
  into payment_record
  from public.payments
  where payments.razorpay_order_id = process_razorpay_webhook.razorpay_order_id
  for update;

  if not found then
    raise exception 'Razorpay order is not associated with a BookLoop payment';
  end if;

  if payment_record.amount_paise <> amount_paise then
    raise exception 'Razorpay payment amount does not match the BookLoop order';
  end if;

  select *
  into order_record
  from public.orders
  where orders.id = payment_record.order_id
  for update;

  if payment_record.status = 'captured' then
    if event_type = 'payment.failed' or payment_record.razorpay_payment_id = payment_id then
      return true;
    end if;
    raise exception 'A different Razorpay payment was already captured for this order';
  end if;

  if order_record.status = 'cancelled' then
    raise exception 'Payment received for a cancelled BookLoop order';
  end if;

  if event_type = 'payment.failed' then
    update public.payments
    set status = 'failed',
        razorpay_payment_id = payment_id,
        razorpay_event_id = event_id
    where id = payment_record.id;
    return true;
  end if;

  update public.payments
  set status = 'captured',
      razorpay_payment_id = payment_id,
      razorpay_event_id = event_id,
      verified_at = now()
  where id = payment_record.id;

  if order_record.status = 'placed' then
    update public.orders
    set status = 'confirmed'
    where id = order_record.id;

    insert into public.order_status_events (order_id, status, note)
    values (order_record.id, 'confirmed', 'Payment received and order confirmed.');
  end if;

  insert into public.payouts (
    order_item_id,
    seller_id,
    gross_paise,
    commission_paise,
    net_paise
  )
  select
    order_items.id,
    order_items.seller_id,
    order_items.price_paise,
    order_items.commission_paise,
    order_items.seller_net_paise
  from public.order_items
  where order_items.order_id = order_record.id
  on conflict (order_item_id) do nothing;

  insert into public.notifications (user_id, type, title, message, href)
  values (
    order_record.buyer_id,
    'order_update',
    'Your order is confirmed',
    'Payment received. We will update you as your books make their way to you.',
    '/orders/' || order_record.id::text
  );

  return true;
end;
$$;

revoke all on function public.process_razorpay_webhook(text, text, text, text, integer) from public;
grant execute on function public.process_razorpay_webhook(text, text, text, text, integer) to service_role;
