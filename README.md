# LandmarkNav

**A mobile-first, safety-first pedestrian navigation prototype**

LandmarkNav is a React Native and Expo navigation platform that combines destination search, walking-route data, GPS/heading/route geometry, optional camera preview, and an experimental vision pipeline to produce understandable navigation instructions. The application is designed around a core safety rule:

> Never present an uncertain visual match as a confident landmark instruction.

The repository contains a working local demo, provider abstractions, infrastructure manifests, and research/prototype components. Most route and place data is synthetic. Real-world navigation must not use the current demo as a field navigation system.

## 1. Project Overview

### Purpose

The project explores how non-technical users, including elderly users and tourists, can follow plain-language navigation instructions using:

- typed or voice destination input;
- GPS location and heading;
- walking-route progress;
- optional on-device camera preview;
- landmark matching and OCR evidence;
- relocalization and rerouting fallbacks.

### Implemented product scope

- Local Fastify API with strict Zod request validation.
- PostgreSQL persistence for routes, sessions, feedback, and landmark metadata.
- Redis-backed readiness and vision candidate caching.
- Expo/React Native Android-first mobile client.
- On-device camera preview that does not upload or persist frames by default.
- English and Hindi copy in the mobile UI.
- Text-to-speech and voice-destination integration.
- GPS-only localization, relocalization, rerouting, and arrival confirmation.
- Simulated multi-signal fusion and ARCore readiness logic.
- FastAPI vision pipeline with provider abstractions and rejection gates.
- Docker Compose, Prometheus, Grafana, OpenTelemetry, Terraform, Kubernetes, and GitHub Actions assets.

### Target users

- Non-technical pedestrians who need simple one-instruction-at-a-time guidance.
- Elderly users who need larger text, high contrast, speech, and accessible controls.
- Tourists who prefer landmark and turn explanations over traditional map-only interaction.
- Developers and evaluators testing local navigation, vision, and infrastructure prototypes.

## 2. Core Features

### User-facing features

- Onboarding and pedestrian-safety notice.
- Destination search and quick destination categories.
- Optional camera preview and camera/map view toggle.
- GPS accuracy and remaining-distance display.
- Repeat, pause, resume, and end-route controls.
- Manual arrival confirmation within a 15-meter threshold.
- Reroute after repeated off-route fixes.
- Relocalization fallback for poor GPS or route disagreement.
- English/Hindi language switching.
- Text-size, speech-speed, high-contrast, and camera privacy settings.
- Simulated Android sensor and voice/permission harness tests.

### API and backend features

- `/healthz`, `/readyz`, and Prometheus `/metrics` endpoints.
- UUID path validation.
- RFC 7807-style problem responses.
- Request IDs through `x-request-id`.
- Process-local rate limiting and idempotency caching.
- Route and session lifecycle management.
- GPS accuracy and route-corridor safety checks.
- Visual-match confidence, spatial consistency, and relocalization logic.
- PostgreSQL transactions for reroutes and session deletion.
- OpenAPI 3.1 contract in `docs/04-api/openapi.yaml`.

### Vision and ML features

- Provider-agnostic `VisionProvider` interface.
- Gemini/simulated, local CLIP/simulated, and simulated OCR providers.
- Base64 frame or feature-vector localization input.
- Image quality, similarity, ambiguity, spatial-distance, and heading-cone rejection gates.
- 3-second dwell stabilization.
- License-checked landmark ingestion.
- Geohash/H3-style tile retrieval and route-corridor prefetch.
- Redis cache with in-memory fallback.
- Confidence calibration, ECE, precision/recall, and false-confident-match reporting.
- OCR text is sanitized and treated only as inert evidence.

### Infrastructure features

- Docker Compose services for PostgreSQL/PostGIS/pgvector, Redis, API, vision, OpenTelemetry, Prometheus, and Grafana.
- Terraform modules for GCP network, IAM, GKE, Cloud SQL, Memorystore, storage, secrets, and monitoring.
- Kustomize base and dev/stage/prod overlays.
- ArgoCD manifests and a GitHub Actions deployment workflow.
- Default-deny Kubernetes network policies and pod security-oriented configurations.

## 3. Technology Stack

