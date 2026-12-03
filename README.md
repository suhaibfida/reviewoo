# Reviewoo

<<<<<<< HEAD
A real-time review board for creating, editing, searching, and deleting reviews. Updates appear in every open browser without refreshing.
=======
A full-stack, real-time review management application. Anyone can view, create,
edit, and delete reviews, and every connected browser updates instantly whenever
another user changes the data — no refresh required.
# Images
<img width="1356" height="609" alt="image" src="https://github.com/user-attachments/assets/f6779238-eae6-4ef1-b76d-3056b80c80b7" />
<img width="1336" height="598" alt="image" src="https://github.com/user-attachments/assets/fff518cd-25e2-4f57-885b-1bd596ad07ae" />
<img width="1205" height="593" alt="image" src="https://github.com/user-attachments/assets/f53ae40d-f31c-4689-a7dd-dbcabac933e7" />
<img width="1292" height="595" alt="image" src="https://github.com/user-attachments/assets/2462e187-94fc-4cfe-9854-b7e765f05db8" />



>>>>>>> ac0ccad7691b6abf3cc709e4e83a05d655e39314

## What it includes

- Responsive React interface with light and dark themes.
- Create, edit, delete, and undo-delete reviews.
- Search reviews by title or content; sort by title or date.
- Live updates through Socket.IO.
- Express REST API backed by PostgreSQL and Prisma.

## Requirements

- Node.js **20.19+** or **22.12+**.
- npm.
- A PostgreSQL database. The project is configured for Neon, but any compatible PostgreSQL connection can work.

## Quick start

1. Install dependencies from the project root:

   ```bash
   npm install
   ```

2. Set up the backend environment file:

   ```bash
   cp backend/.env.example backend/.env
   ```

   Put your PostgreSQL connection strings in `backend/.env`:

   - `DATABASE_URL`: pooled database URL used by the app.
   - `DIRECT_URL`: direct database URL used for migrations.
   - `PORT`: API port; defaults to `4000`.
   - `CLIENT_ORIGIN`: allowed frontend URL; defaults to `http://localhost:5173`.

<<<<<<< HEAD
3. Generate the Prisma client and apply the database migration:
=======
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
>>>>>>> ac0ccad7691b6abf3cc709e4e83a05d655e39314

   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

4. Start the app from the root:

   ```bash
   npm start
   ```

   This starts both the backend and frontend and checks that they are responding. Open the frontend URL printed in the terminal (usually <http://localhost:5173>). Press **Ctrl+C** to stop both servers.

> Keep `.env` files private. Never commit database credentials.

## Run services separately

Use separate terminals from the project root:

```bash
npm run dev:backend
npm run dev:frontend
```

The frontend uses these defaults, so a `frontend/.env` file is optional for local development:

- `VITE_API_URL=http://localhost:4000/api`
- `VITE_SOCKET_URL=http://localhost:4000`

## Useful commands

| Command | What it does |
| --- | --- |
| `npm start` | Start both development servers and check readiness |
| `npm run dev:backend` | Start the API server |
| `npm run dev:frontend` | Start the Vite frontend |
| `npm run build` | Compile the backend and build the frontend |
| `npm test` | Run backend and frontend tests |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Apply committed database migrations |

## API overview

Base URL: `http://localhost:4000`

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API status |
| `GET` | `/api/reviews` | List reviews |
| `GET` | `/api/reviews/:id` | Get one review |
| `POST` | `/api/reviews` | Create a review (`title`, `content`) |
| `PUT` | `/api/reviews/:id` | Update a review (`title`, `content`) |
| `DELETE` | `/api/reviews/:id` | Delete a review |
| `POST` | `/api/reviews/:id/restore` | Restore a deleted review |

Review titles are limited to 200 characters and review content to 5,000 characters. Create, update, and delete changes are broadcast to connected clients.

## Project layout

```text
backend/    Express API, Prisma schema and migrations, backend tests
frontend/   React app, styles, and frontend tests
scripts/    Startup helper used by `npm start`
```

## Notes

- Reviews require a configured database and an applied migration.
- The app has no authentication: anyone who can access it can manage reviews.
