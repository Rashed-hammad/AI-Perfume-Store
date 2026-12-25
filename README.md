# Maison Oud – Owner Dashboard and automations

Everything around the Maison Oud AI sales agent, a WhatsApp/Telegram bot that sells perfumes for a shop in Lebanon:

- **Owner dashboard:** a small, mobile-first web app in Arabic (right-to-left, default) and English. It has four pages:
  - **Products:** list, search and filters, stock changes, add or edit a perfume, and **Sell in shop** to record a sale made in the shop.
  - **Orders:** bot orders and shop sales; change an order's status, or cancel it.
  - **Stats:** sales figures for a chosen period.
  - **Settings:** the shop info the bot gives customers, and the delivery fee.
- **Database functions** (`supabase/`): SQL files that the dashboard, the bot and the automations use.
- **n8n workflows** (`n8n/`): Telegram automations for the owner, and a follow-up message for customers.
- **Bot instructions** (`n8n/agent_prompt_discovery.md`): gift suggestions, comparisons and perfume questions for the customer agent.

Stack: Vite + React (JavaScript), Tailwind CSS v4, Supabase (`@supabase/supabase-js` v2), n8n.

[`SPEC.md`](SPEC.md) is the original build spec for the dashboard's first version (login and Products). This README describes the project as it is now.

---

## 1. Requirements

- Node.js 20 or newer
- The existing Supabase project, which already has the `products`, `orders`, `order_items`, `customers`, `store_settings` and `admin_users` tables and the `admin_add_stock` function. The dashboard app itself never changes the database schema. The SQL files in `supabase/` add functions, and a few columns where noted. Each one is run by hand in Supabase → **SQL Editor** and is safe to run again.
- For the automations: n8n, with a Postgres credential for Supabase (Session pooler) and a Telegram credential for each bot.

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

## 4. Dashboard pages

Run these SQL files once each, in this order: `orders_dashboard.sql`, `stats_dashboard.sql`, `settings_dashboard.sql`, `shop_sales.sql`. Then run `orders_dashboard.sql` and `stats_dashboard.sql` once more, so they know about shop sales.

### Orders page

Run [`supabase/orders_dashboard.sql`](supabase/orders_dashboard.sql) once in Supabase → **SQL Editor**. It allows the `shipped` and `delivered` statuses and adds two admin-only functions: `admin_list_orders` and `admin_set_order_status`. The owner can move an order between Pending, Shipped and Delivered. The owner can also cancel a Pending or Shipped order. Cancelling puts its items back in stock and can't be undone. Delivered orders can't be cancelled, and cancelled orders can't be changed.

### Stats page

Run [`supabase/stats_dashboard.sql`](supabase/stats_dashboard.sql) once in Supabase → **SQL Editor**. It adds the admin-only `admin_sales_summary(from, to)` function, which only reads data. The Stats page shows revenue, order count, average order, perfumes sold, orders by status and the top 5 best sellers, for today, the last 7 or 30 days, or all time. Cancelled orders are left out of revenue and best sellers.

### Settings page

Run [`supabase/settings_dashboard.sql`](supabase/settings_dashboard.sql) once in Supabase → **SQL Editor**. The owner can then change the delivery fee and the store info the bot gives customers: address, hours, phone, payment methods, delivery time, return policy and so on. A new delivery fee applies only to new orders. The currency can't be changed here.

### Shop sales

Run [`supabase/shop_sales.sql`](supabase/shop_sales.sql) once in Supabase → **SQL Editor**, then run `orders_dashboard.sql` and `stats_dashboard.sql` again so they know about shop sales. The **Sell in shop** button on the Products page records a sale made in the shop. Its price is filled in from the product and can be changed for a discount. The sale lowers stock and appears in Orders (as a **Shop sale**) and in Stats. It is saved as an order with `channel = 'shop'`, and bot orders have `channel = 'bot'`. If the owner records a sale by mistake, they can cancel it from Orders, which puts the stock back.

## 5. Customer bot

### Product search
[`supabase/search_products_v2.sql`](supabase/search_products_v2.sql) replaces the bot's `search_products()` tool. It keeps the same inputs and outputs, so the n8n tool keeps working. Each word is matched on its own against name, brand, notes, scent family and season. Typos in notes are tolerated, and in-stock perfumes come first.

### Gift suggestions, comparisons, perfume questions
[`n8n/agent_prompt_discovery.md`](n8n/agent_prompt_discovery.md) is added to the end of the customer agent's **System Message** in n8n. It covers gift suggestions by recipient and budget, comparing two or three perfumes, and short answers to perfume questions such as EDP vs EDT, making perfume last longer, and storage. It uses only the existing `search_products` tool. If you change the prompt in n8n, update this file as well, because it is the only copy in the repo.

### Demo shop
[`supabase/demo_store_settings.sql`](supabase/demo_store_settings.sql) fills the shop settings with the fictional "Maison Oud" demo details. The phone number and Instagram handle are placeholders. It changes only the `store_settings` row. Products, stock and orders are not touched.

## 6. Telegram automations (n8n)

Each automation has one SQL file and one n8n workflow. Run the SQL file in Supabase. Then in n8n, choose **Import from File**, pick the workflow, choose the credentials, and turn the workflow on. The SQL functions can only be called through n8n's Postgres connection, not from the browser or the public API.

