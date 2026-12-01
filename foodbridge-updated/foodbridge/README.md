# FoodBridge (খাদ্যসেতু)

A surplus food redistribution platform for Bangladesh. Community centers, restaurants and families post leftover food; verified organizations and volunteers nearby are alerted and deliver it while it is still safe to eat.

Built with the MERN stack: **MongoDB, Express, React, Node.js**, styled with Tailwind CSS, and deployable to **Vercel** as a single project.

---

## Features

| Area | What it does |
|---|---|
| Accounts | Phone number sign-up for donors, organizations and volunteers. Organizations and volunteers are verified by an admin. Hotline operators can post on behalf of callers. |
| Sharing food | Category, servings, photos (optional), cooking time and a food safety checklist. Cooked food is capped at a 4-hour safe window and expires automatically. |
| Freshness bar | Every listing shows how much of its safe window remains, turning from green to turmeric to red. |
| Smart matching | When food is posted, nearby verified partners and volunteers are ranked by distance, capacity fit and reliability, and the top 5 are notified. The search widens from 3 km to 8 km to 15 km if nobody is found. |
| Map discovery | Browse food on a map or list, filtered by distance and category. Exact addresses are hidden until a claim. |
| Pickup verification | The collector shows a 6-digit code; the donor types it in to confirm handover. Claims are atomic, so two organizations can never claim the same food. |
| Events | Weddings, milads and iftar parties are registered in advance; volunteers sign up; the host posts the food with one tap when the event ends. |
| Hunger hotspots | Volunteers map stations, terminals, slums and shelters. Places that have gone longest without food are highlighted. |
| Volunteer ID | A printable digital ID card with a QR code that opens a public verification page. |
| Transport costs | Volunteers log rickshaw or CNG costs after a delivery; admins approve or reject them. |
| Impact | Meals delivered, estimated kg saved, 14-day chart and district breakdown. |
| Bangla and English | The whole interface switches language with one tap (Bangla is the default). |

---

## 1. Run it on your computer

### What you need

- **Node.js 22** (or 20.6+). Check with `node -v`. Download from https://nodejs.org
- A free **MongoDB Atlas** database (steps below). The app uses geospatial queries, so Atlas or a local MongoDB 6+ both work.

### Step 1: Create the database (5 minutes)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster.
2. **Database Access** > Add a database user with a username and password.
3. **Network Access** > Add IP Address > **Allow access from anywhere** (`0.0.0.0/0`). Vercel needs this.
4. **Database** > Connect > Drivers > copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
5. Add the database name `foodbridge` after `.net/`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/foodbridge?retryWrites=true&w=majority`

### Step 2: Install and configure

```bash
cd foodbridge
npm run setup                 # installs server and client packages
cp .env.example .env          # on Windows: copy .env.example .env
```

Open `.env` and set:

```
MONGODB_URI=<your connection string from step 1>
JWT_SECRET=<a long random string>
```

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Step 3: Add demo data (optional but recommended)

```bash
npm run seed
```

This **erases** existing FoodBridge data and creates demo accounts, food around Dhaka, hotspots, an upcoming wedding and two weeks of delivery history. Every account uses the password **`password123`**:

| Role | Phone |
|---|---|
| Admin | 01700000000 |
| Hotline operator | 01700000001 |
| Donor (community center) | 01711000001 |
| Donor (restaurant) | 01711000002 |
| Organization (Hope Food Bank) | 01811000001 |
| Volunteer (Tanvir) | 01911000001 |
| Pending volunteer (to test verification) | 01911000003 |

### Step 4: Start

```bash
npm run dev
```

- Website: http://localhost:5173
- API: http://localhost:5000/api/health

The React dev server forwards every `/api` request to Express, so there is nothing else to configure.

### Run the tests

```bash
npm test
```

Unit tests cover the donation state machine, the food safety time cap and the matching score.

---

## 2. Deploy to Vercel

The whole app (React site and Express API) deploys as **one Vercel project**. The React build is served as static files and the API runs as a serverless function under `/api`.

### Option A: from GitHub (recommended)

1. Push the `foodbridge` folder to a GitHub repository. `.env` is ignored by git, so secrets stay private.
2. Go to https://vercel.com/new and import the repository.
3. Leave **Framework Preset** as **Other** and the **Root Directory** as the repository root. Build settings come from `vercel.json`.
4. Under **Environment Variables**, add:
   - `MONGODB_URI`: your Atlas connection string
   - `JWT_SECRET`: your random secret
   - (optional) `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` for photos
5. Click **Deploy**. When it finishes, open `https://<your-project>.vercel.app/api/health`; it should show `{"ok":true}`.
6. Seed the production database from your computer (it uses the same `MONGODB_URI`): `npm run seed`.

Every push to GitHub redeploys automatically.

### Option B: from the command line

```bash
npm i -g vercel
vercel login
vercel                      # first deploy, answer the prompts with the defaults
vercel env add MONGODB_URI
vercel env add JWT_SECRET
vercel --prod
```

### Optional: photo uploads

1. Create a free account at https://cloudinary.com
2. **Settings > Upload > Add upload preset**, set **Signing mode** to **Unsigned**, save.
3. Set `VITE_CLOUDINARY_CLOUD_NAME` (shown on your dashboard) and `VITE_CLOUDINARY_UPLOAD_PRESET` (the preset name):
   - locally, in `client/.env` (copy `client/.env.example`)
   - on Vercel, as environment variables, then redeploy

Without these, the photo field is simply hidden.

---

## 3. How it works

### Architecture

