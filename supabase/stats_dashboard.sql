-- Perfume shop – Owner Dashboard: Stats cards (board step 32)
-- Run once in Supabase → SQL Editor. Safe to run again. Read-only: changes no data.
--
-- report_sales_summary(from, to) – the numbers. Not callable from the browser or the API:
--   only the database owner, i.e. n8n's Postgres connection (daily Telegram report, n8n/daily_sales_report.json).
-- admin_sales_summary(from, to) – the same numbers for the dashboard's Stats page, admins only.
-- Cancelled orders are left out of revenue and best sellers.
-- from/to are optional (null = no limit). "to" is exclusive.

create or replace function public.report_sales_summary(p_from timestamptz default null, p_to timestamptz default null)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v jsonb;
begin
  with o as (
    select * from public.orders
    where (p_from is null or created_at >= p_from)
      and (p_to   is null or created_at <  p_to)
  ),
  live as (
    select * from o where status::text <> 'cancelled'
  ),
  items as (
    select
      nullif(x.j ->> 'product_id', '')::bigint as pid,
      coalesce(nullif(x.j ->> 'quantity', ''), nullif(x.j ->> 'qty', ''), '1')::int as qty,
      coalesce(
        nullif(x.j ->> 'line_total', '')::numeric,
        coalesce(nullif(x.j ->> 'unit_price', ''), nullif(x.j ->> 'price', ''))::numeric
          * coalesce(nullif(x.j ->> 'quantity', ''), nullif(x.j ->> 'qty', ''), '1')::int
      ) as amount
    from live l
    join public.order_items oi on oi.order_id = l.id
    cross join lateral (select to_jsonb(oi) as j) x
  ),
  best as (
    select i.pid as product_id, p.name, p.brand, p.size_ml,
           sum(i.qty)::int as qty, sum(i.amount) as revenue
    from items i
    left join public.products p on p.id = i.pid
    group by i.pid, p.name, p.brand, p.size_ml
    order by sum(i.qty) desc, sum(i.amount) desc nulls last
    limit 5
  )
  select jsonb_build_object(
    'orders',        (select count(*) from live),
    'cancelled',     (select count(*) from o where status::text = 'cancelled'),
    'revenue',       (select coalesce(sum(total), 0) from live),
    'delivery_fees', (select coalesce(sum(delivery_fee), 0) from live),
    -- Sales recorded in the shop (orders.channel = 'shop', see shop_sales.sql)
    'shop_orders',   (select count(*) from live l where coalesce(to_jsonb(l) ->> 'channel', 'bot') = 'shop'),
    'shop_revenue',  (select coalesce(sum(total), 0) from live l where coalesce(to_jsonb(l) ->> 'channel', 'bot') = 'shop'),
    'avg_order',     (select coalesce(round(avg(total), 2), 0) from live),
    'items_sold',    (select coalesce(sum(qty), 0) from items),
    'by_status',     (select coalesce(jsonb_object_agg(s, n), '{}'::jsonb)
                        from (select status::text as s, count(*) as n from o group by 1) t),
    'best_sellers',  (select coalesce(jsonb_agg(to_jsonb(b) order by b.qty desc, b.revenue desc nulls last), '[]'::jsonb)
                        from best b),
    -- All-time, not limited by the period: orders still waiting to be shipped.
    'open_pending',  (select count(*) from public.orders where status::text = 'pending')
  ) into v;

  return v;
end;
$$;

revoke all on function public.report_sales_summary(timestamptz, timestamptz) from public, anon, authenticated;

create or replace function public.admin_sales_summary(p_from timestamptz default null, p_to timestamptz default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return public.report_sales_summary(p_from, p_to);
end;
$$;

revoke all on function public.admin_sales_summary(timestamptz, timestamptz) from public, anon;
grant execute on function public.admin_sales_summary(timestamptz, timestamptz) to authenticated;