| Area | Technology |
|---|---|
| Mobile | React Native 0.88, React 19, Expo SDK 58, Expo Dev/Prebuild |
| Mobile UI | Expo Camera, Location, Speech, Speech Recognition, Linear Gradient, Blur |
| Mobile state | React hooks and in-component state |
| API | Node.js, TypeScript, Fastify 5 |
| API validation | Zod 4 |
| HTTP helpers | Fastify CORS and rate-limit plugins |
| Database | PostgreSQL 16, PostGIS, pgvector |
| Cache | Redis 7 |
| Metrics | prom-client, Prometheus |
| Tracing/export | OpenTelemetry Collector |
| Dashboards | Grafana |
| Vision | Python 3.12, FastAPI, Uvicorn, Pydantic/FastAPI models |
| Vision providers | Gemini-style HTTP adapter, local CLIP adapter, OCR/Tesseract adapter |
| Mobile build | Gradle, Android SDK, Hermes |
| Local containers | Docker and Docker Compose |
| Cloud infrastructure | Terraform, GCP, GKE, Cloud SQL, Memorystore, GCS, Secret Manager |
| Deployment | Kustomize, ArgoCD manifests, GitHub Actions OIDC |
| Testing | Node `node:test` with `tsx`, Pytest, HTTP TestClient |
| Load testing | k6 script |
| Documentation | Markdown and Mermaid |

## 4. System Architecture

### High-level architecture

```mermaid
flowchart LR
    User[Pedestrian] --> Mobile[Expo Mobile App]
    Mobile -->|GPS, heading, route requests| API[Fastify API]
    API -->|Routes and sessions| PG[(PostgreSQL\nPostGIS + pgvector)]
    API --> Redis[(Redis)]
    API --> Maps[Maps Provider Adapter\nSIMULATED or Google adapter]
    Mobile -. optional consent .-> Camera[On-device Camera Preview]
    Camera -. no default upload/persistence .-> Mobile
    Mobile -->|Feature/visual request only if wired| Vision[FastAPI Vision Service]
    Vision --> PG
    Vision --> Redis
    Vision --> VP[Vision/OCR Providers]

    API --> Prom[Prometheus]
    Vision --> Prom
    Prom --> Graf[Grafana]
    API --> OTel[OpenTelemetry Collector]
```

### Component interaction

```mermaid
sequenceDiagram
    actor User
    participant App as Mobile App
    participant API as Fastify API
    participant Repo as PostgreSQL Repository
    participant Maps as Maps Provider
    participant Vision as Vision Service

    User->>App: Enter or dictate destination
    App->>API: POST /v1/places/search
    API->>Maps: Search adapter
    Maps-->>API: Candidates or simulated fallback
    API-->>App: Candidate list
    App->>API: POST /v1/routes/walking
    API->>Repo: Save route JSON
    API-->>App: Walking route
    App->>API: POST /v1/sessions
    API->>Repo: Create session
    App->>App: Watch GPS and heading
    App->>API: POST /v1/localize
    API->>Repo: Validate route and session
    API-->>App: GPS/Fusion localization estimate
    opt Visual match accepted directly by API when enabled
        App->>API: Visual match and consent metadata
        API-->>App: Fused estimate or abstention
    end
```

The FastAPI vision service currently exposes its own pipeline, but the Fastify API does not call it over HTTP in the inspected implementation. Vision is a separate prototype service until an internal integration contract is added.

### Data flow

```mermaid
flowchart TD
    GPS[Device GPS Fix] --> Validate[Accuracy and timestamp validation]
    Heading[Device Heading] --> Fusion[Multi-signal fusion engine]
    Route[Stored or generated route] --> Fusion
    Frame[Optional consented frame or feature vector] --> Quality[Quality and license gates]
    Quality --> Match[Spatial and visual candidate matching]
    Match --> Fusion
    Validate --> Fusion
    Fusion -->|Uncertain or disagree| Relocalize[Request relocalization / GPS fallback]
    Fusion -->|Stable and validated| Instruction[Constrained instruction]
    Instruction --> TTS[Mobile TTS and accessible UI]
```

### Deployment architecture

```mermaid
flowchart LR
    Dev[Developer / GitHub Actions] --> Registry[Artifact Registry]
    Registry --> GKE[GKE Cluster]
    GKE --> APIK[LandmarkNav API]
    GKE --> VK[LandmarkNav Vision]
    GKE --> MIG[Migration Job]
    APIK --> SQL[(Cloud SQL PostgreSQL)]
    APIK --> RS[(Memorystore Redis)]
    VK --> SQL
    VK --> RS
    GKE --> SM[Secret Manager]
    GKE --> MON[Cloud Monitoring]
    Actions[GitHub Actions OIDC] --> GKE
```

