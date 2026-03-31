# URL to access MVP: https://ethical-cows-47bceb7c71.strapiapp.com/admin/auth/login

# Strapi Blog / Portfolio (v5 + PostgreSQL)

Headless CMS backend with blog posts, portfolio projects, a combined `/api/home` feed, Users & Permissions (JWT), PostgreSQL, Docker, and an automatic seed (admin user, sample posts, and projects).

## Prerequisites

- Node.js 20+
- PostgreSQL 14+ (local or Docker)

## Environment

Copy `.env.example` to `.env` and set secrets and database variables. Required Strapi secrets:

- `APP_KEYS` (comma-separated)
- `API_TOKEN_SALT`, `ADMIN_JWT_SECRET`, `TRANSFER_TOKEN_SALT`, `ENCRYPTION_KEY`
- `JWT_SECRET` (Users & Permissions)

Database (see `config/database.js`):

- `DATABASE_CLIENT=postgres`
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`
- Optional: `DATABASE_URL` (single connection string; overrides host/port when set)

## Local development (no Docker)

### 1. Install dependencies

```bash
npm install
```

### 2. Start PostgreSQL

Ensure a database exists and credentials match `.env`. Example:

```bash
createdb strapi
# or use Docker: docker run -d --name pg -e POSTGRES_PASSWORD=strapi -e POSTGRES_USER=strapi -e POSTGRES_DB=strapi -p 5432:5432 postgres:16-alpine
```

### 3. Run Strapi

```bash
npm run develop
```

Admin UI: `http://localhost:1337/admin`  
Default admin (from seed): `admin@example.com` / `Admin123!`

### REST API (prefix `/api`)

| Endpoint                          | Description                          |
| --------------------------------- | ------------------------------------ |
| `GET /api/posts`                  | List posts (public)                  |
| `GET /api/posts/:id`              | Single post (public)                 |
| `GET /api/projects`               | List projects (public)               |
| `GET /api/projects/:id`           | Single project (public)              |
| `GET /api/home`                   | Latest 5 posts + 5 projects (public) |
| `POST/PUT/DELETE /api/posts` …    | Authenticated (JWT)                  |
| `POST/PUT/DELETE /api/projects` … | Authenticated (JWT)                  |

Auth (Users & Permissions):

- `POST /api/auth/local/register` — register
- `POST /api/auth/local` — login (`identifier` + `password`) → `jwt`

## Docker

### Production-style stack

Builds the app image, runs Postgres and Strapi with named volumes for the database and uploads.

```bash
cp .env.example .env
# edit .env with production secrets and DATABASE_* values

docker compose build
docker compose up -d
```

Strapi: `http://localhost:1337` (or `PORT` from `.env`).

### Development (hot reload)

Mounts the project directory, installs dependencies in a volume, and runs `npm run develop`.

```bash
cp .env.example .env
# set DATABASE_* to match compose defaults or your overrides

docker compose -f docker-compose.develop.yml up --build
```

Postgres is exposed on `localhost:5432` by default (see `docker-compose.develop.yml`).

## Project layout

- `config/database.js` — PostgreSQL (and optional SQLite) via `DATABASE_*`
- `config/plugins.js` — upload limits (JPEG/PNG/GIF, 5MB) and `JWT_SECRET` for Users & Permissions
- `src/api/post` — Post content-type and REST
- `src/api/project` — Project content-type and REST
- `src/api/home` — Custom `GET /api/home` (latest 5 posts + 5 projects)
- `src/data/seed.js` — Admin user, API user, permissions, sample media, posts, and projects

Uploads are stored under `public/uploads` and served by Strapi as static files (`/uploads/...`).

## Notes

- **Admin** (`admin@example.com`) is the Strapi admin panel user. **Author** (`users-permissions` user with the same email) is used as the `author` relation on seeded posts.
- Public role: `find` / `findOne` on posts and projects, `GET` home; mutations on posts and projects require a JWT from Users & Permissions.
- Change `POSTGRES_*` / `DATABASE_*` in `.env` and `docker-compose*.yml` files to match your deployment.

# End Points

1. Login and get JWT
   curl -X POST "http://localhost:1337/api/auth/local" \
    -H "Content-Type: application/json" \
    -d '{
   "identifier": "admin@example.com",
   "password": "Admin123!"
   }'
   Copy the jwt value from the response.

2. Register a new user (optional)
   curl -X POST "http://localhost:1337/api/auth/local/register" \
    -H "Content-Type: application/json" \
    -d '{
   "username": "newuser",
   "email": "newuser@example.com",
   "password": "StrongPass123!"
   }'

3. Public GET endpoints
   curl "http://localhost:1337/api/posts"
   curl "http://localhost:1337/api/projects"
   curl "http://localhost:1337/api/home"
   curl "http://localhost:1337/api/posts/1"
   curl "http://localhost:1337/api/projects/1"

4. Create a post (protected)
   TOKEN="<PASTE_JWT_HERE>"
   curl -X POST "http://localhost:1337/api/posts" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{
   "data": {
   "title": "My New Post",
   "slug": "my-new-post",
   "content": "<p>Hello from API</p>"
   }
   }'

5. Update a post (protected)
   TOKEN="<PASTE_JWT_HERE>"
   curl -X PUT "http://localhost:1337/api/posts/1" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d '{
   "data": {
   "title": "Updated Post Title"
   }
   }'

6. Delete a post (protected)
   TOKEN="<PASTE_JWT_HERE>"
   curl -X DELETE "http://localhost:1337/api/posts/1" \
    -H "Authorization: Bearer $TOKEN"
7. Create/update/delete project (protected)

TOKEN="<PASTE_JWT_HERE>"

# Create

curl -X POST "http://localhost:1337/api/projects" \
 -H "Content-Type: application/json" \
 -H "Authorization: Bearer $TOKEN" \
 -d '{
"data": {
"title": "Portfolio API Project",
"slug": "portfolio-api-project",
"description": "<p>Project from API</p>",
"githubLink": "https://github.com/example/repo",
"liveLink": "https://example.com"
}
}'

# Update

curl -X PUT "http://localhost:1337/api/projects/1" \
 -H "Content-Type: application/json" \
 -H "Authorization: Bearer $TOKEN" \
 -d '{
"data": {
"title": "Updated Project Title"
}
}'

# Delete

curl -X DELETE "http://localhost:1337/api/projects/1" \
 -H "Authorization: Bearer $TOKEN"
