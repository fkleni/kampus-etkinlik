# Campus Events API (Sprint 8)

Express REST API that serves campus events as JSON. Events are stored in MongoDB (Atlas) with Mongoose, so they stay after the server restarts.

- **Student:** Fadime Kovalık — 2321032006

## Run

```bash
cd backend
npm install
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
```

Open `.env` and put your own MongoDB connection string into `MONGODB_URI` (the database name `kampus` goes at the end). Then:

```bash
npm run seed    # deletes old events and adds 6 sample events
npm run dev     # http://localhost:3000
```

## Environment variables

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | Port the server listens on | `3000` |
| `MONGODB_URI` | MongoDB connection string (never commit the real one) | `mongodb://127.0.0.1:27017/kampus` |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm start` | Starts the server |
| `npm run seed` | Empties the `events` collection and inserts 6 events (always 6, even if run twice) |

## REST Contract

| Method | Endpoint | Purpose | Success | Error | Status |
|---|---|---|---|---|---|
| GET | /health | Check that the server is running | 200 | — | Working |
| GET | /events | List events (optional `?search=` and `?category=`) | 200 | — | Working |
| GET | /events/upcoming | Events from today on, sorted by date | 200 | — | Working |
| GET | /events/:id | Get one event by MongoDB `_id` | 200 | 404 | Working |
| POST | /events | Create an event | 201 | 400 | Working |
| PATCH | /events/:id | Update only the sent fields | 200 (updated event) | 400, 404 | Working |
| DELETE | /events/:id | Delete an event | 204 (no body) | 404 | Working |

An invalid or unknown `_id` returns `404` everywhere. Errors use `{ "error": { "message": "..." } }`.

### Error format

```json
{ "error": { "message": "Event not found" } }
```

### Event schema

| Field | Rule |
|---|---|
| `title` | required, trimmed, 3 to 100 characters |
| `category` | required, one of `Seminar`, `Workshop`, `Talk`, `Competition` |
| `date` | required, sent and returned as `DD-MM-YYYY` (for example `15-10-2026`), stored as a real `Date` |
| `capacity` | number, minimum 0, default 0 |
| `time`, `location`, `description` | optional, trimmed; description at most 500 characters |
| `createdAt`, `updatedAt` | added by Mongoose (`timestamps`) |

### POST /events body

```json
{
  "title": "Git Workshop",
  "category": "Workshop",
  "date": "01-12-2026",
  "time": "14:00",
  "location": "Computer Lab 1",
  "capacity": 30,
  "description": "First steps with Git and GitHub."
}
```

## Queries

| Address | Result |
|---|---|
| `/events?search=git` | Title contains "git" (case does not matter) |
| `/events?category=Workshop` | Only that category |
| `/events?search=git&category=Workshop` | Both filters together |
| `/events/upcoming` | Today and later, nearest first |

`/events/upcoming` is defined before `/events/:id` in `event-routes.js`, otherwise "upcoming" would be read as an id.

## PATCH rules

| Body | Result |
|---|---|
| `{ "capacity": 55 }` | 200, only capacity changes |
| `{ }` | 400 `Body is empty` |
| `{ "category": "Party" }` | 400 (enum is checked on update) |
| `{ "_id": "abc" }` | 400 `_id cannot be changed` |
| unknown or deleted id | 404 |

## Testing

With the server running (`npm run seed`, then `npm run dev`):

```bash
newman run https://webdersi.vercel.app/test.json
```

Last run: 18 requests, 45 tests, 0 failed (`requests/run-results.json`).

## Structure

```
backend/
  src/
    config/database.js               Connects to MongoDB using MONGODB_URI
    models/event-model.js            Event schema and model
    data/seed-events.js              The 6 sample events
    seed.js                          npm run seed
    app.js                           Express app, middleware, error handler
    server.js                        Connects the database, then starts the server
    routes/event-routes.js           Which address goes to which function
    controllers/event-controller.js  Reads and writes events with the Event model
    utils/date.js                    Date parse and format helpers 
  requests/
    kampus-api.json                  Postman collection (6 requests)
    run-results.json                 Collection Runner result
  .env.example
  .gitignore
  package.json
  README.md
```