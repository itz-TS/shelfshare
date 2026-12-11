# ShelfShare

A small lending tracker for shared stuff: books, chargers, tools, sports gear. It's built for a hostel floor, a flat or a small team.

**Why:** in a shared space things get lent out casually ("take my drill, return it whenever") and then nobody remembers who has what. ShelfShare keeps a simple record: what's available, who has it, when it's due back, and what's overdue.

## Features

- **Accounts.** Register and log in with JWT. Passwords are hashed with bcrypt.
- **Items.** Add, edit and delete things you're willing to lend. Each has a category and condition.
- **Browse and search.** Search by title or description, filter by category, status or "only mine", with pagination. Filters live in the URL, so a filtered view can be bookmarked or shared.
- **Borrow and return.** Pick a return date (up to 30 days) and leave an optional note. Either the borrower or the owner can mark an item returned.
- **No double-borrowing.** The item is claimed with an atomic conditional update, so if two people click "Borrow" at once only one wins. The other gets a clear `409`.
- **Overdue tracking.** The dashboard shows counts and lists overdue loans from both sides (things you owe, things owed to you).
- **History.** Each item keeps its full loan history.
- **Validation everywhere.** Forms check input in the browser for quick feedback, and the API checks it again with zod and returns field-level errors.

## Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 19, React Router 7, Vite, plain CSS |
| Backend  | Node.js 22, Express 5 |
| Database | MongoDB with Mongoose 9 |
| Validation | zod |
| Auth     | JSON Web Tokens, bcryptjs |
| Security | helmet, CORS allow-list, rate limiting on auth routes, 100kb body limit |
| Testing  | Jest, Supertest and mongodb-memory-server (API); Vitest and Testing Library (UI) |
| CI       | GitHub Actions (lint, tests and build for both apps) |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages] --> AC[AuthContext]
    UI --> API[api/client.js<br/>fetch wrapper]
  end
  API -- "/api/* JSON + Bearer token" --> R
  subgraph Server [Express API]
    R[routes] --> MW[requireAuth<br/>validate zod]
    MW --> C[controllers]
    C --> M[Mongoose models]
    C -. throws ApiError .-> EH[errorHandler]
  end
  M --> DB[(MongoDB)]
```

```
shelfshare/
├── server/
│   ├── src/
│   │   ├── config/        env loading + DB connection
│   │   ├── models/        User, Item, Loan
│   │   ├── validators/    zod schemas for bodies, params, queries
│   │   ├── middleware/    auth, validate, errorHandler
│   │   ├── controllers/   auth, items, loans
│   │   ├── routes/
│   │   ├── app.js         builds the express app (used by tests too)
│   │   └── server.js      connects to Mongo and starts listening
│   ├── scripts/seed.js    demo data
│   └── tests/             API integration tests
└── client/
    └── src/
        ├── api/           fetch wrapper + endpoint functions
        ├── context/       AuthContext (user, login, logout)
        ├── components/
        ├── pages/
        ├── utils/
        └── test/
```

### Data model

- **User**: name, email (unique), password (hashed, never returned).
- **Item**: title, description, category, condition, owner → User, `status` (`available` or `borrowed`), `currentLoan` → Loan.
- **Loan**: item, borrower, owner, borrowedAt, dueDate, returnedAt (null while active), note. `isOverdue` is a virtual field, worked out from the dates rather than stored.

`Item.status` is denormalised on purpose. It lets the list page filter without a join, and it's the field the atomic "claim" runs on (`findOneAndUpdate({ _id, status: 'available' }, { status: 'borrowed' })`).

### API

All routes except register and login need `Authorization: Bearer <token>`. Errors always come back as `{ "error": { "message": "...", "details": [{ "field", "message" }] } }`.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/auth/register` | `{ name, email, password }` → `{ user, token }` |
| POST | `/api/auth/login` | `{ email, password }` → `{ user, token }` |
| GET | `/api/auth/me` | current user |
| GET | `/api/items` | `?search&category&status&mine=true&page&limit` |
| POST | `/api/items` | create (owner = caller) |
| GET | `/api/items/:id` | with owner + current loan |
| PATCH | `/api/items/:id` | owner only |
| DELETE | `/api/items/:id` | owner only, blocked while lent out |
| GET | `/api/items/:id/history` | all loans for the item |
| POST | `/api/items/:id/borrow` | `{ dueDate, note? }`. 409 if already borrowed, 400 if it's your own item |
| GET | `/api/loans` | `?role=borrower\|owner&active=true\|false` |
| POST | `/api/loans/:id/return` | borrower or owner only, 409 if already returned |
| GET | `/api/loans/stats` | dashboard counts + overdue list |

