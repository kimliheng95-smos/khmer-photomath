# Khmer PhotoMath — Angular + Spring Boot + PostgreSQL

A bilingual (**Khmer / English**) step-by-step math solver web application built with **Angular 22**, **Tailwind CSS v4**, **Spring Boot 4.2.0** (Java 21 + Maven Wrapper), and **PostgreSQL**.

## Key Features

- **Bilingual UI (ខ្មែរ / EN)** with `Noto Sans Khmer` typography and toggleable **Khmer (`០-៩`) / Arabic (`0-9`)** numeral display
- **Angkor Royal Blue & Warm Gold** educational light theme with responsive desktop navigation and mobile bottom navigation
- **Scan & Photo Upload (`/scan`)**: Live camera viewfinder, drag-and-drop photo upload, animated scan overlay, editable OCR review bar, and 4 interactive sample math notebook cards
- **Interactive Math Keyboard (`/keyboard`)**: Basic, Algebra, and Functions tabs, Khmer numeral keypad support, and 1-click formula examples
- **Step-by-Step Solution Viewer & Graph**: Bilingual solving steps (linear equations, quadratic equations via discriminant Δ, polynomial derivatives, arithmetic & trigonometry) plus an SVG coordinate graph preview
- **History & Saved Bookmarks (`/history`, `/saved`)**: Search, topic filters, bookmarking, and delete backed by Spring Boot + PostgreSQL (with graceful local fallback when offline)

## Project Structure

- `backend/` — Spring Boot 4.2.0 REST API (`/api/math/problems` & `/api/tasks`), Spring Data JPA, PostgreSQL driver, Maven Wrapper (`mvnw` / `mvnw.cmd`)
- `frontend/` — Angular 22 + Tailwind CSS v4 + `/api` dev proxy (`proxy.conf.json`)
- `docker-compose.yml` — PostgreSQL 17 service with persistent volume and healthcheck
- `.env.example` — Environment variables for PostgreSQL & Spring Boot

## Running Locally

### 1. Start PostgreSQL

```powershell
docker compose up -d
```

Or use a local PostgreSQL instance on `localhost:5432` with database `app_db` (override via `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`).

### 2. Start the Spring Boot Backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

API runs on `http://localhost:8080`:
- `GET /api/math/problems?topic=ALGEBRA&bookmarked=true&q=...`
- `GET /api/math/problems/{id}`
- `POST /api/math/problems`
- `PATCH /api/math/problems/{id}/bookmark`
- `DELETE /api/math/problems/{id}`

### 3. Start the Angular Frontend

```powershell
cd frontend
npm start
```

Open `http://localhost:4200`.

## Testing & Building

```powershell
# Backend tests (in-memory H2 in PostgreSQL compatibility mode)
cd backend
.\mvnw.cmd test

# Frontend unit tests & production build
cd frontend
npm test -- --watch=false
npm run build
```
