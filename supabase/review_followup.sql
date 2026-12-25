-- Perfume shop – Review follow-up message (board step 25)
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- A few days after a bot order is delivered, the n8n workflow n8n/review_followup.json
-- asks the customer on Telegram how they like their perfume. Each order is asked once.
--
--   1. orders.review_followup_at / review_followup_status – when it was asked, and
--      'sent' or 'failed' (e.g. the customer is on WhatsApp, or blocked the bot).
--   2. review_followups_due() – customers to ask today: bot orders delivered 3 to 10 days
--      ago, not asked yet, customer has a chat_id. One row per customer (their latest
--      order). The 10-day limit stops old orders getting a message the first time this runs.
--   3. mark_review_followups(results) – records the result after sending.
-- Both functions are not callable from the browser or the API: only the database owner
-- (n8n's Postgres connection).
--
-- "Delivered at" is orders.updated_at of a delivered order: the dashboard sets it when
-- the owner marks the order Delivered, and nothing changes a delivered order after that.

-- 1. Columns -----------------------------------------------------------------
alter table public.orders add column if not exists review_followup_at timestamptz;
alter table public.orders add column if not exists review_followup_status text;

-- 2. Who to ask today --------------------------------------------------------
create or replace function public.review_followups_due(p_min_days int default 3, p_max_days int default 10)
returns table (
  order_ids     bigint[],
  customer_id   bigint,
  customer_name text,
  chat_id       text,
  perfumes      text,
  store_name    text
)
language sql
stable
set search_path = public
as $$
  with due as (
    select o.id, o.customer_id, o.updated_at
    from public.orders o
    where o.status = 'delivered'
      and coalesce(o.channel, 'bot') <> 'shop'
      and o.review_followup_at is null
      and o.updated_at <= now() - make_interval(days => p_min_days)
      and o.updated_at >  now() - make_interval(days => p_max_days)
  ),
  per_customer as (
    select d.customer_id,
           array_agg(d.id order by d.updated_at desc) as order_ids,
           (array_agg(d.id order by d.updated_at desc))[1] as latest_order
    from due d
    group by d.customer_id
  )
  select
    pc.order_ids,
    c.id,
    nullif(trim(c.name), ''),
    trim(c.chat_id),
    (select string_agg(distinct p.brand || ' ' || p.name, ', ')
       from public.order_items oi
       join public.products p on p.id = nullif(to_jsonb(oi) ->> 'product_id', '')::bigint
      where oi.order_id = pc.latest_order),
    (select nullif(trim(s.store_name), '') from public.store_settings s order by s.id limit 1)
  from per_customer pc
  join public.customers c on c.id = pc.customer_id
  where nullif(trim(c.chat_id), '') is not null;
$$;

-- 3. Record what happened ----------------------------------------------------
-- p_results: [{"order_ids": [12, 9], "ok": true}, {"order_ids": [15], "ok": false}]
create or replace function public.mark_review_followups(p_results jsonb)
returns int
language plpgsql
set search_path = public
as $$
declare
  v_count int;
begin
  update public.orders o
     set review_followup_at = now(),
         review_followup_status = case when (r.value ->> 'ok')::boolean then 'sent' else 'failed' end
  from jsonb_array_elements(coalesce(p_results, '[]'::jsonb)) r,
       jsonb_array_elements_text(r.value -> 'order_ids') oid
  where o.id = oid::bigint
    and o.review_followup_at is null;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.review_followups_due(int, int) from public, anon, authenticated;
revoke all on function public.mark_review_followups(jsonb) from public, anon, authenticated;

-- Check (changes nothing): who would be asked today
-- select * from public.review_followups_due();
