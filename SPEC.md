# Korkmaz Perfume – Owner Dashboard (v1) – Build Spec for Claude Code

## 0. How to use this file
Put this file in the root of a new, empty project folder as `SPEC.md`, open Claude Code there and say:
> Read SPEC.md and build the app exactly as specified. Work through the "Build order" section step by step, run `npm run build` after each step, and stop to ask me before adding any dependency not listed.

---

## 1. Goal
A small, mobile-first web dashboard where the owner of **Korkmaz Perfume** (a perfume shop in Rashaya, Lebanon) can manage the perfumes that the store's AI sales agent (WhatsApp/Telegram bot) sells.

**Version 1 scope: login + Products page only.**
Out of scope for v1 (do NOT build): orders, customers, stats, settings, image upload, user management.

The owner will mostly use it **on a phone**, in **Arabic or English**.

---

## 2. Stack (use exactly this)
- **Vite + React** (JavaScript, `.jsx`, no TypeScript)
- **Tailwind CSS v4** via the `@tailwindcss/vite` plugin
- **@supabase/supabase-js v2**
- No router library (two screens: Login and Products, switched by auth state)
- No UI kit, no state library. Plain React hooks.
- Google Fonts: **Inter** (English) and **Cairo** (Arabic)

Allowed dependencies: `react`, `react-dom`, `@supabase/supabase-js`, `tailwindcss`, `@tailwindcss/vite`, `vite`, `@vitejs/plugin-react`. Ask before adding anything else.

---

## 3. Environment variables
`.env.local` (not committed) and `.env.example` (committed):
```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```
- Use ONLY the **anon / publishable** key in the browser.
- **Never** use or mention the `service_role` / secret key anywhere in the front-end.
- `.gitignore` must include `.env.local` and `node_modules`.

---

## 4. Database (already exists – do NOT change the schema)
The Supabase database is already set up. The front-end must not create tables or run SQL.

### Table `public.products`
| column | type | notes |
|---|---|---|
| id | bigint | identity, read-only |
| name | text | required |
| brand | text | required |
| gender | text | `men` \| `women` \| `unisex` |
| scent_family | text | e.g. fresh, woody, oriental, floral, gourmand, oud, amber, aquatic, fruity, chypre, leather |
| notes | text | free text, e.g. `Top: bergamot; Heart: lavender; Base: ambroxan` |
| season | text | free text, e.g. `summer`, `autumn, winter`, `all year` |
| size_ml | int | > 0 |
| price | numeric | ≥ 0, USD |
| stock | int | ≥ 0 – **read-only in edit form**, see stock rules |
| low_stock_threshold | int | ≥ 0, default 3 |
| promo | text | optional offer text the bot mentions |
| image_url | text | optional (hide in v1 UI) |
| active | boolean | false = hidden from the bot (used instead of deleting) |
| embedding | vector | **never select this column** |
| created_at, updated_at | timestamptz | read-only |

### Table `public.admin_users`
`user_id uuid`, `email text`. A logged-in user can read only their own row.

### RPC `admin_add_stock(p_product_id bigint, p_qty int)` → jsonb
- Adds `p_qty` to stock (negative = remove/correct).
- Returns `{"success": true, "product_id": 25, "stock": 28}` or `{"success": false, "error": "..."}`.
- Raises error code `42501` if the user is not an admin.

### Security rules (enforced by the database)
- Only users in `admin_users` can read/insert/update products.
- **Allowed:** select; insert (all editable columns incl. initial `stock`); update (all editable columns **except** `stock`).
- **Not allowed:** delete; updating `stock` directly. Stock changes go **only** through `admin_add_stock` (the bot may be placing an order at the same time).

### Exact queries to use
```js
// columns to select (never select embedding)
const PRODUCT_COLUMNS = 'id,name,brand,gender,scent_family,notes,season,size_ml,price,stock,low_stock_threshold,promo,active,updated_at';

supabase.from('products').select(PRODUCT_COLUMNS).order('name');
supabase.from('products').insert(newProduct).select(PRODUCT_COLUMNS).single();
supabase.from('products').update(fieldsWithoutStock).eq('id', id).select(PRODUCT_COLUMNS).single();
supabase.rpc('admin_add_stock', { p_product_id: id, p_qty: qty });
supabase.from('admin_users').select('user_id').eq('user_id', session.user.id).maybeSingle();
```

---

## 5. Screens & behaviour

### 5.1 Login
- Email + password (`supabase.auth.signInWithPassword`). No sign-up, no magic link.
- Show errors in plain words ("Wrong email or password").
- Session persists (supabase default). On load, if a session exists go straight in.
- After login, check `admin_users`. If the user is **not** an admin: show "This account has no access to the dashboard" and a Sign out button.

### 5.2 Header (all logged-in screens)
- Store name "Korkmaz Perfume" + small subtitle "Dashboard" / "لوحة التحكم".
- Language toggle **EN / ع**.
- Sign out button.

### 5.3 Products page
**Top bar**
- Search box: filters by name or brand (client-side, case-insensitive).
- Filter chips: All · Men · Women · Unisex.
- Toggle chips: **Low stock only** · **Show hidden** (inactive products are hidden by default).
- Summary line: `30 perfumes · 3 out of stock · 5 low stock`.
- Primary button **+ Add perfume**.

**List (mobile-first)**
- Phone: one card per product. Desktop (≥ md): a table.
- Each item shows: name, brand, gender badge, size (ml), price ($), stock, promo (if any, small accent tag).
- Stock status badge:
  - `stock = 0` → red **Out of stock**
  - `stock ≤ low_stock_threshold` → amber **Low stock**
  - otherwise green **In stock**