```
Browser (React + Vite + Tailwind)
   │  fetch /api/...
   ▼
Express API (Vercel serverless function: api/index.js → server/app.js)
   ├── routes/        HTTP endpoints, validated with zod
   ├── middleware/    JWT auth, role and verification checks
   ├── services/      lifecycle (state machine), matching, notifications
   └── models/        Mongoose schemas with 2dsphere geo indexes
   ▼
MongoDB Atlas
```

**Design decisions for serverless hosting**

- Vercel functions cannot hold WebSocket connections or run cron jobs. Notifications are therefore stored in MongoDB and the browser polls every 30 seconds, and food expiry is enforced on every read (`expireStale()`), which is exact rather than periodic.
- The MongoDB connection is cached between invocations (`server/db.js`).
- Claims use conditional atomic updates (`findOneAndUpdate` with the expected status), so two people cannot take the same donation.

### Donation lifecycle

```
available ─► claimed ─► assigned ─► picked_up ─► delivered
    │           │           │
    └───────► cancelled / expired
```

A volunteer may take available food directly (`available ─► assigned`), and claims can be released. Transitions are enforced in `server/services/lifecycle.js`.

### Matching score

```
score = 0.50 × proximity + 0.25 × capacityFit + 0.25 × reliability

proximity   = 1 − distance / searchRadius
capacityFit = min(capacity, servings) / max(capacity, servings)
reliability = completed / accepted   (0.8 for newcomers)
```

See `server/services/matching.js`.

### Privacy

People not involved in a donation see its location rounded to about 1 km and no street details or phone numbers. Pickup codes are visible only to the collector.

---

## 4. Project structure

```
foodbridge/
├── api/index.js                 Vercel serverless entry
├── server/
│   ├── app.js                   Express app, routes, error handling
│   ├── local.js                 Local server (npm run dev)
│   ├── db.js                    Cached MongoDB connection
│   ├── seed.js                  Demo data
│   ├── models/                  User, Donation, Event, Hotspot, Notification, Expense
│   ├── routes/                  auth, users, donations, events, hotspots, notifications,
│   │                            stats, expenses, admin, public
│   ├── services/                lifecycle, matching, donations, notify
│   ├── middleware/auth.js       JWT and role guards
│   ├── utils/                   validation schemas, HTTP helpers, geo helpers
│   └── tests/                   node:test unit tests
├── client/
│   ├── index.html
│   ├── vite.config.js           Dev proxy /api → :5000
│   └── src/
│       ├── main.jsx             Routes and providers
│       ├── index.css            Design tokens (Tailwind v4 @theme)
│       ├── lib/                 api client, auth, i18n, constants, hooks
│       ├── components/          Layout, Map, FreshnessBar, DonationRow, forms
│       └── pages/               Home, Browse, DonationDetail, NewDonation, Dashboard,
│                                Events, Hotspots, Impact, Profile, IdCard, Verify, Admin
├── vercel.json
├── .env.example
└── package.json
```

---

## 5. API reference

All endpoints are under `/api`. Authenticated routes need `Authorization: Bearer <token>`.

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | /auth/register | anyone | Create account (donor, partner, volunteer) |
| POST | /auth/login | anyone | Sign in with phone and password |
| GET | /auth/me | signed in | Current user |
| PATCH | /users/me | signed in | Update profile, address, location |
| GET | /donations | anyone | Browse (`lat`, `lng`, `radius`, `category`, `status`) |
| GET | /donations/mine | signed in | Your donations, claims or deliveries |
| POST | /donations | donor, operator | Post food (triggers matching) |
| GET | /donations/:id | anyone | Details (privacy-filtered) |
| POST | /donations/:id/claim | verified partner | Claim food |
| POST | /donations/:id/accept | verified volunteer | Take a delivery |
| POST | /donations/:id/release | collector | Give it back |
| POST | /donations/:id/pickup | donor | Confirm with 6-digit code |
| POST | /donations/:id/deliver | collector | Mark delivered |
| POST | /donations/:id/cancel | donor | Cancel |
| GET, POST | /events | signed in / donor | List or register events |
| POST | /events/:id/join | verified volunteer | Sign up or leave |
| POST | /events/:id/convert | host | Post the event's food |
| GET, POST | /hotspots | anyone / verified | List or add hotspots |
| GET | /notifications | signed in | Latest 30 and unread count |
| GET | /stats/impact | anyone | Platform impact |
| GET | /stats/me | signed in | Personal numbers |
| POST | /expenses | collector | Log transport cost |
| GET, PATCH | /expenses | admin | Review transport costs |
| GET, PATCH | /admin/users | admin | Verify or suspend accounts |
| GET | /public/volunteers/:id | anyone | Volunteer ID check page data |

---

## 6. Troubleshooting

| Problem | Fix |
|---|---|
| `MONGODB_URI is not set` | Create `.env` in the project root (not inside `client/`). |
| `MongoServerSelectionError` | In Atlas, Network Access must allow your IP, or `0.0.0.0/0` for Vercel. Check the password in the URI. |
| Login works locally but not on Vercel | Add `MONGODB_URI` and `JWT_SECRET` in Vercel > Settings > Environment Variables, then redeploy. |
| `$geoNear requires a 2dsphere index` | Run `npm run seed` once, or restart the API so Mongoose builds indexes. |
| Map is grey | The map tiles come from OpenStreetMap; check your internet connection. |
| Port 5000 is busy (common on macOS) | Set `PORT=5001` in `.env` and change the proxy target in `client/vite.config.js`. |
| Want English as the default language | In `client/src/lib/i18n.jsx`, change `?? 'bn'` to `?? 'en'`. |

---

## 7. Future work

SMS OTP login through a Bangladeshi SMS gateway, bKash or SSLCommerz donations to the transport fund, Ramadan and Kurbani modes, ratings between donors and collectors, and an installable PWA.
