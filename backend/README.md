# Campus Events API (Sprint 10)

Express REST API that serves campus events as JSON. Events and users are stored in MongoDB (Atlas) with Mongoose. Users register and log in with a JWT token; only the owner of an event can change or delete it.

- **Student:** Fadime Kovalık — 2321032006

## Run

```bash
cd backend
npm install
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
```

Open `.env` and fill in your own values: your MongoDB connection string in `MONGODB_URI` (database name `kampus` at the end) and a long random string in `JWT_SECRET`. Then:

```bash
npm run seed    # deletes old events and users, adds a seed user and 6 sample events
npm run dev     # http://localhost:3000
```

To make a random secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Environment variables

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | Port the server listens on | `3000` |
| `MONGODB_URI` | MongoDB connection string (never commit the real one) | `mongodb://127.0.0.1:27017/kampus` |
| `JWT_SECRET` | Secret that signs the tokens (long and random, never commit the real one). The server does not start without it. | `replace-with-a-long-random-string` |
| `JWT_EXPIRES_IN` | How long a token is valid | `1h` |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm start` | Starts the server |
| `npm run seed` | Empties the `events` and `users` collections, creates a seed user (random password, stored as a hash) and inserts 6 events owned by that user |

## REST Contract

| Method | Endpoint | Purpose | Success | Error | Status |
|---|---|---|---|---|---|
| GET | /health | Check that the server is running | 200 | — | Working |
| POST | /auth/register | Create a user (`name`, `email`, `password`) | 201 | 400, 409 | Working |
| POST | /auth/login | Log in, returns `{ token, user }` | 200 | 401 | Working |
| GET | /auth/me | Current user (token required) | 200 | 401 | Working |
| GET | /events | List events (optional `?search=` and `?category=`) | 200 | — | Working |
| GET | /events/upcoming | Events from today on, sorted by date | 200 | — | Working |
| GET | /events/:id | Get one event by MongoDB `_id` | 200 | 404 | Working |
| POST | /events | Create an event (token required) | 201 | 400, 401 | Working |
| PATCH | /events/:id | Update only the sent fields (token, owner only) | 200 (updated event) | 400, 401, 403, 404 | Working |
| DELETE | /events/:id | Delete an event (token, owner only) | 204 (no body) | 401, 403, 404 | Working |

An invalid or unknown `_id` returns `404` everywhere. All errors use the same shape:

```json
{ "error": { "message": "Event not found" } }
```

## Authentication

Reading events (`GET`) needs no token. `POST`, `PATCH` and `DELETE` on `/events` need the header:

```
Authorization: Bearer <token>
```

| Status | Meaning |
|---|---|
| 400 | Missing or invalid data (for example a missing field, a password shorter than 6 characters) |
| 401 | No token, broken token, token signed with another secret, expired token, or no `Bearer ` prefix. Login with a wrong password or an unknown email returns the same 401 message. |
| 403 | The token is valid, but the event belongs to another user |
| 404 | Event not found (checked before 403) |
| 409 | The email is already registered |

### Register

Request `POST /auth/register`:

```json
{ "name": "Ayşe", "email": "ayse@ornek.com", "password": "gizli123" }
```

Response `201`:

```json
{ "_id": "...", "name": "Ayşe", "email": "ayse@ornek.com", "createdAt": "...", "updatedAt": "..." }
```

### Login

Request `POST /auth/login`:

```json
{ "email": "ayse@ornek.com", "password": "gizli123" }
```

Response `200`:

```json
{ "token": "eyJhbGciOi...", "user": { "_id": "...", "name": "Ayşe", "email": "ayse@ornek.com" } }
```

Passwords are stored only as bcrypt hashes (`passwordHash`), and `passwordHash` never appears in any response.

### Ownership

Every event has an `owner` (the `_id` of the user who created it). The owner comes from the token, never from the request body, and it cannot be changed with PATCH. On PATCH and DELETE the event is found first (404), then the owner is checked (403).

## Events

### Event schema

| Field | Rule |
|---|---|
| `title` | required, trimmed, 3 to 100 characters |
| `category` | required, one of `Seminar`, `Workshop`, `Talk`, `Competition` (or `Seminer`, `Atölye`, `Söyleşi`, `Yarışma`) |
| `date` | required, sent and returned as `DD-MM-YYYY` (for example `15-10-2026`), stored as a real `Date` |
| `capacity` | number, minimum 0, default 0 |
| `time`, `location`, `description` | optional, trimmed; description at most 500 characters |
| `owner` | required, the `_id` of a user, set from the token |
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

### Queries

| Address | Result |
|---|---|
| `/events?search=git` | Title, description or location contains "git" (case does not matter) |
| `/events?category=Workshop` | Only that category |
| `/events?search=git&category=Workshop` | Both filters together |
| `/events/upcoming` | Today and later, nearest first |

`/events/upcoming` is defined before `/events/:id` in `event-routes.js`, otherwise "upcoming" would be read as an id.

### PATCH rules

| Body | Result |
|---|---|
| `{ "capacity": 55 }` | 200, only capacity changes |
| `{ }` | 400 `Body is empty` |
| `{ "category": "Party" }` | 400 (enum is checked on update) |
| `{ "_id": "abc" }` or `{ "owner": "..." }` | 400 `cannot be changed` |
| unknown or deleted id | 404 |
| event of another user | 403 |

## Testing

Start the server first (`npm run seed`, then `npm run dev`), then in a second terminal:

```bash
# Sprint 10: register, login, token and ownership (18 requests)
newman run requests/kampus-auth.json

# Sprint 9: CRUD and queries (18 requests, 45 tests)
newman run https://webdersi.vercel.app/test.json
```

Last Sprint 10 run: 18 requests, 24 assertions, 0 failed. Sprint 9 result: `requests/run-results.json`.

## Structure

```
backend/
  src/
    config/database.js               Connects to MongoDB using MONGODB_URI
    middleware/auth.js               Checks the Bearer token, sets req.user
    models/event-model.js            Event schema and model (with owner)
    models/user-model.js             User schema and model (passwordHash is hidden in JSON)
    data/seed-events.js              The 6 sample events
    seed.js                          npm run seed
    app.js                           Express app, middleware, error handler
    server.js                        Checks JWT_SECRET, connects the database, starts the server
    routes/auth-routes.js            /auth/register, /auth/login, /auth/me
    routes/event-routes.js           Which address goes to which function
    controllers/auth-controller.js   Register, login and me
    controllers/event-controller.js  Reads and writes events, ownership checks
    utils/date.js                    Date parse and format helpers
  requests/
    kampus-api.json                  Postman collection (Sprint 8, 6 requests)
    kampus-auth.json                 Postman collection (Sprint 10, 18 requests)
    run-results.json                 Sprint 9 Collection Runner result
  .env.example
  .gitignore
  package.json
  README.md
```