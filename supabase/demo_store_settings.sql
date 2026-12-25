-- Maison Oud – demo shop settings
-- Run in Supabase → SQL Editor to turn the shop into the "Maison Oud" demo.
-- Changes ONLY the store_settings row (what the bot says about the shop).
-- Products, stock and orders are not touched. Everything here can also be edited
-- later from the dashboard's Settings tab.
--
-- Maison Oud is a fictional demo shop: the phone and Instagram below are placeholders.
-- Put your own contact details if prospects should be able to reach you.

update public.store_settings set
  store_name      = 'Maison Oud',
  address         = 'Hamra Street, Beirut, Lebanon',
  maps_url        = 'https://maps.google.com/?q=Hamra+Street+Beirut',
  opening_hours   = 'Monday to Saturday 10:00 to 21:00, Sunday closed',
  contact_phone   = '01 000 000',
  instagram       = '@maisonoud.demo',
  payment_methods = 'Cash on delivery, cash in the shop, Whish, OMT',
  delivery_time   = '2 to 3 working days anywhere in Lebanon',
  return_policy   = 'Exchange within 3 days if the bottle is unopened and sealed. No refunds on opened perfumes.',
  delivery_fee    = 5.00,
  extra_info      = null
where id = (select min(id) from public.store_settings)
returning store_name, address, contact_phone, instagram, delivery_fee;
