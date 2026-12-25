# Maison Oud – Owner Dashboard

A small, mobile-first web dashboard for managing the perfumes that the Maison Oud AI sales agent (WhatsApp/Telegram bot) sells. It works in Arabic (right-to-left, default) and English.

**v1 scope:** login and a Products page (list, search, filters, stock changes, add/edit perfume).

Stack: Vite + React (JavaScript), Tailwind CSS v4, Supabase (`@supabase/supabase-js` v2).

---

## 1. Requirements

- Node.js 20 or newer
- The existing Supabase project, which already has the `products` and `admin_users` tables and the `admin_add_stock` function. The dashboard never changes the database schema.

## 2. Setup

```bash
npm install
cp .env.example .env.local
```

Open `.env.local` and fill in your project values:

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
VITE_SHOP_NAME=Maison Oud   # optional: shop name in the header and browser tab
```

You can find both values in **Supabase → Project Settings → API**.

> Use only the **anon / publishable** key. Never put the `service_role` / secret key in this project. The browser can read everything in `VITE_*` variables.

`.env.local` is in `.gitignore` and is never committed.

## 3. Owner account

1. In Supabase → **Authentication → Users**, create a user (email + password) for the owner.
2. Add that user's id and email to the `admin_users` table.

Any user who is not in `admin_users` can log in but sees "This account has no access to the dashboard".

### Orders page

Run [`supabase/orders_dashboard.sql`](supabase/orders_dashboard.sql) once in Supabase → **SQL Editor**. It allows the `shipped` and `delivered` statuses and adds two admin-only functions: `admin_list_orders` and `admin_set_order_status`. The owner can move an order between Pending, Shipped and Delivered. The owner can also cancel a Pending or Shipped order. Cancelling puts its items back in stock and can't be undone. Delivered orders can't be cancelled, and cancelled orders can't be changed.

### Stats page

Run [`supabase/stats_dashboard.sql`](supabase/stats_dashboard.sql) once in Supabase → **SQL Editor**. It adds the admin-only `admin_sales_summary(from, to)` function, which only reads data. The Stats page shows revenue, order count, average order, perfumes sold, orders by status and the top 5 best sellers, for today, the last 7 or 30 days, or all time. Cancelled orders are left out of revenue and best sellers.

### Settings page

Run [`supabase/settings_dashboard.sql`](supabase/settings_dashboard.sql) once in Supabase → **SQL Editor**. The owner can then change the delivery fee and the store info the bot gives customers: address, hours, phone, payment methods, delivery time, return policy and so on. A new delivery fee applies only to new orders. The currency can't be changed here.

### Shop sales

Run [`supabase/shop_sales.sql`](supabase/shop_sales.sql) once in Supabase → **SQL Editor**, then run `orders_dashboard.sql` and `stats_dashboard.sql` again so they know about shop sales. The **Sell in shop** button on the Products page records a sale made in the shop. Its price is filled in from the product and can be changed for a discount. The sale lowers stock and appears in Orders (as a **Shop sale**) and in Stats. It is saved as an order with `channel = 'shop'`, and bot orders have `channel = 'bot'`. If the owner records a sale by mistake, they can cancel it from Orders, which puts the stock back.

### Low-stock alert (Telegram)
Run [`supabase/low_stock_alert.sql`](supabase/low_stock_alert.sql) once in Supabase → **SQL Editor**. It adds `low_stock_report()`, which lists active perfumes whose stock is at or below their low-stock threshold. Only the database's Postgres connection can call it, not the browser. Then, in n8n, choose **Import from File** and pick [`n8n/low_stock_alert.json`](n8n/low_stock_alert.json). In **Low-stock perfumes**, pick the Supabase Postgres credential. In **Telegram owner**, pick the bot's Telegram credential and replace `OWNER_CHAT_ID` with the owner's chat ID. Then turn the workflow on. Every day at 09:00 Beirut time it sends the owner one message in Arabic and English, listing out-of-stock perfumes first. On days when nothing is low, it sends nothing.

### Daily sales report (Telegram)
Run [`supabase/stats_dashboard.sql`](supabase/stats_dashboard.sql) again in Supabase → **SQL Editor**. It adds `report_sales_summary(from, to)`, which calculates the same numbers as the Stats page; only the Postgres connection can call it, not the browser. In n8n, choose **Import from File** and pick [`n8n/daily_sales_report.json`](n8n/daily_sales_report.json). Pick the same Postgres and Telegram credentials as for the low-stock alert, replace `OWNER_CHAT_ID`, then turn the workflow on. Every day at 21:30 Beirut time it sends the owner one message in Arabic and English. The message gives today's revenue, orders (bot and shop), perfumes sold, average order and top 3 best sellers, plus how many orders are still pending. On a day with no sales it says so.

### Owner admin bot (Telegram)
The owner gets a **separate** Telegram bot for managing the shop, so the customer bot is not touched. Telegram allows one workflow per bot. Create the bot with **@BotFather** (`/newbot`) and add its token in n8n as a new Telegram credential. Run [`supabase/owner_admin.sql`](supabase/owner_admin.sql) once in Supabase → **SQL Editor**, after `low_stock_alert.sql`. It adds `owner_command()`, which only the Postgres connection can call. In n8n, import [`n8n/owner_admin_bot.json`](n8n/owner_admin_bot.json). Pick the owner bot's credential in **Owner bot message** and **Reply to owner**, and the Postgres credential in **Run command**. In **Parse command**, replace `OWNER_CHAT_ID` with the owner's chat ID; messages from any other chat are ignored. Then turn the workflow on.

The owner can write in English or Arabic:

| Command | Does |
|---|---|
| `add 5 sauvage` / `اضف 5 sauvage` | adds stock |
| `remove 2 asad` / `نقص 2 asad` | takes stock off (never below 0) |
| `price asad 40` / `سعر asad 40` | sets the price |
| `stock sauvage` / `مخزون sauvage` | shows stock and price |
| `low` / `منخفض` | lists low-stock perfumes |
| `help` | lists the commands |

Names can have typos and can include the size (`sauvage 100`). If a name matches more than one perfume, nothing changes; the bot lists them and the owner replies with the list number (`1`, `2`, …). If the name only matched through a typo, the bot asks "Did you mean …?" and the owner replies `yes` / `نعم`. The bot remembers the waiting command for 10 minutes, and any other message cancels it. `#id` (the number shown after each perfume) also works, e.g. `add 5 #12`. `remove` is for corrections; a sale made in the shop should still be recorded with **Sell in shop**, so it shows in Orders and Stats.

