# Putting KV Footwear online

Easiest path: **one service** (Render, Railway, etc.) that runs the API *and* serves the React site, plus a free **MongoDB Atlas** database.

## 0. Put the project on GitHub (so the host can download it)
```bash
cd kv-footwear
git init
git add .
git commit -m "KV Footwear"
```
Create an empty repository on github.com (private is fine), then:
```bash
git remote add origin https://github.com/YOUR-NAME/kv-footwear.git
git branch -M main
git push -u origin main
```
Check on GitHub that **no `.env` file** was uploaded (only `.env.example`). Your secrets must never be in GitHub.

## 1. Database – MongoDB Atlas (free)
1. Create a free cluster at mongodb.com/atlas → *Database Access*: add a user + password → *Network Access*: allow `0.0.0.0/0`.
2. *Connect → Drivers* → copy the connection string and add the database name:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/kv-footwear`
   If the password has special characters (`@ : / # ? %`), replace each with its code (`@`→`%40`, `#`→`%23`, `/`→`%2F`, `:`→`%3A`) – or simply create a password with only letters and numbers.

## 2. Load the shop data **once, from your own computer**
Use the Atlas string just for this one run (PowerShell; nothing is saved to `.env`):
```powershell
cd server
$env:MONGO_URI="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/kv-footwear"
npm run seed                                   # 11 categories + 51 products (wipes products – only do this once)
npm run create-admin -- you@yourshop.com "A-Strong-Password-123"
```
Then disable the sample customer `demo@kvfootwear.com` in Admin → Customers. (If you already have your own products in Atlas, skip `seed` and just run `create-admin`; `npm run seed:more` adds only the ₹500+ range.)
`npm run seed` refuses to run when `NODE_ENV=production` unless you add `--force`, so it cannot wipe a live shop by accident.

## 3. Deploy on Render (single service)
Push the project to GitHub, then *New → Web Service* → pick the repo:

| Setting | Value |
|---|---|
| Build command | `npm run build` (installs everything and builds the website – it works even though Render sets `NODE_ENV=production`) |
| Start command | `npm start` |
| Health check path | `/api/health` |

Environment variables:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | your Atlas string |
| `JWT_SECRET` | a long random string (**32+ characters**, the server refuses to start otherwise) |
| `SERVE_CLIENT` | `true` |
| `CLIENT_URL` | your site address, e.g. `https://kv-footwear.onrender.com` |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Razorpay keys (test keys first) – optional until you want online payment |
| `RAZORPAY_WEBHOOK_SECRET` | see step 4 |
| `FREE_SHIPPING_ABOVE`, `SHIPPING_FEE` | `1999`, `99` (change if you like) |

Open the URL: the shop is at `/`, the admin at `/admin`. The first build takes a few minutes.
If the free instance runs out of memory while building (the log says *JavaScript heap out of memory* / *Killed*), use the split option below: Vercel and Netlify have bigger build machines.

*Split hosting instead?* Deploy `client/` to Vercel/Netlify (set `VITE_API_URL=https://YOUR-API/api` at build time; `vercel.json` and `_redirects` already handle page refreshes) and `server/` as an API-only service (`SERVE_CLIENT=false`, `CLIENT_URL=https://your-frontend`).

## 4. Online payments (Razorpay)
0. **Switch it on:** without keys the checkout shows *Online Payment* greyed out ("Temporarily unavailable") and the admin dashboard shows an "Online payment is OFF" notice. Add `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` (see `server/.env.example` for where to find them) and restart. The backend prints `Online payment (Razorpay): ENABLED in TEST mode`, the checkout shows a *Test mode* badge, and the dashboard turns green.
1. Test mode first: put the test key id/secret in the variables above and try a payment with Razorpay's test cards/UPI.
2. **Add the webhook** (important): Razorpay Dashboard → *Webhooks → Add* → URL `https://YOUR-SITE/api/orders/razorpay-webhook`, events `payment.captured` and `order.paid`, choose a secret and put the same value in `RAZORPAY_WEBHOOK_SECRET`.
   It confirms orders even if the customer closes the tab right after paying. If a payment ever arrives *after* an order expired (15 minutes), the order history says **"refund required"** – refund it from the Razorpay dashboard.
3. Going live: switch to live keys and a live webhook secret.

## 5. Things to know before real customers arrive
- **Uploaded product images:** most free hosts wipe the disk on every restart/deploy, so photos uploaded in *Admin → Products* disappear. Either paste **image URLs** in that form (hosted anywhere), attach a persistent disk mounted at `server/uploads`, or move uploads to a service like Cloudinary (not built in yet).
- **Free instances sleep** after inactivity, so the first visit can take ~30 s. A paid instance avoids that.
- **Change the seeded passwords.** Use `npm run create-admin` with a strong `ADMIN_PASSWORD`; the demo customer `demo@kvfootwear.com` should be deleted or disabled (Admin → Customers).
- Replace the sample Privacy / Terms text, the store address and phone number on the Contact page, and the placeholder photos.
- Back up the Atlas database (Atlas has scheduled backups on paid tiers; you can also export manually).
- The 3D shoe model is CC BY 4.0 (credit is in the footer) – keep that credit, or replace the model with your own.
