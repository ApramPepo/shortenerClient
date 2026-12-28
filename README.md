# Shortener Client

Refer back to [Shortener Backend](https://github.com/ApramPepo/shortener) for full repo implementation.

A browser frontend for creating and managing shortened URLs. The client uses Angular and TypeScript, calls a separately maintained backend API, and caches link records in the browser.

> **Scope:** This repository contains the frontend only. The backend is in another repository; this project is not a monorepo. The API details below describe requests made by this client and are not verification of the backend's implementation or behavior.

## What users can do

- Enter a URL and request a shortened link.
- View the returned short URL, short code, and click count.
- Browse recent links with previous/next pagination (50 records per displayed page).
- Delete a link from the history list.

The frontend stores link records in this browser's `localStorage`. That cache is local to the browser and site origin; it is not user-account storage or cross-device synchronization.

## Run locally

You need Node.js/npm suitable for the dependencies in `package.json` (the declared package manager is `npm@11.19.1`) and the separate backend available at `http://localhost:8085` for live create/list/delete operations. The backend address is hard-coded in `src/app/shorten/shorten.component.ts`.

From the project root:

```sh
npm install
npm start
```

Open <http://localhost:4200/>. `npm start` starts only the Angular frontend. Browser requests to the separately run backend also require the backend/deployment to allow the frontend's origin where applicable.

If the backend is unavailable, creating a short link fails. At startup, cached history is initially displayed, but if both history requests fail, the current fallback writes and displays an empty list. A delete request removes the record from local state even if both backend delete routes fail. These are current frontend behaviors, not backend guarantees.

## Architecture

- **Angular standalone app:** `src/main.ts` bootstraps `AppComponent` and provides Angular `HttpClient` and routing. `src/app/app.routes.ts` maps `/` to `ShortenComponent` and redirects unknown paths to `/`.
- **Shortener UI:** `src/app/shorten/shorten.component.ts` implements the URL form, result, history, pagination, and API calls. It uses Angular Forms, signals, and RxJS error fallbacks.
- **Browser state:** `src/app/state.service.ts` owns `localStorage` persistence under `shortener-client-cache-v1`. Records and the cache have 30-day expiry handling. This is a browser cache, not the backend's source of truth.
- **Styles:** `src/styles.css` provides global styles; the shortener component also defines component styles.
- **Static deployment:** The `Dockerfile` builds the browser app in a Node 22 Alpine stage and serves it using Nginx Alpine. `nginx.conf` falls back to `index.html` for client-side routes.

`src/main.ts` currently bootstraps `src/app/app.component.ts`. The repository also contains `src/app/app.ts`, `app.html`, and `app.css` scaffold files; those are not the active root component path.

## Frontend/backend API boundary

The client currently sends requests to `http://localhost:8085`:

| Purpose | Request made by the frontend |
| --- | --- |
| Create a short URL | `POST /api/v1/urls` with `{ "originalUrl": "..." }` |
| Fetch history | `GET /api/v1/urls`; on failure, `GET /api/v1/urls?page=1&limit=50` |
| Delete a record | `DELETE /api/v1/urls/{shortCode}`; on failure, `DELETE /api/v1/urls?shortCode={shortCode}` |

The frontend consumes records with `shortCode`, `shortUrl`, `originalUrl`, `createdAt`, and `clickCount` fields. The backend repository owns the implementation and authoritative API contract. No proxy or configurable API-base-URL mechanism is defined in this frontend repository.

## Commands and tests

The scripts defined by `package.json` are:

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Angular development server. |
| `npm run build` | Create the production Angular build under `dist/shortenerClient/browser`. |
| `npm test` | Run the Angular CLI unit-test target; Vitest is included/configured for the test environment. |
| `npm run watch` | Build continuously with the development configuration. |

There is one checked-in test file, `src/app/app.spec.ts`. It tests the scaffold `App` class and its generated title; it does not test the active root component or shortener workflow. This repository has no configured end-to-end or load-test suite.

## Docker

From the project root, build and run the frontend image:

```sh
docker build -t shortener-client .
docker run --rm -p 8080:80 shortener-client
```

Open <http://localhost:8080/>. The browser still calls `http://localhost:8085` for API operations because that address is built into the frontend source. The image does not include or start the backend. Backend connectivity and browser cross-origin configuration belong to the relevant deployment setup.

## Project layout

```text
src/
  main.ts                       Frontend bootstrap and providers
  app/
    app.component.ts            Active root component
    app.routes.ts               Frontend routes
    state.service.ts            Browser-local cache
    shorten/
      shorten.component.ts      Shortener UI and API interactions
Dockerfile                      Frontend build and Nginx runtime
nginx.conf                      Static hosting and SPA fallback
```

See [AGENTS.md](AGENTS.md) for coding-agent guidance, [the frontend architecture ADR](docs/adr/0001-frontend-architecture.md), and [contribution guidance](docs/CONTRIBUTING.md).
