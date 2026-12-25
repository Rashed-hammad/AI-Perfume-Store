-- Korkmaz Perfume – bot search by scent notes (board step 18)
-- Run once in Supabase → SQL Editor. Safe to run again.
--
-- Replaces search_products() with the SAME parameters and SAME result columns, so the
-- n8n tool keeps working. What changes:
--   • Each word of p_query is matched on its own ("vanilla oud", "fresh summer"),
--     not only the whole phrase.
--   • Words are matched against name, brand, notes, scent_family AND season.
--   • Typos in notes are tolerated ("vanila", "patchouly"), like name/brand already were.
--   • Perfumes that match more of the words rank higher; in-stock still comes first.
--   • Filler words ("something", "with", "perfume"…) are ignored; "fall" = "autumn".
-- Gender, max price, active-only and the 25-result cap work exactly as before.

create or replace function public.search_products(
  p_query     text    default null,
  p_gender    text    default null,
  p_max_price numeric default null,
  p_limit     integer default 10
)
returns table(
  id bigint, name text, brand text, gender text, scent_family text, notes text, season text,
  size_ml integer, price numeric, promo text, in_stock boolean
)
language sql
stable
security definer
set search_path to 'public'
as $function$
  with q as (
    select
      nullif(trim(p_query), '') as full_q,
      coalesce(array(
        select distinct case w when 'fall' then 'autumn' else w end
        from regexp_split_to_table(lower(coalesce(p_query, '')), '[^[:alnum:]]+') as w
        where length(w) >= 3
          and w not in ('the', 'and', 'with', 'for', 'something', 'smth', 'some', 'any', 'that', 'like',
                        'smell', 'smells', 'smelling', 'perfume', 'perfumes', 'fragrance', 'scent',
                        'scents', 'note', 'notes', 'men', 'women', 'man', 'woman', 'his', 'her', 'him',
                        'unisex', 'want', 'need', 'looking', 'good', 'nice', 'best', 'please')
      ), '{}') as words
  ),
  scored as (
    select
      p.id, p.name, p.brand, p.gender, p.scent_family, p.notes, p.season,
      p.size_ml, p.price, p.promo, p.stock,
      q.full_q,
      -- how many of the customer's words this perfume matches
      (select count(*)
         from unnest(q.words) as w
        where p.name ilike '%' || w || '%'
           or p.brand ilike '%' || w || '%'
           or p.notes ilike '%' || w || '%'
           or p.scent_family ilike '%' || w || '%'
           or p.season ilike '%' || w || '%'
           or (length(w) >= 4 and word_similarity(w, coalesce(p.notes, '')) > 0.6)
      ) as hits,
      greatest(
        word_similarity(coalesce(q.full_q, ''), p.name),
        word_similarity(coalesce(q.full_q, ''), p.brand)
      ) as name_sim
    from products p
    cross join q
    where p.active
      and (p_gender is null or p.gender = lower(p_gender) or p.gender = 'unisex')
      and (p_max_price is null or p.price <= p_max_price)
  )
  select s.id, s.name, s.brand, s.gender, s.scent_family, s.notes, s.season,
         s.size_ml, s.price, s.promo, (s.stock > 0) as in_stock
  from scored s
  where s.full_q is null
     or s.hits > 0
     or s.name_sim > 0.4                                  -- typo in perfume name / brand
     or s.name ilike '%' || s.full_q || '%'
     or s.brand ilike '%' || s.full_q || '%'
     or s.notes ilike '%' || s.full_q || '%'
     or s.scent_family ilike '%' || s.full_q || '%'
  order by
    (s.stock > 0) desc,                                   -- in-stock first
    s.hits desc,                                          -- matches more of what they asked
    s.name_sim desc,
    s.price asc
  limit least(greatest(coalesce(p_limit, 10), 1), 25);
$function$;

-- Quick checks (run one at a time after the function above):
-- select name, notes from search_products('something with vanilla and oud');
-- select name, scent_family, season from search_products('fresh summer');
-- select name, notes from search_products('vanila');           -- typo
-- select name from search_products('khamrah');                  -- by name, as before
-- select name from search_products('savage');                   -- name typo, as before
-- select name, price from search_products('coffee', 'women', 150);  -- with gender + budget