## Getting started

**Prerequisites**

- **Node.js 20 or newer**: check with `node -v`, download from https://nodejs.org.
- **MongoDB**, either of:
  - **Local:** install [MongoDB Community Server](https://www.mongodb.com/try/download/community) and start it. Your URI is `mongodb://127.0.0.1:27017/shelfshare`.
  - **Cloud (no install):** create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas), add a database user, allow your IP, and copy the `mongodb+srv://...` connection string.
  - **Docker:** `docker run -d -p 27017:27017 --name shelfshare-mongo mongo:7`

**Run it**

```bash
git clone https://github.com/itz-TS/shelfshare.git
cd shelfshare

# API
cd server
cp .env.example .env        # then edit MONGODB_URI and JWT_SECRET
npm install
npm run seed                # optional: demo users + items (wipes existing data)
npm run dev                 # http://localhost:5000

# in a second terminal: web app
cd client
npm install
npm run dev                 # http://localhost:5173
```

Vite proxies `/api` to `localhost:5000`, so there's no CORS setup in development.

Open **http://localhost:5173** in the browser.

Demo logins after seeding: `riya@demo.dev` / `demo1234` and `karan@demo.dev` / `demo1234`.

### Environment variables (`server/.env`)

| Var | Default | |
|---|---|---|
| `MONGODB_URI` | (required) | e.g. `mongodb://127.0.0.1:27017/shelfshare` |
| `JWT_SECRET` | (required) | any long random string |
| `PORT` | `5000` | |
| `JWT_EXPIRES_IN` | `7d` | |
| `CLIENT_ORIGIN` | `http://localhost:5173` | CORS allow-list |
| `MAX_LOAN_DAYS` | `30` | |

## Testing

```bash
cd server && npm test      # 29 API tests against an in-memory MongoDB
cd client && npm test      # component + util tests
```

What the API tests cover:
- auth: register, duplicate email, field errors, login, same error for wrong password and unknown email, bad or missing token
- items: CRUD, owner-only edit and delete, unknown fields rejected, bad vs missing ids (400 vs 404), search, filters, pagination, regex characters in search
- loans: borrow, borrowing your own item, double borrow, **two concurrent borrows (exactly one succeeds)**, due-date validation, delete blocked while lent out, return by either party, strangers blocked, double return, history, overdue stats
- misc: unknown routes, malformed JSON

> **Note:** mongodb-memory-server downloads MongoDB 7 by default, which needs a CPU with AVX. On an older CPU or VM without AVX, run with `MONGOMS_VERSION=4.4.29 npm test`. On RHEL/CentOS you may also need `MONGOMS_DISTRO=rhel-8.2`.

## Screenshots

| Dashboard | Browse |
|---|---|
| ![Dashboard](docs/screenshots/02-dashboard.png) | ![Browse](docs/screenshots/03-browse.png) |

| Item detail / borrow | After borrowing |
|---|---|
| ![Borrow](docs/screenshots/04-item-detail-borrow.png) | ![Borrowed](docs/screenshots/05-borrowed.png) |

| My loans | Form validation | Mobile |
|---|---|---|
| ![Loans](docs/screenshots/07-my-loans.png) | ![Validation](docs/screenshots/01-register-validation.png) | ![Mobile](docs/screenshots/08-mobile.png) |

## Known limitations

- **No transactions.** Borrowing does two writes (claim the item, then create the loan). If the second fails, the code rolls back the claim by hand. Real multi-document transactions would need a replica set, which is more setup than this project justifies.
- **Token stored in localStorage.** Simple, but readable by any XSS on the page. An httpOnly cookie would be safer in production.
- **No refresh tokens.** When the 7-day JWT expires, the user is logged out.
- **No groups yet.** Everyone signed up sees every item. A real deployment would scope items to a group or hostel.
- **No notifications.** Overdue status shows on the dashboard, but nobody gets an email or reminder.
- **Hard delete.** Deleting an item deletes its loan history too.
- **Search is a case-insensitive regex**, which is fine at this scale. For a big collection I'd switch to the text index (already defined) or Atlas Search.

## AI development experience (Code0)

<!--
  Fill this in yourself, from tasks you actually did with Code0 in VS Code.
  For each one: what you asked or used it for, how it helped, what you checked yourself, and the result.
-->

_To be written._

| # | Task | How Code0 helped | What I verified myself | Outcome |
|---|------|------------------|------------------------|---------|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
