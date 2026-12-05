# KV Footwear

Premium 3D-animated MERN e-commerce platform for men's and women's footwear.

## Build status
- [x] **Phase 1 – Backend API** (`/server`)
- [x] **Phase 2 – Frontend** (`/client`): React + Vite, Tailwind, Framer Motion, React Three Fiber
- [x] **Phase 3 – Admin dashboard** (`/admin` in the client)

> **Going live?** See [DEPLOYMENT.md](DEPLOYMENT.md).

## Run the frontend
```bash
cd client
npm install
npm run dev               # http://localhost:5173
```
`client/.env` holds `VITE_API_URL` (default `http://localhost:4000/api`). Set it to match the port your backend prints.
In `server/.env`, `CLIENT_URL` must contain the address Vite prints (default `http://localhost:5173`), otherwise the browser blocks API calls (CORS).

## Run the backend
Requires Node 18+ and MongoDB (local, or a free Atlas cluster).

```bash
cd server
npm install
cp .env.example .env      # then edit MONGO_URI, JWT_SECRET, Razorpay test keys
npm run seed              # categories, 51 products (from ₹500), admin + demo customer
npm run seed:more         # ONLY adds the budget range (₹500+) to an existing shop – never deletes, safe to run twice
npm run dev               # http://localhost:5000
```

Seeded logins: `admin@kvfootwear.com / Admin@12345` (admin) and `demo@kvfootwear.com / Demo@12345` (customer).
Check it is alive: `GET http://localhost:5000/api/health`

## API overview
| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `/login`, `/logout`, `/admin/login` · `GET /api/auth/me` · `PUT /api/auth/profile` |
| Catalog | `GET /api/products` (filters: `gender, category, shoeType, brand, color, size, minPrice, maxPrice, q, sort=price_asc\|price_desc\|popularity\|rating\|newest, page, limit`) · `GET /api/products/filters` · `GET /api/products/:idOrSlug` · `POST /api/products/:id/reviews` · `GET /api/categories` |
| Cart (auth) | `GET/POST/DELETE /api/cart` · `PUT/DELETE /api/cart/:itemId` |
| Wishlist (auth) | `GET/POST /api/wishlist` · `DELETE /api/wishlist/:productId` · `POST /api/wishlist/:productId/move-to-cart` |
| Orders (auth) | `POST /api/orders` (COD or RAZORPAY; send `items` for Buy Now, omit to use cart) · `POST /api/orders/verify-payment` · `POST /api/orders/:orderId/payment-failed` · `POST /api/orders/:orderId/cancel` · `GET /api/orders/my` · `GET /api/orders/:id` |
| Contact | `POST /api/contact` |
| Admin | `GET /api/admin/stats, /inventory, /customers, /messages` · products CRUD + `PATCH /products/:id/stock` · categories CRUD · `GET /orders`, `PATCH /orders/:id/status` |

## How stock stays correct
- Stock is only ever changed on the server, using guarded atomic updates (`availableQty >= requested`), so concurrent buyers cannot oversell.
- Prices and totals are recalculated from the database at checkout; client values are ignored.
- Cancelling an order (customer, admin, failed payment or 15-minute payment timeout) returns stock exactly once.
- Each product exposes `stockStatus` and `stockMessage` ("Hurry! Only 2 pairs left.", "Sorry! This product is currently Out of Stock.", "Back in Stock – Shop Now!").

## 3D home page
One fixed WebGL canvas sits behind the page content (`client/src/animations/HeroScene.jsx`):

- **Crystal world:** ~58 floating faceted crystals + 5 crystal clusters that drift, spin and slide at different speeds as you scroll (parallax depth). A warm light follows the cursor so facets glint.
- **Hero shoe:** wrapped in gold particles with small crystals orbiting it. As you scroll it comes down the page and docks in each section, then **shatters into crystal shards and re-forms as a different colourway** (caramel → black & gold → cream → burgundy). Over the collections and product grid it stays hidden so it never covers cards.
- **Where it docks** is set per section with an invisible `<StageLane side="left|right|center|hide" variant={0..3} />` (`components/home/StageLane.jsx`).
- Model: `client/public/models/shoe.glb` ("MaterialsVariantsShoe" by Wayfair, **CC BY 4.0**; credit shown in the footer). Its colourways are re-tinted to the KV palette at load time (`RealisticShoe.jsx`). To use your own shoe, replace the file.
- Performance: fewer crystals on phones, capped pixel ratio, three.js loaded only on the home page.

