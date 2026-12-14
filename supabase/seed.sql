insert into public.categories (type, name)
select 'class'::public.category_type, 'Class ' || class_number
from generate_series(1, 12) as class_number
on conflict (type, name) do nothing;

insert into public.categories (type, name)
values
  ('board', 'CBSE'),
  ('board', 'ICSE'),
  ('board', 'State'),
  ('subject', 'Mathematics'),
  ('subject', 'Science'),
  ('subject', 'English'),
  ('subject', 'Social Science'),
  ('subject', 'Hindi'),
  ('subject', 'Physics'),
  ('subject', 'Chemistry'),
  ('subject', 'Biology')
on conflict (type, name) do nothing;

insert into public.addresses (
  user_id,
  label,
  recipient_name,
  phone,
  line1,
  area,
  city,
  state,
  postal_code
)
select
  seller.user_id,
  'Sample pickup',
  'BookLoop Sample Seller',
  '+910000000000',
  '1 Learning Lane',
  'Indiranagar',
  'Bengaluru',
  'Karnataka',
  '560001'
from (
  select user_id
  from public.user_roles
  where role = 'seller'
  order by created_at
  limit 1
) as seller
where not exists (
  select 1
  from public.addresses
  where addresses.user_id = seller.user_id
    and addresses.label = 'Sample pickup'
);

insert into public.books (
  id,
  seller_id,
  subject_category_id,
  pickup_address_id,
  title,
  author,
  subject,
  class_level,
  board,
  condition,
  mrp_paise,
  price_paise,
  description,
  city,
  area,
  status,
  is_available
)
select
  sample.id,
  seller.user_id,
  category.id,
  pickup_address.id,
  sample.title,
  sample.author,
  sample.subject_name,
  sample.class_level,
  sample.board::text,
  sample.condition::public.book_condition,
  sample.mrp_paise,
  sample.price_paise,
  sample.description,
  'Bengaluru',
  'Indiranagar',
  'approved',
  true
from (
  values
    ('10000000-0000-4000-8000-000000000001'::uuid, 'Mathematics Textbook', 'R. D. Sharma', 8, 'CBSE', 'good', 45000, 22000, 'A well-kept school edition, ready for another year of learning.', 'Mathematics'),
    ('10000000-0000-4000-8000-000000000002'::uuid, 'Science Textbook', 'NCERT', 7, 'CBSE', 'fair', 32000, 14000, 'Notes in pencil on a few pages; all lessons are intact.', 'Science'),
    ('10000000-0000-4000-8000-000000000003'::uuid, 'English Reader', 'NCERT', 6, 'CBSE', 'new_like', 24000, 15000, 'Very lightly used and in excellent condition.', 'English')
) as sample(id, title, author, class_level, board, condition, mrp_paise, price_paise, description, subject_name)
join lateral (
  select user_id
  from public.user_roles
  where role = 'seller'
  order by created_at
  limit 1
) as seller on true
join lateral (
  select id
  from public.addresses
  where user_id = seller.user_id
    and label = 'Sample pickup'
  order by created_at
  limit 1
) as pickup_address on true
join public.categories as category
  on category.type = 'subject'
  and category.name = sample.subject_name
on conflict (id) do nothing;
