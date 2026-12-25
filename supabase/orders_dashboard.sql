-- Korkmaz Perfume – Owner Dashboard: Orders list + status (board step 31)
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- What it does:
--   1. Allows 'shipped' and 'delivered' as order statuses (keeps every status already allowed).
--   2. admin_list_orders()               – admins read orders with customer + items.
--   3. admin_set_order_status(id, s)     – admins move an order between pending / shipped / delivered,
--                                          or cancel it (pending/shipped only; stock is returned; final).
--                                          Shop sales (channel 'shop', see shop_sales.sql) can only be
--                                          cancelled, also when delivered, to undo a mistake.
-- Orders stay closed to the browser otherwise (no direct select/update on the tables).

-- 1. Allowed statuses -------------------------------------------------------
do $$
declare
  v_type oid;
  v_con  record;
  v_vals text[];
begin
  select atttypid into v_type
  from pg_attribute
  where attrelid = 'public.orders'::regclass and attname = 'status' and not attisdropped;

  if exists (select 1 from pg_type where oid = v_type and typtype = 'e') then
    -- status is an enum type
    execute format('alter type %s add value if not exists %L', v_type::regtype, 'shipped');
    execute format('alter type %s add value if not exists %L', v_type::regtype, 'delivered');
  else
    -- status is text, possibly limited by a CHECK constraint
    for v_con in
      select conname, pg_get_constraintdef(oid) as def
      from pg_constraint
      where conrelid = 'public.orders'::regclass and contype = 'c'
        and pg_get_constraintdef(oid) ~ '\mstatus\M'
    loop
      continue when v_con.def ~ '''shipped''' and v_con.def ~ '''delivered''';
      if v_con.def !~ '^CHECK \(\(?status' then
        raise exception 'Constraint % on orders.status is not a simple list (%). Add shipped/delivered to it by hand.',
          v_con.conname, v_con.def;
      end if;
      select array_agg(distinct v) into v_vals
      from (
        select m[1] as v from regexp_matches(v_con.def, '''([^'']+)''', 'g') as m
        union select 'shipped' union select 'delivered'
      ) s;
      execute format('alter table public.orders drop constraint %I', v_con.conname);
      execute format('alter table public.orders add constraint %I check (status = any (%L::text[]))',
                     v_con.conname, v_vals);
      raise notice 'orders.status now allows: %', v_vals;
    end loop;
  end if;
end $$;

-- 2. List orders -------------------------------------------------------------
create or replace function public.admin_list_orders(p_limit int default 300)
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

  return coalesce((
    select jsonb_agg(x.j order by x.created_at desc)
    from (
      select
        o.created_at,
        to_jsonb(o) || jsonb_build_object(
          'customer', (select to_jsonb(c) from public.customers c where c.id = o.customer_id),
          'items', coalesce((
            select jsonb_agg(
                     to_jsonb(oi) || jsonb_build_object(
                       'product_name', p.name,
                       'product_brand', p.brand,
                       'product_size_ml', p.size_ml))
            from public.order_items oi
            left join public.products p
              on p.id = nullif(to_jsonb(oi) ->> 'product_id', '')::bigint
            where oi.order_id = o.id
          ), '[]'::jsonb)
        ) as j
      from public.orders o
      order by o.created_at desc
      limit greatest(1, least(coalesce(p_limit, 300), 1000))
    ) x
  ), '[]'::jsonb);
end;
$$;

-- 3. Change status -----------------------------------------------------------
create or replace function public.admin_set_order_status(p_order_id bigint, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current  text;
  v_channel  text;
  v_row      jsonb;
  v_item     record;
  v_returned int := 0;
begin
  if not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_status is null or p_status not in ('pending', 'shipped', 'delivered', 'cancelled') then
    return jsonb_build_object('success', false, 'error', 'invalid_status');
  end if;

  -- Lock the row so the bot's cancel_order() can't change it at the same moment.
  select o.status::text, coalesce(to_jsonb(o) ->> 'channel', 'bot')
    into v_current, v_channel
  from public.orders o where o.id = p_order_id for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'order_not_found');
  end if;
  if v_current = 'cancelled' then
    -- Cancelled is final: its stock was already returned.
    return jsonb_build_object('success', false, 'error', 'order_cancelled', 'status', v_current);
  end if;
  -- Shop sales are completed on the spot: they can only be cancelled (to fix a mistake).
  if v_channel = 'shop' and p_status <> 'cancelled' then
    return jsonb_build_object('success', false, 'error', 'shop_sale', 'status', v_current);
  end if;

  if p_status = 'cancelled' then
    -- Delivered bot orders are with the customer; handle those as a return instead.
    if v_current = 'delivered' and v_channel <> 'shop' then
      return jsonb_build_object('success', false, 'error', 'cannot_cancel_delivered', 'status', v_current);
    end if;

    -- Put every item back in stock (same effect as the bot's cancel_order).
    for v_item in
      select nullif(to_jsonb(oi) ->> 'product_id', '')::bigint as product_id,
             coalesce(nullif(to_jsonb(oi) ->> 'quantity', ''), nullif(to_jsonb(oi) ->> 'qty', ''))::int as qty
      from public.order_items oi
      where oi.order_id = p_order_id
    loop
      if v_item.product_id is null or v_item.qty is null then
        raise exception 'order_items needs product_id and quantity (or qty) columns';
      end if;
      update public.products set stock = stock + v_item.qty where id = v_item.product_id;
      v_returned := v_returned + v_item.qty;
    end loop;
  end if;

  -- %L literal works for both text and enum status columns.
  execute format(
    'update public.orders set status = %L, updated_at = now() where id = $1 returning to_jsonb(orders.*)',
    p_status)
  into v_row
  using p_order_id;

  return jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'status', v_row ->> 'status',
    'updated_at', v_row ->> 'updated_at',
    'stock_returned', v_returned);
end;
$$;

revoke all on function public.admin_list_orders(int) from public, anon;
revoke all on function public.admin_set_order_status(bigint, text) from public, anon;
grant execute on function public.admin_list_orders(int) to authenticated;
grant execute on function public.admin_set_order_status(bigint, text) to authenticated;
