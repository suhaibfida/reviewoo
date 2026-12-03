# Reviewoo

A real-time review board for creating, editing, searching, and deleting reviews. Updates appear in every open browser without refreshing.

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

3. Generate the Prisma client and apply the database migration:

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
