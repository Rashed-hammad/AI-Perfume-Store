-- Korkmaz Perfume – Owner Dashboard: record sales made in the shop
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- 1. orders.channel = 'bot' (default, every existing order) or 'shop'.
--    orders.customer_id may be empty (walk-in customers have no phone on file).
-- 2. admin_record_shop_sale(items, notes) – admins only. In one transaction:
--      checks stock for every perfume, saves a completed ('delivered') order with
--      channel 'shop', no delivery fee, saves its items and lowers stock.
--    items = [{"product_id": 25, "qty": 1, "unit_price": 45}, ...]
-- Shop sales show in Orders and Stats. The bot is not involved.
--
-- NOTE: if your n8n "new order" alert is a Supabase webhook on orders INSERT, it will also
-- fire for shop sales. Add an IF node right after the webhook: body.record.channel != 'shop'.

-- 1. Columns -------------------------------------------------------------------
alter table public.orders add column if not exists channel text not null default 'bot';

do $$
begin
  if not exists (select 1 from pg_constraint
                 where conrelid = 'public.orders'::regclass and conname = 'orders_channel_check') then
    alter table public.orders add constraint orders_channel_check check (channel in ('bot', 'shop'));
  end if;
end $$;

alter table public.orders alter column customer_id drop not null;

-- 2. Record a shop sale ------------------------------------------------------------
create or replace function public.admin_record_shop_sale(p_items jsonb, p_notes text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_it        record;
  v_cols      text[];
  v_qty_col   text;
  v_price_col text;
  v_line_col  text;
  v_name_col  boolean;
  v_subtotal  numeric := 0;
  v_order_id  bigint;
  v_before    int;
  v_after     int;
  v_stocks    jsonb := '[]'::jsonb;
  v_ins_cols  text;
  v_ins_vals  text;
begin
  if not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    return jsonb_build_object('success', false, 'error', 'no_items');
  end if;
  if jsonb_array_length(p_items) > 50 then
    return jsonb_build_object('success', false, 'error', 'too_many_items');
  end if;
  if (select count(distinct e ->> 'product_id') from jsonb_array_elements(p_items) e) <> jsonb_array_length(p_items) then
    return jsonb_build_object('success', false, 'error', 'duplicate_product');
  end if;

  -- Check every line and lock the perfumes (in id order, so it can't deadlock with the bot).
  for v_it in
    select nullif(e ->> 'product_id', '')::bigint as pid,
           nullif(e ->> 'qty', '')::int           as qty,
           nullif(e ->> 'unit_price', '')::numeric as price
    from jsonb_array_elements(p_items) e
    order by 1
  loop
    if v_it.pid is null or v_it.qty is null or v_it.qty <= 0 or v_it.qty > 1000 then
      return jsonb_build_object('success', false, 'error', 'invalid_qty', 'product_id', v_it.pid);
    end if;
    if v_it.price is null or v_it.price < 0 or v_it.price > 100000 then
      return jsonb_build_object('success', false, 'error', 'invalid_price', 'product_id', v_it.pid);
    end if;
    select stock into v_before from public.products where id = v_it.pid for update;
    if not found then
      return jsonb_build_object('success', false, 'error', 'product_not_found', 'product_id', v_it.pid);
    end if;
    if v_before < v_it.qty then
      return jsonb_build_object('success', false, 'error', 'not_enough_stock',
                                'product_id', v_it.pid, 'stock', v_before);
    end if;
    v_subtotal := v_subtotal + round(v_it.qty * v_it.price, 2);
  end loop;

  -- order_items column names differ between setups: find them.
  select array_agg(column_name::text) into v_cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'order_items' and is_generated = 'NEVER';

  v_qty_col   := case when 'quantity'   = any(v_cols) then 'quantity'
                      when 'qty'        = any(v_cols) then 'qty' end;
  v_price_col := case when 'unit_price' = any(v_cols) then 'unit_price'
                      when 'price'      = any(v_cols) then 'price' end;
  v_line_col  := case when 'line_total' = any(v_cols) then 'line_total'
                      when 'total'      = any(v_cols) then 'total'
                      when 'subtotal'   = any(v_cols) then 'subtotal' end;
  v_name_col  := 'product_name' = any(v_cols);
  if v_qty_col is null then
    raise exception 'order_items needs a quantity (or qty) column';
  end if;

  v_ins_cols := 'order_id, product_id, ' || quote_ident(v_qty_col)
             || coalesce(', ' || quote_ident(v_price_col), '')
             || coalesce(', ' || quote_ident(v_line_col), '')
             || case when v_name_col then ', product_name' else '' end;
  v_ins_vals := '$1, $2, $3'
             || case when v_price_col is not null then ', $4' else '' end
             || case when v_line_col  is not null then ', $5' else '' end
             || case when v_name_col then ', $6' else '' end;

  -- The order: completed in the shop, no delivery.
  insert into public.orders (status, subtotal, delivery_fee, total, notes, channel)
  values ('delivered', v_subtotal, 0, v_subtotal, nullif(btrim(p_notes), ''), 'shop')
  returning id into v_order_id;

  for v_it in
    select nullif(e ->> 'product_id', '')::bigint as pid,
           (e ->> 'qty')::int as qty,
           (e ->> 'unit_price')::numeric as price
    from jsonb_array_elements(p_items) e
    order by 1
  loop
    select stock into v_before from public.products where id = v_it.pid;

    execute format('insert into public.order_items (%s) values (%s)', v_ins_cols, v_ins_vals)
    using v_order_id, v_it.pid, v_it.qty, v_it.price, round(v_it.qty * v_it.price, 2),
          (select name from public.products where id = v_it.pid);

    -- Lower stock, unless a trigger on order_items already did it.
    select stock into v_after from public.products where id = v_it.pid;
    if v_after = v_before then
      update public.products set stock = stock - v_it.qty where id = v_it.pid
      returning stock into v_after;
    end if;

    v_stocks := v_stocks || jsonb_build_object('product_id', v_it.pid, 'stock', v_after);
  end loop;

  return jsonb_build_object('success', true, 'order_id', v_order_id, 'total', v_subtotal, 'stocks', v_stocks);
end;
$$;

revoke all on function public.admin_record_shop_sale(jsonb, text) from public, anon;
grant execute on function public.admin_record_shop_sale(jsonb, text) to authenticated;
