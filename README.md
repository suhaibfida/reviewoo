# Live Reviews

A full-stack, real-time review management application. Anyone can view, create,
edit, and delete reviews, and every connected browser updates instantly whenever
another user changes the data — no refresh required.
# Images
<img width="1356" height="609" alt="image" src="https://github.com/user-attachments/assets/f6779238-eae6-4ef1-b76d-3056b80c80b7" />
<img width="1336" height="598" alt="image" src="https://github.com/user-attachments/assets/fff518cd-25e2-4f57-885b-1bd596ad07ae" />
<img width="1205" height="593" alt="image" src="https://github.com/user-attachments/assets/f53ae40d-f31c-4689-a7dd-dbcabac933e7" />
<img width="1292" height="595" alt="image" src="https://github.com/user-attachments/assets/2462e187-94fc-4cfe-9854-b7e765f05db8" />




## Project Overview

Live Reviews is a small review board built as an npm-workspaces monorepo:

- A **React + TypeScript + Vite** frontend with three routes (`/`, `/new`, `/:id`).
- An **Express + TypeScript** REST API backed by **Prisma ORM** and **Neon PostgreSQL**.
- A **Socket.IO** server that shares the same Node HTTP server as Express and pushes
  `review-created`, `review-updated`, and `review-deleted` events to all clients.

Reviews are stored in PostgreSQL (Neon) and are not hardcoded. There is no
authentication and no per-user ownership; every visitor has full access.

## Problem Statement

A review list that only refreshes on page load becomes stale as soon as more than
one person uses it. Users end up looking at outdated content and have to reload
manually. Live Reviews solves this by keeping a WebSocket connection open and
broadcasting every create, update, and delete to all connected clients. The UI
patches its in-memory list from those events, so all open tabs stay consistent.

## Technology Stack

| Layer      | Technology                                                        |
| ---------- | ----------------------------------------------------------------- |
| Frontend   | React 19, TypeScript, Vite, React Router DOM, plain CSS, Fetch API |
| Backend    | Node.js, Express, TypeScript                                       |
| Database   | Neon PostgreSQL (cloud)                                            |
| ORM        | Prisma ORM (Prisma Client, Prisma Migrate)                         |
| Real-time  | Socket.IO (server) + Socket.IO Client                              |
| Testing    | Vitest, Supertest                                                  |

No Docker, no local PostgreSQL, no SQLite/MongoDB, no CSS frameworks, no inline
styles.

## Project Structure

```
reviewoo/
├─ package.json               # npm workspaces + root scripts
├─ backend/
│  ├─ prisma/
│  │  ├─ schema.prisma
│  │  └─ migrations/          # init migration (reviews table)
│  ├─ src/
│  │  ├─ controllers/         # review.controller.ts
│  │  ├─ services/            # review.service.ts (Prisma access)
│  │  ├─ routes/              # review.routes.ts
│  │  ├─ middleware/          # validation, async wrapper, error handler
│  │  ├─ websocket/           # socket.ts (Socket.IO init + emitters)
│  │  ├─ lib/                 # Prisma client, CORS origins
│  │  ├─ app.ts               # Express app (REST only)
│  │  └─ server.ts            # HTTP server + Socket.IO bootstrap
│  ├─ tests/
│  ├─ .env.example
│  └─ package.json
└─ frontend/
   ├─ src/
   │  ├─ components/          # ReviewForm, Snackbar
   │  ├─ pages/               # list, new, edit, not-found
   │  ├─ services/            # api.ts (fetch), socket.ts
   │  ├─ hooks/               # useReviews.ts (fetch + socket state)
   │  ├─ utils/               # filtering/sorting, date formatting
   │  ├─ styles/              # global.css
   │  ├─ App.tsx
   │  └─ main.tsx
   ├─ tests/
   ├─ .env.example
   └─ package.json
```

## Getting Started

Prerequisites: **Node.js 18+** and an npm version that supports workspaces
(npm 7+).

```bash
git clone https://github.com/suhaibfida/reviewoo
cd reviewoo
npm install
```

`npm install` installs dependencies for both workspaces from the repository root.

Next, configure environment variables and the database (below), then run the two
dev servers.

## Environment Variables