- Inactive products (when "Show hidden" is on): greyed out with a **Hidden** badge.
- Quick stock controls on every item: **−1**, **+1**, and **Stock…** (opens stock modal).
  - −1 when stock is 0 is disabled.
  - Disable the buttons of that item while its request is in flight.
  - After the RPC returns, update that item's stock from the **returned** value (not by guessing).
- Tapping the item (or an **Edit** button) opens the edit modal.

**Stock modal ("Stock…")**
- Shows current stock.
- Segmented choice: **Add** / **Remove**. Number input (positive integer). Preview: `Current 12 → New 17`.
- Removing more than current stock is blocked in the UI.
- Confirm button calls `admin_add_stock` with positive (add) or negative (remove) qty.

**Add / Edit perfume modal (same form)**
- Fields: name*, brand*, gender* (select), scent family (select from the list in §4 + "other" free text), notes (textarea), season (text), size ml* (number), price* (number, step 0.01), low-stock threshold (number, default 3), promo (text), active (switch, default on).
- **Add mode only:** "Initial stock" (number, default 0).
- **Edit mode:** stock is shown read-only with a hint "Use the stock buttons to change stock".
- Validation before submit: required fields, size > 0, price ≥ 0, threshold ≥ 0, initial stock ≥ 0.
- No delete button. Instead, the **active** switch with helper text "Hidden perfumes are not offered by the bot".
- On save: update the list from the returned row; show a success toast.

**Feedback**
- Loading skeletons on first load, spinner on buttons while saving.
- Toasts (bottom on mobile) for success and errors.
- Error mapping: code `42501` → "You don't have permission"; network errors → "Connection problem, try again"; otherwise show the message.
- Pull-to-refresh is not needed; add a **Refresh** icon button in the top bar.

---

## 6. Language & direction
- Simple dictionary in `src/i18n.js` with `en` and `ar` objects; a `t(key)` helper via React context.
- All UI text goes through `t()`. Perfume names/brands are shown as stored (not translated).
- Arabic: set `<html dir="rtl" lang="ar">`, font **Cairo**; English: `dir="ltr" lang="en"`, font **Inter**.
- Use Tailwind logical utilities (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`) so the layout mirrors correctly in RTL.
- Remember the choice in `localStorage` (`korkmaz_lang`); default **Arabic**.
- Numbers and prices use Western digits in both languages (`$125.00`).
- Gender labels: men/women/unisex → رجالي / نسائي / للجنسين. Stock badges: نفد من المخزون / مخزون قليل / متوفر.

---

## 7. Look & feel
- Elegant, minimal perfume-boutique style: white / off-white background, near-black text, **gold accent** (`#B8860B`-ish) for primary buttons and highlights.
- Rounded cards (`rounded-2xl`), soft shadows, generous spacing, large tap targets (min 44px) for phone use.
- Define colors once (Tailwind theme variables in `index.css`) so the brand can be changed later.

---

## 8. Project structure
```
src/
  main.jsx
  App.jsx                 // auth state → Login | NotAdmin | Products
  index.css               // tailwind import + theme tokens + fonts
  lib/supabase.js         // createClient from env vars
  i18n.js                 // dictionaries + LanguageProvider + useT()
  hooks/useProducts.js    // load, insert, update, addStock (all Supabase calls here)
  components/
    Header.jsx
    ProductCard.jsx
    ProductTable.jsx
    ProductFormModal.jsx
    StockModal.jsx
    Toast.jsx
    Modal.jsx
  pages/
    Login.jsx
    Products.jsx
    NotAdmin.jsx
```
Keep components small; all Supabase access goes through `lib/` and `hooks/`.

---

## 9. Build order
1. Scaffold Vite React + Tailwind v4, fonts, theme tokens, `.env.example`, `.gitignore`.
2. `lib/supabase.js`, `i18n.js` (en + ar), Header with language toggle and RTL switching.
3. Login + session handling + admin check (`NotAdmin` screen).
4. Products list (cards + table), search, filters, summary line, status badges.
5. Quick stock buttons + Stock modal via `admin_add_stock`.
6. Add / Edit modal with validation.
7. Toasts, loading/empty/error states, polish for phone and RTL.
8. `README.md`: setup, env vars, `npm run dev`, Vercel deploy steps.
Run `npm run build` after each step and fix all errors/warnings.

---

## 10. Acceptance checklist (test manually at the end)
- [ ] Owner logs in; wrong password shows a friendly error; refresh keeps the session; Sign out works.
- [ ] A logged-in user who is not in `admin_users` sees the "no access" screen.
- [ ] 30 demo perfumes load; search "khamr" finds Khamrah; filters and toggles work; summary counts are correct.
- [ ] Out-of-stock / low-stock / in-stock badges match the data.
- [ ] +1 / −1 / Stock modal change stock and show the value returned by the database; −1 disabled at 0.
- [ ] Add perfume → appears in list; the bot finds it via WhatsApp.
- [ ] Edit price/promo → saved; the bot uses the new price.
- [ ] Setting a perfume inactive hides it from the list (unless "Show hidden") and from the bot.
- [ ] Arabic mode is fully right-to-left and every label is translated; choice survives reload.
- [ ] Looks good at 375px wide (phone) and on desktop.
- [ ] `npm run build` passes with no errors; the service_role key appears nowhere in the code.

---

## 11. Deploy (Vercel)
- Import the GitHub repo in Vercel → framework **Vite** → build `npm run build`, output `dist`.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel → Settings → Environment Variables.
- In Supabase → Authentication → URL Configuration: set **Site URL** to the Vercel URL.
