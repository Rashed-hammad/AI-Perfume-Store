-- Perfume shop – Low-stock alert (board step 34)
-- Run once in Supabase → SQL Editor. Safe to run again. Read-only: changes no data.
--
-- low_stock_report() lists active perfumes whose stock is at or below their
-- low_stock_threshold, out-of-stock first. The daily n8n workflow
-- (n8n/low_stock_alert.json) calls it over its Postgres credential and sends the
-- result to the owner on Telegram. It is not callable from the browser or the API.

create or replace function public.low_stock_report()
returns table (
  product_id bigint,
  name       text,
  brand      text,
  size_ml    int,
  stock      int,
  threshold  int
)
language sql
stable
set search_path = public
as $$
  select p.id, p.name, p.brand, p.size_ml, p.stock, p.low_stock_threshold
  from public.products p
  where p.active
    and p.stock <= coalesce(p.low_stock_threshold, 0)
  order by p.stock asc, p.brand, p.name;
$$;

-- Only the database owner (n8n's Postgres connection) may run it.
revoke all on function public.low_stock_report() from public, anon, authenticated;

-- Check: select * from public.low_stock_report();
