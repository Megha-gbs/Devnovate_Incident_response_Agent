# OPSMIND frontend

Next.js 14 incident triage and post-mortem workspace.

## Run locally

```bash
npm ci
npm run dev
```

The app is available at `http://localhost:3000`. Use `npm run lint` and
`npm run build` to validate changes; `npm run start` serves a production build.

## API configuration

The browser calls same-origin `/api/v1/*` routes. The Next.js route handler
proxies those requests to FastAPI. Set `BACKEND_API_URL` on the Next.js server
to the backend origin (for example, `http://localhost:8000`). If the backend
requires operator authentication, also set the server-only `OPERATOR_API_KEY`.
Do not expose either variable with a `NEXT_PUBLIC_` prefix.

When the backend URL is unset, the proxy returns `503`; the app does not silently
switch to demo data. Demo mode is opt-in with `NEXT_PUBLIC_USE_MOCK_API=true` or
through the in-app mode switch. Demo incident changes are stored in this
browser's local storage and are not shared with the backend or other browsers.
Clear this site's local storage to reset demo data.