`infra/terraform` and `infra/k8s` describe cloud infrastructure. A clean-state cloud deployment was not established or verified by this repository in the current environment; the Kustomize and Terraform manifests can be rendered/validated, but live GCP resources are not identified as deployed.

## 5. Project Directory Structure

```text
.
├── apps/
│   ├── api/
│   │   ├── migrations/             # PostgreSQL and extension migrations
│   │   └── src/
│   │       ├── domain/             # Geo, schemas, fusion, sequencing, state machine
│   │       ├── infra/              # Memory and PostgreSQL repositories
│   │       ├── providers/          # Simulated and Google Maps adapters
│   │       ├── test/               # API and scenario-matrix tests
│   │       ├── app.ts              # Fastify application and route handlers
│   │       ├── server.ts           # PostgreSQL/Redis server entry point
│   │       └── standalone.ts       # In-memory standalone server
│   ├── mobile/
│   │   ├── App.tsx                 # Mobile screens and navigation workflow
│   │   ├── android/                # Generated Expo native Android project
│   │   └── src/
│   │       ├── domain/             # Geo and safety domain logic/tests
│   │       ├── services/           # API and speech services
│   │       ├── ui/                 # Reusable themed UI components
│   │       └── features/           # Feature placeholders
│   └── vision/
│       ├── app/
│       │   ├── core/               # Geo and image-quality utilities
│       │   ├── pipeline/           # Cache, matching, ingestion, calibration, evaluation
│       │   ├── providers/          # Gemini, OpenCLIP, and OCR adapters
│       │   └── schemas/            # Vision dataclass models
│       └── tests/                  # Pytest pipeline and provider tests
├── infra/
│   ├── docker/                     # Compose, Prometheus, Grafana, OTel
│   ├── k8s/                        # Kustomize and ArgoCD manifests
│   └── terraform/                  # GCP Terraform modules and environments
├── docs/
│   ├── adr/                        # Architecture Decision Records
│   ├── diagrams/src/               # Mermaid sources
│   ├── diagrams/rendered/          # Rendered SVG diagrams
│   └── product and engineering docs
├── scripts/                        # Bootstrap, verification, load/DR helpers
├── tests/
│   ├── field-test-protocol.md
│   ├── e2e/                        # E2E documentation placeholder
│   └── load/k6-api-load.js
├── data/                           # Evaluation and seed placeholders
├── .github/workflows/              # CI, deployment, security, and release workflows
├── package.json                    # Monorepo scripts and workspaces
├── Makefile                        # GNU Make wrappers
├── run-all.bat / run-all.ps1       # Windows interactive runners
└── prompt.md                       # Original project delivery brief
```

## 6. Application Workflow

```mermaid
flowchart TD
    A[Launch app] --> B[Onboarding and safety notice]
    B --> C[Request optional camera and location permissions]
    C --> D[Search destination or choose a suggestion]
    D --> E[Select destination]
    E --> F[Create simulated or provider-backed route]
    F --> G[Create navigation session]
    G --> H[Watch GPS, heading, and route progress]
    H --> I{Location reliable and on route?}
    I -->|No| J[Relocalization or reroute guidance]
    I -->|Yes| K[Speak and display current instruction]
    J --> H
    K --> L{Within 15 m?}
    L -->|No| H
    L -->|Yes| M[Require manual arrival confirmation]
    M --> N[End session and show arrival screen]
```

The mobile app currently tracks location while the navigation screen is active. It reroutes after two repeated off-route fixes. Arrival is not automatically declared; the user must confirm arrival within 15 meters.

## 7. Database Design

### PostgreSQL/PostGIS/pgvector

The Compose database is PostgreSQL 16 with:

- PostGIS for geographic geometry.
- pgvector for embedding vectors.
- Redis for cache and readiness.

### Migration 001 tables

| Table | Purpose | Important fields |
|---|---|---|
| `demo_routes` | JSON route documents | `route_id`, `route_json`, `created_at` |
| `navigation_sessions` | Active, paused, or updated navigation sessions | `session_id`, `route_id`, `state`, timestamps |
| `navigation_feedback` | Minimal user feedback | `feedback_id`, `session_id`, `category`, `comment`, `created_at` |

`navigation_sessions.route_id` references `demo_routes.route_id`. Feedback references sessions with `ON DELETE CASCADE`. Session state is constrained to `active` or `paused` in migration 001; later API domain types add additional navigation-state values used in local state logic.

