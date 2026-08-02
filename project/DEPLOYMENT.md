# Vercel Deployment Changes

This project deploys as **two separate Vercel projects**: `backend/` and `frontend/`.

## What changed

### backend/
- `server.js` — now exports the Express `app` instead of only calling
  `app.listen()`. Still calls `app.listen()` when run locally / on a
  traditional host (anywhere `process.env.VERCEL` isn't set).
- `api/index.js` (new) — serverless entry point Vercel invokes.
- `vercel.json` (new) — routes all requests to `api/index.js`.
- `routes/authRoutes.js` and `routes/reportRoutes.js` — multer switched
  from `diskStorage` to `memoryStorage`, and files are now uploaded to
  **Cloudinary** instead of being saved to a local `uploads/` folder.
  This was required because Vercel's filesystem is read-only and
  ephemeral — anything written to disk during a request is gone
  immediately and isn't shared across requests.
- `utils/cloudinary.js` (new) — small helper for streaming a buffer to
  Cloudinary.
- `reportRoutes.js`'s `/download/:id` route now redirects to the
  Cloudinary URL instead of `res.download()`-ing a local file path.
- CORS is now restricted to `process.env.FRONTEND_URL` instead of
  wide-open `cors()`.
- `.env.example` (new) — lists every env var to set in Vercel.

### frontend/
- `src/config/api.js` (new) — exports `API_BASE_URL` from
  `import.meta.env.VITE_API_URL`, falling back to
  `http://localhost:5000` for local dev.
- All 8 views that had `http://localhost:5000` hardcoded now import
  and use `API_BASE_URL` instead: `Login.vue`, `Register.vue`,
  `Dashboard.vue`, `Upload.vue`, `Analysis.vue`, `History.vue`,
  `Profile.vue`, `ReportDetails.vue`.
- `.env.example` (new) — shows the `VITE_API_URL` var to set in Vercel.

## What YOU still need to do before/while deploying

1. **Rotate your MongoDB, JWT, and Groq credentials** — they were
   previously committed to a public GitHub repo (`.env` was tracked).
   Old ones should be treated as compromised.
2. **Create a free Cloudinary account** (cloudinary.com) and grab your
   Cloud Name, API Key, and API Secret from the dashboard.
3. Deploy `backend/` as one Vercel project (Root Directory:
   `project/backend`), and set these Environment Variables in Vercel:
   - `MONGO_URI`
   - `JWT_SECRET`
   - `GROQ_API_KEY`
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `FRONTEND_URL` (your frontend's Vercel URL — can add/update this
     after the frontend is deployed and you know its URL)
4. Deploy `frontend/` as a second Vercel project (Root Directory:
   `project/frontend`), and set:
   - `VITE_API_URL` = your backend's Vercel URL
5. Redeploy both once you know each other's final URLs, so
   `FRONTEND_URL` and `VITE_API_URL` are both correct.
