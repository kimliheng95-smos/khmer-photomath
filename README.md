# Angular + Spring Boot + PostgreSQL Full-Stack CRUD Starter

A monorepo full-stack starter featuring an **Angular** frontend styled with **Tailwind CSS**, a **Spring Boot** REST API (Java 21 + Maven Wrapper), and **PostgreSQL** configured for both **Docker Compose** and **local PostgreSQL (`localhost:5432`)**.

## Project Structure

- `backend/` — Spring Boot 4.2.0 (Java 21, Spring Web MVC, Spring Data JPA, Validation, PostgreSQL Driver, Actuator, Lombok)
- `frontend/` — Angular 22 + Tailwind CSS v4 + `/api` dev proxy to `http://localhost:8080`
- `docker-compose.yml` — PostgreSQL 17 service with persistent volume and healthcheck
- `.env.example` — Environment variables for PostgreSQL & Spring Boot

## Prerequisites

- **Java 21** (Maven Wrapper `backend/mvnw.cmd` is included; no global `mvn` install required)
- **Node.js & npm**
- **PostgreSQL 14+** (either via **Docker Desktop** or a **local PostgreSQL installation** on port `5432`)

## 1. Start PostgreSQL

### Option A: Docker Compose (Recommended)

```powershell
docker compose up -d
```

This creates PostgreSQL on `localhost:5432` with database `app_db`, username `postgres`, password `postgres`.

### Option B: Local PostgreSQL (`localhost:5432`)

Create the `app_db` database in your local PostgreSQL instance (e.g., via `psql` or pgAdmin):

```sql
CREATE DATABASE app_db;
```

If your local PostgreSQL uses a different password, port, or database name, set environment variables before running the backend:

```powershell
$env:DB_URL="jdbc:postgresql://localhost:5432/app_db"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="your_password"
```

## 2. Run the Spring Boot Backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API starts on `http://localhost:8080`. On first startup with an empty `tasks` table, `DataSeeder` inserts 3 sample tasks.

### API Endpoints

- `GET /api/tasks?status=TODO&q=keyword` — List/filter tasks
- `GET /api/tasks/{id}` — Get task by ID
- `POST /api/tasks` — Create task
- `PUT /api/tasks/{id}` — Update task
- `PATCH /api/tasks/{id}/status` — Update task status
- `DELETE /api/tasks/{id}` — Delete task
- `GET /actuator/health` — Backend health check

## 3. Run the Angular Frontend

```powershell
cd frontend
npm start
```

Open `http://localhost:4200`. Requests to `/api/**` are automatically proxied to `http://localhost:8080` via `frontend/proxy.conf.json`.

## Running Tests & Builds

### Backend Tests (uses in-memory H2 in PostgreSQL mode)

```powershell
cd backend
.\mvnw.cmd test
```

### Frontend Unit Tests & Production Build

```powershell
cd frontend
npm test -- --watch=false
npm run build
```