### Migration 002 table

`landmarks` stores:

- `landmark_id` primary key;
- name and latitude/longitude;
- PostGIS `geom Point(4326)`;
- H3-style/geohash text keys;
- a 512-dimensional pgvector embedding;
- OCR tokens and visual tags;
- provenance JSON;
- active flag and timestamps.

Indexes include:

- GiST index on `geom`;
- indexes on H3 and geohash fields;
- HNSW cosine index on `embedding`.

### ER diagram

```mermaid
erDiagram
    DEMO_ROUTES ||--o{ NAVIGATION_SESSIONS : has
    NAVIGATION_SESSIONS ||--o{ NAVIGATION_FEEDBACK : receives
    LANDMARKS {
        text landmark_id PK
        text name
        double latitude
        double longitude
        geometry geom
        text h3_index
        text geohash
        vector embedding
        text[] ocr_tokens
        jsonb provenance
    }
    DEMO_ROUTES {
        uuid route_id PK
        jsonb route_json
        timestamptz created_at
    }
    NAVIGATION_SESSIONS {
        uuid session_id PK
        uuid route_id FK
        text state
        timestamptz created_at
        timestamptz updated_at
    }
    NAVIGATION_FEEDBACK {
        uuid feedback_id PK
        uuid session_id FK
        text category
        text comment
        timestamptz created_at
    }
```

## 8. API Documentation

The Fastify API uses no authentication and is not intended for public exposure. The mobile app sends `x-device-id: mobile-anonymous-local` as a best-effort local identifier.

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| `GET` | `/healthz` | Basic liveness response | None |
| `GET` | `/readyz` | Database/cache readiness response | None |
| `GET` | `/metrics` | Prometheus metrics | None |
| `POST` | `/v1/places/search` | Search SIMULATED or adapter-backed destination candidates | None |
| `POST` | `/v1/routes/walking` | Create a route and persist it | None |
| `GET` | `/v1/routes/{routeId}` | Retrieve a stored route | None |
| `POST` | `/v1/sessions` | Create a navigation session | None |
| `PATCH` | `/v1/sessions/{sessionId}` | Update session state or reroute reference | None |
| `DELETE` | `/v1/sessions/{sessionId}` | Delete a session and unreferenced route | None |
| `POST` | `/v1/localize` | GPS/multi-signal localization estimate | None |
| `POST` | `/v1/feedback` | Submit a feedback category and optional comment | None |

### Important request shapes

Place search:

```json
{
  "query": "quiet park",
  "sessionToken": "optional",
  "near": {
    "latitude": 12.9716,
    "longitude": 77.5946
  }
}
```

Walking route:

```json
{
  "origin": { "latitude": 12.97, "longitude": 77.59 },
  "destination": { "latitude": 12.975, "longitude": 77.596 },
  "language": "en"
}
```

Create session:

```json
{
  "routeId": "00000000-0000-4000-8000-000000000000",
  "visualConsent": false
}
```

Localize:

```json
{
  "sessionId": "00000000-0000-4000-8000-000000000000",
  "location": { "latitude": 12.97, "longitude": 77.59 },
  "horizontalAccuracyMeters": 5,
  "headingDegrees": 90,
  "visualConsent": false,
  "capturedAt": "2026-12-06T13:54:24Z"
}
```

Mutating routes, sessions, and feedback support optional `Idempotency-Key` headers. Validation failures use `application/problem+json`. The default body limit is 64 KiB, request timeout is 10 seconds, and the in-memory rate limit is 120 requests per IP per minute.

### Vision API

| Method | Endpoint | Description | Authentication |
|---|---|---|---|
| `GET` | `/healthz` | Provider and recognition status | None |
| `GET` | `/readyz` | Cache/store readiness | None |
| `POST` | `/v1/localize` | Visual localization or 503 fallback | None |
| `POST` | `/v1/ingest` | License-check and ingest a landmark | None |
| `POST` | `/v1/prefetch` | Prewarm corridor tile cache | None |
| `POST` | `/v1/evaluate` | Run synthetic evaluation benchmark | None |

Visual localization is disabled unless `FEATURE_VISUAL_LOCALIZATION=true`. The Compose vision environment does not currently enable it.

### Known mobile/API contract mismatch

The current mobile `api.ts` implementation calls some routes that are not implemented by Fastify:

- mobile uses `/v1/routes`;
- mobile uses `/v1/navigation/sessions`;
- mobile uses `/v1/navigation/sessions/{sessionId}/localize`;

The Fastify implementation uses `/v1/routes/walking`, `/v1/sessions`, `/v1/sessions/{sessionId}`, and `/v1/localize`. The mobile service catches these failures and uses local SIMULATED fallbacks. This mismatch is a known integration gap and not a claim of an end-to-end live mobile/API session.

## 9. Installation and Setup

### Prerequisites

- Windows, macOS, or Linux.
- Node.js 22 or newer is used by the GitHub workflows; npm.
- Docker and Docker Compose for the full local stack.
- Android Studio/SDK for native Android builds.
- Python 3.12 for the vision service.
- Optional GNU Make on systems that use Make wrappers.
- Optional k6 for load tests.
- Optional Terraform and kubectl for infrastructure validation.

### Clone and bootstrap

```powershell
git clone <repository-url>
cd nurture.io
npm ci
npm run bootstrap
```

The bootstrap script copies `.env.example` to `.env` only if `.env` is absent.

### Environment setup

Use `.env.example` as the local template. Never put privileged provider keys in the mobile application or commit real secrets.

### Standalone API

```powershell
npm run typecheck --workspace=@landmarknav/api
npm run build --workspace=@landmarknav/api
npm run start:standalone --workspace=@landmarknav/api
```

The standalone API defaults to port 3002 and falls back to 3000 if the default port is unavailable.

### Full Docker Compose stack

```powershell
npm run up
```

Stop the stack:

```powershell
npm run down
```

This builds/starts PostgreSQL/PostGIS/pgvector, Redis, migrations, the API, vision, OpenTelemetry, Prometheus, and Grafana.

### Mobile app

```powershell
npm run start --workspace=@landmarknav/mobile
npm run start:web --workspace=@landmarknav/mobile
npm run android --workspace=@landmarknav/mobile
```

The Android native project may also be prebuilt and compiled:

```powershell
Push-Location apps/mobile
npx expo prebuild --platform android --no-install
Pop-Location

apps/mobile/android/gradlew.bat -p apps/mobile/android assembleDebug
```

The repository includes `build-apk.bat` and `run-all.bat` Windows helpers.

### Vision service

The current Docker image runs `VISION_MODE=SIMULATED`. For direct Python execution:

```powershell
cd apps/vision
py -3.12 -m venv .venv
.venv/Scripts/python -m pip install -r requirements-dev.txt
.venv/Scripts/python -m pytest
.venv/Scripts/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## 10. Environment Variables

### Root and Compose variables

| Variable | Purpose | Required |
|---|---|---|
| `POSTGRES_PASSWORD` | PostgreSQL and migration credential | Required for Compose |
| `POSTGRES_PORT` | Host port for PostgreSQL | Optional; default `5432` |
| `REDIS_PASSWORD` | Redis authentication password | Required for Compose |
| `API_PORT` | Host port for Fastify API | Optional; default `3000` |
| `GRAFANA_USER` | Grafana administrator name | Optional; default `admin` |
| `GRAFANA_PASSWORD` | Grafana administrator password | Optional with development default |
| `MAPS_PROVIDER` | Server provider mode | Required by server as `simulated` in local mode |
| `GOOGLE_MAPS_API_KEY` | Optional Google Maps adapter credential | Optional; server-side only |
| `EXPO_PUBLIC_API_URL` | Mobile API base URL | Optional in development; required for reliable physical-device builds |

### API process variables

| Variable | Purpose | Required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | Required by `server.ts` |
| `REDIS_URL` | Redis connection URL | Required by `server.ts` |
| `HOST` | Fastify listen address | Optional; default `0.0.0.0` |
| `PORT` | Fastify listen port | Optional; default `3000` |
| `CORS_ORIGIN` | Comma-separated CORS origins | Optional |
| `ENABLE_VISUAL_FUSION` | Enables visual-match input in the API | Optional; default false |
| `GOOGLE_MAPS_API_KEY` | Google Maps provider credential | Optional |

### Vision process variables

| Variable | Purpose | Required |
|---|---|---|
| `VISION_MODE` | Vision service mode | Optional; must support `SIMULATED` |
| `FEATURE_VISUAL_LOCALIZATION` | Enables visual localization endpoints | Optional; default false |
| `VISION_PROVIDER` | `gemini`, `local_clip`, `simulated`, or `mock` | Optional; default `gemini` |
| `OCR_MODE` | OCR provider mode | Optional; default `SIMULATED` |
| `GEMINI_API_KEY` | Gemini provider credential | Optional |
| `GOOGLE_API_KEY` | Alternative Gemini credential | Optional |
| `REDIS_URL` | Vision candidate cache Redis URL | Optional |

Provider credentials must be restricted and managed outside source control. The mobile app must not contain them.

## 11. Execution Guide

### Verification

```powershell
npm run verify
npm run verify --workspace=@landmarknav/api
npm run verify --workspace=@landmarknav/mobile
```

The API verification includes typecheck, 31 tests, and build. The mobile verification includes typecheck and 15 tests. The repository verification also validates YAML and runs an audit-disposition script.

At the latest executed repository verification, API and mobile verification passed, but `npm run verify` stopped at `scripts/audit-check.mjs` because newly detected root advisories for `cross-spawn`, `dompurify`, `terser`, and `ws` were outside the script's existing accepted Expo/Metro package list. The repository-wide verification is therefore not currently green. The latest executed vision suite passed 29 Pytest tests in a Python 3.12 container.

### Vision tests

```powershell
cd apps/vision
python -m pytest
```

### Infrastructure validation

```powershell
terraform fmt -check -recursive infra/terraform
node scripts/verify-phase2-infra.mjs
kubectl kustomize infra/k8s/overlays/dev
kubectl kustomize infra/k8s/overlays/stage
kubectl kustomize infra/k8s/overlays/prod
```

### Load test

```powershell
k6 run tests/load/k6-api-load.js
```

Set `API_URL` if the API is not on `http://localhost:3000`:

```powershell
$env:API_URL="http://localhost:3000"
k6 run tests/load/k6-api-load.js
```

### Interfaces

| Interface | Local URL |
|---|---|
| Fastify API health | `http://localhost:3000/healthz` |
| Fastify readiness | `http://localhost:3000/readyz` |
| API Prometheus metrics | `http://localhost:3000/metrics` |
| Vision health | `http://localhost:8000/healthz` |
| Prometheus | `http://localhost:9090` |
| Grafana | `http://localhost:3001` |
| Expo web | `http://localhost:8081` |

## 12. Testing

### Implemented test areas

| Suite | Framework | Coverage |
|---|---|---|
| API unit/integration | Node `node:test` + Fastify `inject` | Health, validation, routes, sessions, localization, rerouting, visual rejection, feedback |
| API scenario matrix | Node `node:test` | GPS drift, urban canyon, heading reversal, visual disagreement, sequencing, ARCore fallback |
| Mobile domain | Node `node:test` | Geometry, arrivals, relocalization, landmark instructions, AR readiness |
| Mobile simulated harness | Node `node:test` | Permission, GPS, TTS, voice input, offline transition |
| Vision | Pytest/FastAPI TestClient | API, cache, calibration, evaluation, ingestion/license checks, matching gates, providers, engine |

The vision suite can be executed in a disposable Python 3.12 container. At the latest local verification, 29 vision tests passed.

No real Android/emulator runtime flow or field-test dataset is identified as completed in the repository evidence.

## 13. Deployment

### Docker

The Compose stack provides a loopback-bound local environment. The API, database, Redis, and monitoring ports are only published to `127.0.0.1` except Redis, where the Compose file does not publish a host port.

### Terraform

Terraform modules target GCP and GKE in `dev`, `stage`, and `prod`. Required setup includes:

- GCS remote-state bucket and backend configuration;
- Google provider credentials;
- required project APIs;
- environment-specific `terraform.tfvars`;
- separate project identities and least-privilege service accounts.

The repository includes backend examples but not populated cloud credentials or state.

### Kubernetes

The Kustomize base includes API and vision deployments, services, HPAs, PDBs, service accounts, migration jobs, ingress, External Secrets resources, and network policies. Overlays target separate namespaces:

- `landmarks-dev`;
- `landmarks-stage`;
- `landmarks-prod`.

### CI/CD

GitHub Actions workflows cover API, mobile, vision, documentation, infrastructure, security, deployment, and releases. The deployment workflow uses OIDC Workload Identity Federation and applies Kustomize overlays after migration jobs.

The deployment workflow is a configured pipeline, not evidence that a cloud cluster was deployed successfully in this repository environment.

## 14. Security

Implemented or coded controls include:

- strict Zod/Pydantic input and output validation;
- RFC 7807-style problem responses;
- request IDs and request timeouts;
- redaction for authorization/cookie/comment log fields;
- process-local rate limiting;
- optional idempotency coalescing;
- loopback-bound local ports;
- read-only container filesystems and dropped container capabilities;
- non-root vision container user;
- default-deny and restricted-style Kubernetes network policies;
- Secret Manager and External Secrets manifests;
- no raw camera image persistence by default;
- OCR text sanitization and untrusted-evidence treatment;
- fail-closed landmark provenance/license checks;
- visual confidence, spatial, heading, and hysteresis rejection gates;
- GPS-only fallback if visual evidence is unavailable or uncertain;
- formal documentation of API versus build-tool dependency audit findings.

Not yet established:

- public authentication and authorization;
- Play Integrity/App Attestation integration;
- verified Google Maps legal terms and attribution review;
- named vulnerability response owners and SLAs;
- real cloud secret values and production credentials;
- public TLS/ingress certificates;
- field-evaluated safety thresholds;
- a complete field dataset and privacy/legal review.

## 15. Error Handling and Limitations

- Place and route fixtures are synthetic unless a provider adapter is supplied and valid.
- The Google provider is an adapter, not a verified production Maps integration.
- The vision Docker image is disabled for visual localization by default.
- Provider and calibration values in the vision code are prototype values, not field-calibrated.
- Raw camera frames are not designed to be persisted; a diagnostic capture system would require separate consent and retention controls.
- Redis is used for readiness and vision caching, but API rate limiting/idempotency remain process-local.
- API replica scaling requires moving idempotency/rate-limit state to a shared store.
- The mobile/API endpoint mismatch described above is unresolved.
- Mobile offline fallbacks may be explicitly SIMULATED and must not be presented as real routes.
- `gpsOnlyOfflineInstruction` is not a substitute for a verified pedestrian route.
- No real landmark, field, or crowd dataset is included.
- Google-derived imagery or embeddings must not be persisted until licensing is verified.
- No license file is present in the repository.
- The repository contains no production author/maintainer metadata.
- Cloud deployment, live dashboards, and real GKE/GitOps operation are infrastructure assets rather than verified live deployments unless external evidence exists.

## 16. Future Improvements

- Align mobile route, session, and localization endpoints with the Fastify contract.
- Add contract tests between mobile and the OpenAPI specification.
- Integrate Redis-backed distributed rate limits and idempotency.
- Add short-lived device authentication and attestation.
- Complete real Android/emulator runtime testing.
- Add a real consented and location/session-separated vision dataset.
- Set a reviewed false-confident-match release threshold.
- Complete Google Maps terms, attribution, caching, and retention review.
- Complete ARCore Geospatial coverage and licensing evaluation for target regions.
- Integrate database-backed ingestion instead of the vision service's in-memory store.
- Connect vision and API providers over an authenticated internal contract.
- Run k6, field, privacy, accessibility, and disaster-recovery validations in a controlled environment.
- Replace prototype mock provider values with licensed, measured implementations.

## 17. Contribution Guidelines

Before contributing:

1. Read `AGENTS.md`, `docs/PROGRESS.md`, and relevant ADRs.
2. Check the current phase and Definition of Done before crossing a delivery gate.
3. Keep changes scoped and update directly related documentation.
4. Add tests for behavior or bug fixes.
5. Mark mocks and synthetic capabilities explicitly as `SIMULATED`.
6. Do not commit `.env`, credentials, raw camera images, or unlicensed reference imagery.

For documentation changes:

- edit Mermaid sources in `docs/diagrams/src/`;
- run `npm run diagrams`;
- do not hand-edit generated SVG files.

Use Conventional Commit prefixes such as `feat:`, `fix:`, `docs:`, `infra:`, `test:`, or `chore:`.

## 18. License

No license file was found in the repository root or project packages. The repository is therefore not accompanied by an identified open-source license in the current codebase.

## 19. Author and Acknowledgements

No package author or maintainer metadata was identified in `package.json` or the workspace manifests. No individual author or organization is documented in the repository for attribution purposes.

External components used or configured include Expo/React Native, Fastify, PostgreSQL/PostGIS/pgvector, Redis, FastAPI, Prometheus, Grafana, OpenTelemetry, Terraform, GKE, and GitHub Actions. Their respective licenses and notices should be reviewed during distribution.