### Review follow-up (Telegram)
Run [`supabase/review_followup.sql`](supabase/review_followup.sql) once in Supabase → **SQL Editor**. It adds two columns to `orders` (`review_followup_at`, `review_followup_status`) and two functions that only the Postgres connection can call. In n8n, import [`n8n/review_followup.json`](n8n/review_followup.json). Pick the Postgres credential in **Customers to ask** and **Mark as asked**, and the **customer** bot's Telegram credential in **Send on Telegram**. The message has to come from the bot the customer talked to, not the owner bot. Then turn the workflow on.

Every day at 12:00 Beirut time, it messages customers whose bot order was marked Delivered 3 to 10 days ago. The message is in Arabic and English and asks how they like the perfume they bought; their reply goes to the customer bot as usual. Each order is asked once, and a customer with several orders gets one message. Shop sales are skipped. Orders delivered more than 10 days ago are skipped, so old orders don't get a message the first time it runs. If Telegram can't deliver the message, the order is marked `failed` and not tried again. That happens when the customer uses WhatsApp or has blocked the bot. WhatsApp customers can't be messaged this way: after 24 hours WhatsApp only allows Meta-approved template messages.

## 4. Run locally

```bash
npm run dev       # start the dev server (http://localhost:5173)
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

To test on your phone on the same Wi-Fi network, run `npm run dev -- --host` and open the "Network" URL it prints.

## 5. Deploy to Vercel

1. Push this project to a GitHub repository (make sure `.env.local` is **not** committed).
2. In Vercel, click **Add New → Project** and import the repo.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. In **Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SHOP_NAME` (optional, default "Maison Oud"): set a different name for each client deployment
5. Deploy. If you add or change environment variables later, redeploy so the new values are built into the app.
6. In Supabase → **Authentication → URL Configuration**, set **Site URL** to your Vercel URL (for example `https://ai-perfume-store.vercel.app`).

## 6. How stock works

- Stock is **never** updated directly. The −1 / +1 buttons and the **Stock…** dialog all call the `admin_add_stock` database function, so they can't conflict with orders the bot is placing at the same moment.
- After each change, the dashboard shows the stock value **returned by the database**.
- In the edit form, stock is read-only. Initial stock can be set only when you add a new perfume.
- Perfumes are never deleted. Turn **Active** off to hide a perfume from the bot. Hidden perfumes appear in the list only when **Show hidden** is on.

## 7. Project structure

```
src/
  main.jsx, App.jsx          // auth state → Login | NotAdmin | Products
  index.css                  // Tailwind + brand colour tokens (@theme) + fonts
  i18n.js                    // en/ar dictionaries, LanguageProvider, useT()
  lib/supabase.js            // Supabase client, column list, error mapping
  lib/productStatus.js       // out / low / in stock rule
  hooks/useAuth.js           // session + admin check
  hooks/useProducts.js       // load, insert, update, addStock
  components/                // Header, ProductCard, ProductTable, modals, Toast…
  pages/                     // Login, Products, NotAdmin
```

To change the brand colours, edit the `@theme` block in `src/index.css`.
