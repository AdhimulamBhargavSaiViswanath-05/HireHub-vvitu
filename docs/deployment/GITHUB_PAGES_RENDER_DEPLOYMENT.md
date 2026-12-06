# HireHub: GitHub Pages + Render Deployment

## Architecture

- React/Vite frontend: GitHub Pages at `https://adhimulambhargsaiviswanath-05.github.io/HireHub-vvitu/`
- FastAPI backend: Render Web Service
- Database: the existing MongoDB deployment or a separate MongoDB instance
- Authentication: existing JWT refresh plus Google/Microsoft OAuth

No application database migrations or database replacements are performed by this setup.

## Frontend

The Vite configuration uses `/HireHub-vvitu/` only for GitHub Pages builds. Local Vite builds continue to use `/`.

Set the production API origin as a GitHub Actions repository variable or secret:

```text
VITE_API_URL=https://<render-service>.onrender.com
```

The workflow `.github/workflows/deploy-pages.yml`:

- runs on pushes to `main` and `workflow_dispatch`
- uses Node 20 and `npm ci`
- builds `frontend/dist`
- uploads and deploys with the official GitHub Pages actions

Enable Pages in repository Settings > Pages > Build and deployment > Source: **GitHub Actions**.

The repository's `404.html` fallback preserves direct navigation and refreshes of nested React Router paths.

## Render backend

Create a Render Blueprint or Web Service with:

- root directory: `backend`
- runtime: Python
- build: `pip install -r requirements.txt`
- start: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- health check: `/health`

`render.yaml` contains the service skeleton. Render assigns `$PORT`; do not commit credentials.

## Required Render environment variables

| Variable | Purpose |
|---|---|
| `MONGO_URL` | MongoDB connection string for the existing database |
| `DB_NAME` | Existing MongoDB database name |
| `SECRET_KEY` | Strong random JWT signing secret (at least 32 characters) |
| `ENVIRONMENT` | Set to `production` |
| `DEBUG` | Set to `false` |
| `REQUIRE_STRONG_SECRETS` | Set to `true` |
| `API_PUBLIC_URL` | Render service URL, for OAuth callback construction |
| `FRONTEND_APP_URL` | `https://adhimulambhargsaiviswanath-05.github.io/HireHub-vvitu` |
| `GITHUB_PAGES_ORIGIN` | `https://adhimulambhargsaiviswanath-05.github.io` |
| `GOOGLE_CLIENT_ID` | Existing Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Existing Google OAuth client secret |
| `MICROSOFT_TENANT_ID` | Microsoft tenant ID or `common` |
| `MICROSOFT_CLIENT_ID` | Existing Microsoft application ID |
| `MICROSOFT_CLIENT_SECRET` | Existing Microsoft client secret |
| `CDC_ONBOARDING_PASSKEY` | Required non-default passkey for CDC onboarding |
| `COUNSELOR_BRANCH_PASSKEYS_JSON` | Required JSON map of branch codes to non-default counselor passkeys |

Configure both passkeys securely in the Render dashboard under the service's **Environment** settings. `render.yaml` declares them with `sync: false`, so Render prompts for them when creating/updating the Blueprint; enter the values directly in Render and never add actual passkeys to Git or this document. Use unique, strong values; the counselor variable must be valid JSON mapping branch codes to passkeys. The application refuses the known default production passkeys.

## MongoDB

Set `MONGO_URL` to the externally reachable MongoDB URI and allow Render network access in the MongoDB provider. The application uses `DB_NAME` and preserves the existing PyMongo architecture.

Do not point the Render service at localhost. Render's filesystem is ephemeral, and MongoDB must be external.

## OAuth

Google OAuth authorized redirect URI:

```text
https://<render-service>.onrender.com/auth/oauth/google/callback
```

Microsoft OAuth redirect URI:

```text
https://<render-service>.onrender.com/auth/oauth/microsoft/callback
```

Add these URIs to the existing Google Cloud OAuth client and Microsoft Entra app registration. Keep existing development redirect URIs if local testing must continue. Do not invent credentials; configure the same provider applications with the new URIs and place secrets only in Render.

The backend uses `API_PUBLIC_URL` for provider callback construction and `FRONTEND_APP_URL` for the post-login frontend callback.

## CORS

Production CORS allows:

- `https://adhimulambhargsaiviswanath-05.github.io`
- the exact `GITHUB_PAGES_ORIGIN` value
- existing local and Docker origins

Credentials remain enabled, but origins are explicit rather than wildcard.

## Deployment procedure

1. Create/configure the Render service or apply `render.yaml`.
2. Set all secret and MongoDB variables in Render.
3. Register the Render OAuth callback URIs with Google and Microsoft.
4. Set `VITE_API_URL` as a GitHub Actions variable or secret.
5. Enable GitHub Pages with the Actions source.
6. Push to `main` or run `Deploy HireHub to GitHub Pages` manually.

## Validation

```bash
# Frontend
cd frontend
npm ci
GITHUB_PAGES=true VITE_API_URL=https://<service>.onrender.com npm run build

# Backend
cd backend
pip install -r requirements.txt
ENVIRONMENT=development uvicorn main:app --host 0.0.0.0 --port 8000

# Tests
pytest -q
```

Verify `/health`, `/docs`, CORS preflight, login, refresh, logout, protected routes, and both OAuth starts/callbacks.

## Troubleshooting

- **Blank GitHub Pages route:** confirm Pages uses Actions and the repository name/base matches `HireHub-vvitu`.
- **API blocked by CORS:** verify Render `FRONTEND_APP_URL` and `GITHUB_PAGES_ORIGIN` use the exact Pages origin.
- **OAuth redirect mismatch:** the provider registration must exactly match `/auth/oauth/{provider}/callback` on Render.
- **Database unavailable:** verify `MONGO_URL`, provider network allowlists, DNS, credentials, and database name.
- **Production secret refusal:** set strong values and `DEBUG=false`.
- **Local route works locally:** run the frontend without `GITHUB_PAGES=true` to retain `/` as the local Vite base.

## Returning to AIHub

Set `FRONTEND_APP_URL` and `API_PUBLIC_URL` to the AIHub frontend and backend URLs, update CORS, and add the old OAuth callback URIs. Set `VITE_API_URL` to the AIHub backend origin if it is not reached through same-origin nginx.