### Backend (`backend/.env`)

Copy the example file and fill in your Neon connection strings:

```bash
cp backend/.env.example backend/.env
```

| Variable        | Purpose                                                                 |
| --------------- | ----------------------------------------------------------------------- |
| `DATABASE_URL`  | Neon **pooled** connection string (host contains `-pooler`). Runtime.   |
| `DIRECT_URL`    | Neon **direct** (non-pooled) connection string. Used by Prisma Migrate. |
| `PORT`          | HTTP port for Express + Socket.IO (default `4000`).                     |
| `CLIENT_ORIGIN` | Allowed browser origin(s), comma-separated (default `http://localhost:5173`). |

Use the pooled string for `DATABASE_URL` so the app benefits from Neon's
connection pooling. Prisma migrations use `DIRECT_URL` because DDL statements are
more reliable over a direct connection. Never commit `.env` (it is git-ignored).

### Frontend (`frontend/.env`)

```bash
cp frontend/.env.example frontend/.env
```

| Variable         | Purpose                                      | Default                 |
| ---------------- | -------------------------------------------- | ----------------------- |
| `VITE_API_URL`   | Base URL of the REST API                     | `http://localhost:4000/api` |
| `VITE_SOCKET_URL`| Base URL of the Socket.IO server             | `http://localhost:4000` |

The defaults already match the backend dev port, so this file is optional for
local development.

## Database Setup

1. **Create a Neon project.** Sign in at <https://console.neon.tech>, create a
   project/database, and open **Connection Details**.
2. **Copy both connection strings.** Neon shows a *pooled* string (host contains
   `-pooler`) and a *direct* string. Put the pooled one in `DATABASE_URL` and the
   direct one in `DIRECT_URL`.
3. **Configure `.env`.** Create `backend/.env` from `.env.example` and paste the
   values. Keep `?sslmode=require` in the URLs.
4. **Install dependencies** (once, from the repo root): `npm install`.
5. **Generate Prisma Client:**

   ```bash
   npm run prisma:generate
   # equivalent: cd backend && npx prisma generate
   ```

6. **Apply the migration** (the `reviews` table + migration history). The initial
   migration is already committed under `backend/prisma/migrations/`:

   ```bash
   npm run prisma:migrate
   # equivalent: cd backend && npx prisma migrate deploy
   ```

   For schema changes during development you can instead run:

   ```bash
   cd backend && npx prisma migrate dev --name describe_your_change
   ```

   `prisma migrate dev` also regenerates Prisma Client.

The `Review` model (`backend/prisma/schema.prisma`) is:

| Field       | Type     | Notes                                   |
| ----------- | -------- | --------------------------------------- |
| `id`        | String   | UUID primary key, generated by Prisma   |
| `title`     | String   | Required                                |
| `content`   | String   | Required                                |
| `createdAt` | DateTime | Defaults to now                         |
| `updatedAt` | DateTime | Automatically updated on every change   |

Reviews are always returned newest first (`createdAt DESC`).

## Running the Application

Run the backend and frontend in **two separate terminals** from the repo root.

Terminal 1 — backend (Express + Socket.IO on port 4000):

```bash
npm run dev:backend
```

Terminal 2 — frontend (Vite dev server on port 5173):

```bash
npm run dev:frontend
```

Open <http://localhost:5173>. To see real-time updates, open the same URL in a
second tab/window and create, edit, or delete a review.

Production-style build:

```bash
npm run build          # type-check + compile backend, build frontend
npm run start --workspace backend   # serves the compiled API
```

## API Documentation

Base URL: `http://localhost:4000/api`. All request/response bodies are JSON.

A **Review** looks like:

```json
{
  "id": "3f6c1d3e-9c1a-4f0e-8b1d-2a7c9f0e4b11",
  "title": "Great product",
  "content": "Works exactly as described.",
  "createdAt": "2026-01-01T10:00:00.000Z",
  "updatedAt": "2026-01-01T10:00:00.000Z"
}
```

