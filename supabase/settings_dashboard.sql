-- Korkmaz Perfume – Owner Dashboard: Settings (board step 32)
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- admin_get_store_settings()          – admins read the store_settings row.
-- admin_update_store_settings(fields) – admins change delivery fee + store info the bot uses.
--   Only keys present in `fields` are changed. id and currency can't be changed here.
--   New delivery fee applies to new orders; existing orders keep the fee they were placed with.

create or replace function public.admin_get_store_settings()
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
  return (select to_jsonb(s) from public.store_settings s order by s.id limit 1);
end;
$$;

create or replace function public.admin_update_store_settings(p_fields jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id  int;
  v_fee numeric;
  v_row jsonb;
begin
  if not exists (select 1 from public.admin_users where user_id = auth.uid()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select id into v_id from public.store_settings order by id limit 1 for update;
  if not found then
    return jsonb_build_object('success', false, 'error', 'settings_missing');
  end if;

  if p_fields ? 'delivery_fee' then
    begin
      v_fee := (p_fields ->> 'delivery_fee')::numeric;
    exception when others then
      return jsonb_build_object('success', false, 'error', 'invalid_delivery_fee');
    end;
    if v_fee is null or v_fee < 0 or v_fee > 1000 then
      return jsonb_build_object('success', false, 'error', 'invalid_delivery_fee');
    end if;
  end if;

  update public.store_settings set
    delivery_fee    = case when p_fields ? 'delivery_fee'    then round(v_fee, 2)                                   else delivery_fee    end,
    store_name      = case when p_fields ? 'store_name'      then coalesce(nullif(btrim(p_fields ->> 'store_name'), ''), store_name) else store_name end,
    address         = case when p_fields ? 'address'         then nullif(btrim(p_fields ->> 'address'), '')         else address         end,
    maps_url        = case when p_fields ? 'maps_url'        then nullif(btrim(p_fields ->> 'maps_url'), '')        else maps_url        end,
    opening_hours   = case when p_fields ? 'opening_hours'   then nullif(btrim(p_fields ->> 'opening_hours'), '')   else opening_hours   end,
    contact_phone   = case when p_fields ? 'contact_phone'   then nullif(btrim(p_fields ->> 'contact_phone'), '')   else contact_phone   end,
    instagram       = case when p_fields ? 'instagram'       then nullif(btrim(p_fields ->> 'instagram'), '')       else instagram       end,
    payment_methods = case when p_fields ? 'payment_methods' then nullif(btrim(p_fields ->> 'payment_methods'), '') else payment_methods end,
    delivery_time   = case when p_fields ? 'delivery_time'   then nullif(btrim(p_fields ->> 'delivery_time'), '')   else delivery_time   end,
    return_policy   = case when p_fields ? 'return_policy'   then nullif(btrim(p_fields ->> 'return_policy'), '')   else return_policy   end,
    extra_info      = case when p_fields ? 'extra_info'      then nullif(btrim(p_fields ->> 'extra_info'), '')      else extra_info      end
  where id = v_id
  returning to_jsonb(store_settings.*) into v_row;

  return jsonb_build_object('success', true, 'settings', v_row);
end;
$$;

revoke all on function public.admin_get_store_settings() from public, anon;
revoke all on function public.admin_update_store_settings(jsonb) from public, anon;
grant execute on function public.admin_get_store_settings() to authenticated;
grant execute on function public.admin_update_store_settings(jsonb) to authenticated;
