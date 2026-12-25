-- Perfume shop – Owner admin bot (board step 36)
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- owner_command(action, query, amount) runs one owner chat command for the n8n
-- workflow n8n/owner_admin_bot.json. It is not callable from the browser or the API:
-- only the database owner (n8n's Postgres connection). n8n only calls it for
-- messages from the owner's Telegram chat ID.
--
--   action 'stock'  – show stock and price          (amount ignored)
--   action 'add'    – add amount to stock          (amount > 0)
--   action 'remove' – take amount off stock        (amount > 0, never below 0)
--   action 'price'  – set the price to amount      (amount ≥ 0)
--   action 'low'    – list low-stock perfumes      (query ignored, see low_stock_alert.sql)
--
-- query is a perfume name, brand and/or size ("sauvage 100"), with typos tolerated,
-- or "#id". If the size asked for does not exist, the sizes that do are listed.
-- A change matched only through a typo is not made: the match is returned to confirm with "#id".
-- If it matches more than one perfume, nothing changes and the matches are
-- returned so the owner can repeat the command with "#id".
-- Returns jsonb: {"ok": true, ...} or {"ok": false, "error": "...", "matches": [...]}.

-- levenshtein() counts the letters to change to fix a typo ("suavage" → "sauvage" = 2).
-- Supabase puts extensions in the "extensions" schema; the functions below look there too.
create extension if not exists fuzzystrmatch with schema extensions;

-- Replace older versions of owner_find_products (their result columns differ).
drop function if exists public.owner_find_products(text, int);
drop function if exists public.owner_find_products(text, int, boolean);

-- Every word must match the name or brand (typos allowed for words of 4+ letters:
-- 1 letter wrong for 4–5 letters, 2 for longer words),
-- or the size ("100", "100ml"). fuzzy = true when a typo was needed to match.
-- With p_ignore_size, sizes are not checked: used to show which sizes exist when
-- the one asked for does not.
create or replace function public.owner_find_products(p_query text, p_limit int default 6, p_ignore_size boolean default false)
returns table (id bigint, name text, brand text, size_ml int, price numeric, stock int, active boolean, fuzzy boolean)
language sql
stable
set search_path = public, extensions
as $$
  with q as (
    select
      lower(trim(coalesce(p_query, ''))) as full_q,
      coalesce(array(
        select w from regexp_split_to_table(lower(coalesce(p_query, '')), '[^[:alnum:]]+') w
        where w <> '' and w not in ('ml', 'the')
      ), '{}') as words,
      -- the name without size words, to spot an exact name match
      trim(regexp_replace(lower(coalesce(p_query, '')), '\m[0-9]+ ?(ml)?\M', ' ', 'g')) as name_q
  ),
  by_id as (
    select p.* from public.products p, q
    where p.id = case when q.full_q ~ '^#?[0-9]{1,15}$' then ltrim(q.full_q, '#')::bigint end
  ),
  by_words as (
    select p.*,
           (lower(p.name) = regexp_replace(q.name_q, '\s+', ' ', 'g')
            or lower(p.brand || ' ' || p.name) = regexp_replace(q.name_q, '\s+', ' ', 'g')) as exact,
           exists (
             select 1 from unnest(q.words) w
             where not (p.name ilike '%' || w || '%'
                        or p.brand ilike '%' || w || '%'
                        or w ~ '^[0-9]+(ml)?$')
           ) as fuzzy
    from public.products p, q
    where not exists (select 1 from by_id)
      and cardinality(q.words) > 0
      and not exists (
        select 1 from unnest(q.words) w
        where not (
          p.name ilike '%' || w || '%'
          or p.brand ilike '%' || w || '%'
          or (w ~ '^[0-9]+(ml)?$' and (p_ignore_size or p.size_ml::text = regexp_replace(w, 'ml$', '')))
          or (length(w) >= 4 and w !~ '^[0-9]' and exists (
                select 1
                from regexp_split_to_table(lower(p.brand || ' ' || p.name), '[^[:alnum:]]+') pw
                where length(pw) >= 3
                  and levenshtein(w, pw) <= case when length(w) >= 6 then 2 else 1 end
              ))
        )
      )
  ),
  hits as (
    select b.id, b.name, b.brand, b.size_ml, b.price, b.stock, b.active, true as exact, false as fuzzy from by_id b
    union all
    select w.id, w.name, w.brand, w.size_ml, w.price, w.stock, w.active, w.exact, w.fuzzy from by_words w
  )
  -- An exact name match wins over partial ones ("Asad" vs "Asad Zanzibar").
  select h.id, h.name, h.brand, h.size_ml, h.price, h.stock, h.active, h.fuzzy
  from hits h
  where h.exact or not exists (select 1 from hits x where x.exact)
  order by h.fuzzy, h.active desc, h.brand, h.name, h.size_ml
  limit least(greatest(coalesce(p_limit, 6), 1), 20);
$$;

create or replace function public.owner_command(p_action text, p_query text default null, p_amount numeric default null)
returns jsonb
language plpgsql
volatile
set search_path = public
as $$
declare
  v_action  text := lower(trim(coalesce(p_action, '')));
  v_matches jsonb;
  v_count   int;
  v_id      bigint;
  v_p       public.products%rowtype;
  v_old     numeric;
begin
  if v_action = 'low' then
    return jsonb_build_object('ok', true, 'action', 'low',
      'items', coalesce((select jsonb_agg(to_jsonb(r)) from public.low_stock_report() r), '[]'::jsonb));
  end if;

  if v_action not in ('stock', 'add', 'remove', 'price') then
    return jsonb_build_object('ok', false, 'error', 'unknown_command');
  end if;
  if nullif(trim(coalesce(p_query, '')), '') is null then
    return jsonb_build_object('ok', false, 'error', 'missing_product');
  end if;
  if v_action in ('add', 'remove') and (p_amount is null or p_amount <= 0 or p_amount <> trunc(p_amount)) then
    return jsonb_build_object('ok', false, 'error', 'bad_quantity');
  end if;
  if v_action = 'price' and (p_amount is null or p_amount < 0) then
    return jsonb_build_object('ok', false, 'error', 'bad_price');
  end if;

  select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb), count(*)
    into v_matches, v_count
  from public.owner_find_products(p_query) f;

  if v_count = 0 then
    -- The perfume exists but not in the size asked for: show the sizes there are.
    if p_query ~* '\m[0-9]+ ?(ml)?\M' then
      select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb), count(*)
        into v_matches, v_count
      from public.owner_find_products(p_query, 6, true) f;
      if v_count > 0 then
        return jsonb_build_object('ok', false, 'error', 'size_not_found', 'query', p_query, 'matches', v_matches);
      end if;
    end if;
    return jsonb_build_object('ok', false, 'error', 'not_found', 'query', p_query);
  end if;
  if v_count > 1 then
    -- stock lookups may show several; changes need exactly one perfume
    if v_action = 'stock' then
      return jsonb_build_object('ok', true, 'action', 'stock', 'items', v_matches);
    end if;
    return jsonb_build_object('ok', false, 'error', 'ambiguous', 'matches', v_matches);
  end if;

  -- Matched only through a typo: don't change anything, ask the owner to confirm with #id.
  if v_action <> 'stock' and coalesce((v_matches -> 0 ->> 'fuzzy')::boolean, false) then
    return jsonb_build_object('ok', false, 'error', 'confirm', 'matches', v_matches);
  end if;

  v_id := (v_matches -> 0 ->> 'id')::bigint;
  -- lock the row: the customer bot may be placing an order at the same time
  select * into v_p from public.products where id = v_id for update;

  if v_action = 'stock' then
    return jsonb_build_object('ok', true, 'action', 'stock', 'items', v_matches);

  elsif v_action = 'add' then
    update public.products set stock = stock + p_amount::int, updated_at = now() where id = v_id;
    return jsonb_build_object('ok', true, 'action', 'add', 'amount', p_amount::int,
      'product', v_matches -> 0, 'old_stock', v_p.stock, 'new_stock', v_p.stock + p_amount::int);

  elsif v_action = 'remove' then
    if p_amount::int > v_p.stock then
      return jsonb_build_object('ok', false, 'error', 'not_enough_stock',
        'product', v_matches -> 0, 'amount', p_amount::int);
    end if;
    update public.products set stock = stock - p_amount::int, updated_at = now() where id = v_id;
    return jsonb_build_object('ok', true, 'action', 'remove', 'amount', p_amount::int,
      'product', v_matches -> 0, 'old_stock', v_p.stock, 'new_stock', v_p.stock - p_amount::int);

  else -- price
    v_old := v_p.price;
    update public.products set price = round(p_amount, 2), updated_at = now() where id = v_id;
    return jsonb_build_object('ok', true, 'action', 'price',
      'product', v_matches -> 0, 'old_price', v_old, 'new_price', round(p_amount, 2));
  end if;
end;
$$;

-- Only the database owner (n8n's Postgres connection) may run these.
revoke all on function public.owner_find_products(text, int, boolean) from public, anon, authenticated;
revoke all on function public.owner_command(text, text, numeric) from public, anon, authenticated;

-- Checks (change nothing):
-- select public.owner_command('stock', 'sauvage');
-- select public.owner_command('low');
-- select * from public.owner_find_products('suavage 100ml');   -- typo + size
-- select public.owner_command('stock', 'sauvage 150ml');      -- size we don't have