### Crystal particles on the other pages
Every public page except Home gets a lightweight crystal-particle background (`client/src/animations/CrystalDust.jsx`, mounted from `components/layout/Layout.jsx`): small gold/amber crystals drift upward, spin, parallax with scroll and react to the cursor. **About** uses the richer preset (more and bigger crystals + gold sparkles); all other pages use the subtle preset. It loads after the page is interactive, is skipped when the visitor prefers reduced motion, and the admin area does not use it. Tune `PRESETS` at the top of `CrystalDust.jsx` (count, size, opacity).

### Adding categories later (nothing breaks)
Add a category in **Admin → Categories**, then add products to it in **Admin → Products**. As soon as it has at least one *visible* product it appears automatically:
- as a button on the big **Men / Women cards** on the home page, and
- in the category row at the top of the **Men / Women** pages.

Every category has its own link, e.g. `/men?category=men-loafers` (the slug is `<gender>-<name>`). These links work on refresh, in bookmarks and after deployment (the server / `_redirects` / `vercel.json` send every page address to the app). Categories with no visible products are hidden from shoppers, so there are never empty or dead links. Existing categories, products and orders are not affected.

### Budget range (from ₹500)
`server/seedData.js` holds 26 extra products (13 men, 13 women: sandals, casuals, sneakers, sports, formals, flats, heels) with final prices from **₹500** to about ₹1,700. A fresh `npm run seed` includes them. On a shop that is already running, use `npm run seed:more`: it adds only the products that are missing (matched by name + collection) and never deletes or changes anything else. Edit or remove any of them later in Admin → Products.

### Orders page (many orders)
Admin → **Orders** is built for busy days:
- **Sort** by newest / oldest / highest / lowest amount, filter by **date range** (Today, Last 7 days, Last 30 days or exact dates) and search by order ID. Status tabs show how many orders each status has. Show 20, 50 or 100 per page.
- **Change one order:** use the status dropdown in that row. Only that order is updated (Delivered asks for confirmation because it is final). *View* opens the full order with customer details, history and Cancel.
- **Change many orders:** tick the checkboxes (or the header box for the whole page), choose a status in the bar that appears, click *Apply to selected*. Only ticked orders change; orders that are already delivered / cancelled, or online orders whose payment hasn't arrived, are skipped automatically and listed.
- Safety rules: delivered and cancelled orders are final; unpaid online orders cannot be shipped; cancelling (which returns stock) is done one order at a time.

### Online payment status
The checkout asks the server whether online payment is switched on. No keys → the option is greyed out with a note and Cash on Delivery is used; keys present → it works and shows *Test mode* while you use `rzp_test_` keys. The admin dashboard shows the same status.

### Can't sign in to the admin? ("email or password incorrect")
That message means no admin with that email + password exists in the database your backend uses. Fix it in one command (run inside `server`, MongoDB running):
```bash
npm run create-admin -- you@yourshop.com "YourStrongPassword"
```
It creates the admin, or resets the password / promotes the account if the email already exists. It never touches products or orders. Then sign in at `/admin/login` with exactly that email and password. If you set `ADMIN_PASSWORD` in `.env` and it contains a `#`, wrap it in double quotes (`ADMIN_PASSWORD="My#Pass1"`) – an unquoted `#` cuts the password short; the command warns you about this.

## Admin dashboard
Open `http://localhost:5173/admin` (or the **Admin** link you bookmark) and sign in with the seeded admin (`admin@kvfootwear.com` / `Admin@12345` – change it in `server/.env` before seeding on a real deployment).

| Page | What it does |
|---|---|
| Dashboard (with calm 3D crystal particles in the background) | Total sales / orders / customers / products, low-stock and out-of-stock counts, 7-day sales chart, stock alerts, recent orders (auto-refreshes every 30 s) |
| Products | Add, edit, delete, hide/show; set price and discount price; upload up to 6 images (or paste URLs); sizes, colours, stock |
| Categories | Add, rename, hide, delete (blocked while a category has products) |
| Inventory | Edit available quantity and low-stock alert level per product, quick **+10**, filters for Low / Out of stock, alert banners |
| Orders | Filter by status, search by order ID, view customer details + items + payment + history, change status, cancel (stock is returned automatically) |
| Customers | Order count and spend per customer, disable / enable accounts |
| Messages | Contact-form enquiries with unread tracking |

Security: every `/api/admin/*` route requires a valid JWT **and** `role: "admin"` on the server; the `/admin` pages in the client are also guarded, but the API is what actually protects the data. Sales totals count only Cash-on-Delivery orders and paid online orders that are not cancelled.
