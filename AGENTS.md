# Agent Guide

## Scope

This repository is the **frontend** for a URL shortener. The backend is maintained in another repository; this project is not a monorepo. Do not assume backend source, backend tests, backend deployment, or backend behavior exists here. Keep changes and documentation focused on this frontend unless explicitly asked otherwise.

## Active application

- `src/main.ts` bootstraps `AppComponent` (`src/app/app.component.ts`) and provides Angular routing and `HttpClient`.
- `src/app/app.routes.ts` maps `/` to `ShortenComponent` and redirects unknown paths to `/`.
- `src/app/shorten/shorten.component.ts` implements the URL form, API calls, result display, paginated history, and delete action.
- `src/app/state.service.ts` persists link records in browser `localStorage` with 30-day expiration handling.
- `src/styles.css` contains global styles; the shortener component declares its own styles.
- `Dockerfile` builds the frontend and serves it using Nginx; `nginx.conf` configures the SPA fallback.

`src/app/app.ts`, `app.html`, and `app.css` are scaffold artifacts and are not the root component bootstrapped by `src/main.ts`. Check imports and runtime usage before treating a file as active.

## API boundary

The frontend currently targets `http://localhost:8085` in `ShortenComponent`. It calls:

- `POST /api/v1/urls` with an `originalUrl` value.
- `GET /api/v1/urls`, with a paginated query fallback on failure.
- `DELETE /api/v1/urls/{shortCode}`, with a query-parameter fallback on failure.

These are observed client requests, not verification of the backend implementation. Do not invent backend behavior or make presumed backend changes. Coordinate API contract changes with the separate backend repository.

## Development and verification

Use the existing npm scripts from `package.json`:

- `npm start` — local Angular development server.
- `npm run build` — production Angular build.
- `npm test` — Angular CLI unit-test target with the configured Vitest environment.
- `npm run watch` — development build in watch mode.

The checked-in `src/app/app.spec.ts` targets the scaffold `App` class, not the active shortener workflow. Do not claim feature-level, end-to-end, or load-test coverage that is not present in this repository.

## Working conventions

- Read related source and existing tests before changing behavior; keep docs aligned with implementation.
- Do not introduce frontend dependencies or API configuration mechanisms unless requested.
- Do not invent backend functionality, deployment services, CI workflows, test suites, or project policies.
- Preserve the frontend/backend repository boundary in new docs and examples.
- Do not commit changes unless explicitly requested by the user.

