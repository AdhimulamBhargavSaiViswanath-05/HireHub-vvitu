<p align="center">
  <img src="frontend/public/hirehub-logo.png" alt="HireHub | VVIT" width="200" />
</p>

<h1 align="center">HireHub | VVIT</h1>

<p align="center">
  <strong>Precision in Placement. Excellence in Careers.</strong>
</p>

<p align="center">
  Campus placement portal for <strong>Vasireddy Venkatadri Institute of Technology (VVIT)</strong>
</p>

---

## What is HireHub?

HireHub is VVIT’s placement platform. It connects **students**, **CDS members**, **CDS directors**, and **counselors** in one workflow—from drive creation and approvals through applications, rounds, and final selection.

Instead of WhatsApp groups and spreadsheets, HireHub keeps campus placement work in a single product with clear role boundaries and an approval trail.

| Role | What they do |
|------|----------------|
| **Student** | Browse eligible drives, apply, track rounds, view final results |
| **CDS Member** | Create drives, post updates, advance selection rounds |
| **CDS Director** | Approve / reject drives, oversee decisions, create live drives |
| **Counselor** | Verify students and support placement readiness |

> Product UI often says **CDS**; code uses **CDC** (`cdc_member`, `cdc_director`). Same role family.  
> Domain SSOT: **Drive** (Mongo `drives`).

---

## Quick start (local)

```bash
# One command — backend + frontend (recommended)
./scripts/dev.sh

# Skip reinstalling deps on later runs
./scripts/run_tests.sh   # optional gate
./scripts/dev.sh --no-install
```

Then open:
- App: http://localhost:5173  
- API: http://localhost:8000  
- API docs: http://localhost:8000/docs  
- Feature guide: http://localhost:5173/docs/features/EXTERNAL_APPLICATION_TRACKING  

Stop with **Ctrl+C**. Logs: `scripts/.dev-logs/`.

Manual (two terminals) if you prefer:

```bash
# Backend
cd backend
python3 main.py          # http://localhost:8000

# Frontend (another terminal)
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Copy `.env.example` → `.env` and fill Mongo / OAuth / secrets. For local Vite, use `MONGO_URL=mongodb://localhost:27017` and leave `VITE_API_URL` empty or set `http://localhost:8000` (the `dev.sh` script sets it automatically).

---

## Documentation

In-app **User Guide** (markdown portal with Mermaid workflows):

- Landing page **?** → opens `/docs` in a new tab  
- Source: [`docs/`](./docs/) (`nav.json` + markdown)

```bash
# Local
http://localhost:5173/docs
```

---

## Tests (before production)

```bash
pip install -r backend/requirements.txt
pip install -r tests/requirements.txt

./scripts/run_tests.sh    # readable unit + contract + smoke + api gate
```

See [`tests/README.md`](./tests/README.md).

---

## Docker deploy

```bash
cp .env.example .env   # configure MONGO_URL, SECRET_KEY, OAuth, URLs
./deploy.sh
# or
docker compose up -d --build
```

| Service | Default |
|---------|---------|
| Frontend | http://localhost:9080 |
| Docs portal | http://localhost:9080/docs |
| Backend API | http://localhost:9020 |
| API Swagger | http://localhost:9020/docs |

Keep `VITE_API_URL` empty for Docker so nginx proxies `/api`, `/auth`, and `/queries`.

## Independent cloud deployment

For GitHub Pages + Render setup, environment variables, OAuth provider registrations,
MongoDB configuration, and manual deployment steps, see
[GitHub Pages + Render Deployment](./docs/deployment/GITHUB_PAGES_RENDER_DEPLOYMENT.md).

---

## Repo map

```text
HireHub-vvitu/
  backend/     FastAPI + MongoDB
  frontend/    React (Vite) + MUI
  docs/        User Guide markdown (docs portal)
  tests/       pytest unit / api / contracts / smoke
  scripts/     run_tests.sh
  deploy.sh    Docker build & start
```

---

## Stack

- **Frontend:** React, Vite, MUI  
- **Backend:** FastAPI, PyMongo  
- **Auth:** JWT (8h + silent refresh), Google / Microsoft OAuth  
- **Data:** MongoDB  

---

<p align="center">
  © HireHub | VVIT — Precision in Placement. Excellence in Careers.
</p>