| Automation | When | Sent to | Files |
|---|---|---|---|
| Low-stock alert | daily 09:00 | owner | `low_stock_alert.sql`, `low_stock_alert.json` |
| Daily sales report | daily 21:30 | owner | `stats_dashboard.sql`, `daily_sales_report.json` |
| Owner admin bot | when the owner sends a message | owner (separate bot) | `owner_admin.sql`, `owner_admin_bot.json` |
| Review follow-up | daily 12:00 | customers | `review_followup.sql`, `review_followup.json` |

All times are Beirut time. The owner's workflows contain the placeholder `OWNER_CHAT_ID`: replace it with the owner's Telegram chat ID, which you can get from **@userinfobot**.

### Low-stock alert
Run [`supabase/low_stock_alert.sql`](supabase/low_stock_alert.sql) once in Supabase → **SQL Editor**. It adds `low_stock_report()`, which lists active perfumes whose stock is at or below their low-stock threshold. Only the database's Postgres connection can call it, not the browser. Then, in n8n, choose **Import from File** and pick [`n8n/low_stock_alert.json`](n8n/low_stock_alert.json). In **Low-stock perfumes**, pick the Supabase Postgres credential. In **Telegram owner**, pick the bot's Telegram credential and replace `OWNER_CHAT_ID` with the owner's chat ID. Then turn the workflow on. Every day at 09:00 Beirut time it sends the owner one message in Arabic and English, listing out-of-stock perfumes first. On days when nothing is low, it sends nothing.

### Daily sales report
Uses `report_sales_summary(from, to)` from [`supabase/stats_dashboard.sql`](supabase/stats_dashboard.sql) (run it again if you ran an older copy). It calculates the same numbers as the Stats page. Only the Postgres connection can call it, not the browser. In n8n, choose **Import from File** and pick [`n8n/daily_sales_report.json`](n8n/daily_sales_report.json). Pick the same Postgres and Telegram credentials as for the low-stock alert, replace `OWNER_CHAT_ID`, then turn the workflow on. Every day at 21:30 Beirut time it sends the owner one message in Arabic and English. The message gives today's revenue, orders (bot and shop), perfumes sold, average order and top 3 best sellers, plus how many orders are still pending. On a day with no sales it says so.

### Owner admin bot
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

### Review follow-up
Run [`supabase/review_followup.sql`](supabase/review_followup.sql) once in Supabase → **SQL Editor**. It adds two columns to `orders` (`review_followup_at`, `review_followup_status`) and two functions that only the Postgres connection can call. In n8n, import [`n8n/review_followup.json`](n8n/review_followup.json). Pick the Postgres credential in **Customers to ask** and **Mark as asked**, and the **customer** bot's Telegram credential in **Send on Telegram**. The message has to come from the bot the customer talked to, not the owner bot. Then turn the workflow on.

Every day at 12:00 Beirut time, it messages customers whose bot order was marked Delivered 3 to 10 days ago. The message is in Arabic and English and asks how they like the perfume they bought; their reply goes to the customer bot as usual. Each order is asked once, and a customer with several orders gets one message. Shop sales are skipped. Orders delivered more than 10 days ago are skipped, so old orders don't get a message the first time it runs. If Telegram can't deliver the message, the order is marked `failed` and not tried again. That happens when the customer uses WhatsApp or has blocked the bot. WhatsApp customers can't be messaged this way: after 24 hours WhatsApp only allows Meta-approved template messages.

## 7. Run locally

```bash
npm run dev       # start the dev server (http://localhost:5173)
npm run build     # production build into dist/
npm run preview   # serve the production build locally
```

To test on your phone on the same Wi-Fi network, run `npm run dev -- --host` and open the "Network" URL it prints.

## 8. Deploy to Vercel

1. Push this project to a GitHub repository (make sure `.env.local` is **not** committed).
2. In Vercel, click **Add New → Project** and import the repo.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. In **Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_SHOP_NAME` (optional, default "Maison Oud"): set a different name for each client deployment
5. Deploy. If you add or change environment variables later, redeploy so the new values are built into the app.
6. In Supabase → **Authentication → URL Configuration**, set **Site URL** to your Vercel URL (for example `https://ai-perfume-store.vercel.app`).

## 9. How stock works

- The dashboard never updates stock directly. The −1 / +1 buttons and the **Stock…** dialog all call the `admin_add_stock` database function, so they can't conflict with orders the bot is placing at the same moment.
- The owner admin bot changes stock through `owner_command()`. It locks the perfume's row while changing it, for the same reason.
- Orders lower stock: bot orders do it in the bot's `create_order()`, and shop sales in `admin_record_shop_sale()`. Cancelling an order puts its stock back.
- After each change, the dashboard shows the stock value **returned by the database**.
- In the edit form, stock is read-only. Initial stock can be set only when you add a new perfume.
- Perfumes are never deleted. Turn **Active** off to hide a perfume from the bot. Hidden perfumes appear in the list only when **Show hidden** is on.

## 10. Project structure

```
src/
  main.jsx, App.jsx          // auth state → Login | NotAdmin | Products / Orders / Stats / Settings
  index.css                  // Tailwind + brand colour tokens (@theme) + fonts
  i18n.js                    // en/ar dictionaries, LanguageProvider, useT(), SHOP_NAME
  lib/                       // Supabase client, stock status, order and shop-sale helpers
  hooks/                     // useAuth, useProducts, useOrders, useStats, useSettings
  components/                // Header, ProductCard, ProductTable, OrderCard, modals, Toast…
  pages/                     // Login, NotAdmin, Products, Orders, Stats, Settings
supabase/                    // SQL to run in Supabase → SQL Editor (see sections 4–6)
n8n/                         // n8n workflows to import, and the customer agent prompt addition
```

To change the brand colours, edit the `@theme` block in `src/index.css`.