| Method | Endpoint                  | Body                | Success          | Errors                          |
| ------ | ------------------------- | ------------------- | ---------------- | ------------------------------- |
| GET    | `/api/reviews`            | –                   | `200` Review[]   | `500`                           |
| GET    | `/api/reviews/:id`        | –                   | `200` Review     | `404`, `500`                    |
| POST   | `/api/reviews`            | `{ title, content }`| `201` Review     | `400` validation, `500`         |
| PUT    | `/api/reviews/:id`        | `{ title, content }`| `200` Review     | `400`, `404`, `500`             |
| DELETE | `/api/reviews/:id`        | –                   | `200` Review     | `404`, `500`                    |
| POST   | `/api/reviews/:id/restore`| `{ title, content }`| `201` Review     | `400` validation, `500`         |

`POST /api/reviews/:id/restore` is an extra endpoint used by the delete-undo
feature. It recreates a deleted review with its original `id` and is idempotent:
if the review already exists, it is returned unchanged.

Error responses use the shape `{ "error": "message" }`. Validation rules:
`title` and `content` are required, non-empty, trimmed strings; `title` is at most
200 characters and `content` at most 5000 characters.

There is also a health check at `GET /api/health` returning `{ "status": "ok" }`.

## WebSocket Documentation

Socket.IO runs on the **same HTTP server and port** as Express. The frontend
connects automatically via `socket.io-client` using `VITE_SOCKET_URL`. The server
broadcasts to every connected client with `io.emit()`, and only after the database
operation succeeds. The frontend never emits these events, so there are no
duplicate broadcasts.

| Event            | Direction        | Payload  | When                                        |
| ---------------- | ---------------- | -------- | ------------------------------------------- |
| `review-created` | server → clients | `Review` | After a review is created (or restored).    |
| `review-updated` | server → clients | `Review` | After a review is updated.                  |
| `review-deleted` | server → clients | `Review` | After a review is deleted (the snapshot).   |

Example listener:

```ts
socket.on("review-created", (review) => {
  // add the new review to the top of the list
});
```

## Testing

```bash
npm test
```

- **Backend** (`backend/tests`): Vitest + Supertest cover create/list/get/update/
  delete/restore, validation, 404 handling, and that the correct socket events are
  emitted (Prisma and Socket.IO are mocked).
- **Frontend** (`frontend/tests`): Vitest covers the fetch API service (URLs,
  methods, bodies, error handling) and the search/sorting utilities.

You can also run each workspace independently:
`npm test --workspace backend` and `npm test --workspace frontend`.

## Completed

Mandatory features:

- [x] React + TypeScript + Vite frontend with React Router DOM and plain CSS.
- [x] Express + TypeScript backend with REST CRUD under `/api/reviews`.
- [x] Prisma `Review` model (UUID id, title, content, createdAt, updatedAt).
- [x] Neon PostgreSQL configuration via `DATABASE_URL` (pooled) and `DIRECT_URL`.
- [x] Committed Prisma migration for the `reviews` table.
- [x] All Prisma CRUD operations use Prisma Client (no raw SQL).
- [x] Input validation, missing-review handling, and consistent JSON errors.
- [x] Socket.IO initialized on the same HTTP server, emitting `review-created`,
      `review-updated`, and `review-deleted` to all clients after DB writes.
- [x] Reviews list page with the six required columns, sequential numbering,
      newest-first order, Create button, Edit navigation, and Delete.
- [x] Reusable review form with Title, Content, Save, Reset, Cancel.
- [x] New (`/new`) and Edit (`/:id`) pages with navigation after save/delete and
      loading/error states (including nonexistent IDs).
- [x] Real-time list updates without refreshing.
- [x] Responsive layout, loading and error states, no CSS frameworks, no inline
      styles.

Bonus features:

- [x] Live row highlighting — green for created, blue for updated, red for deleted
      (deleted rows disappear after 3 seconds).
- [x] Delete undo — snackbar with Undo for 5 seconds; restores the review in the
      database and notifies all clients via `review-created`.
- [x] Search by title and content.
- [x] Sorting by title ascending/descending and date ascending/descending.
- [x] Unit/integration tests for backend endpoints and frontend API/utilities.

Not included: authentication or user ownership (not required by the brief).

> Note: Persistent data requires a valid Neon `DATABASE_URL`/`DIRECT_URL` and the
> migration to be applied. The app cannot create a Neon project for you.
