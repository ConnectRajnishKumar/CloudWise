# CloudWise — Cloud Service Model & Cost Advisor

> Fundamental Cloud Computing (`25VA302`) — **ABES Cloud Hackathon 2026** | **Problem Statement 2**

CloudWise is a full-stack cloud advisory platform that helps startups and organisations select the most suitable **cloud service model** (`IaaS`, `PaaS`, `SaaS`), **deployment model** (`Public`, `Private`, `Hybrid`, `Community`), and **cost-effective provisioning strategy** based on their real workload profile.

All pricing uses **fictional ABES Cloud rates** for academic simulation only. No actual cloud billing occurs.

---

## 1. Project Overview

CloudWise allows users to:

1. Enter workload requirements (users, 24-hour RPS traffic curve, storage, egress transfer, OS-level control, campus data residency) or pick from 5 predefined traffic templates (`College ERP`, `Food Delivery`, `E-commerce`, `Social Media`, `Custom Traffic`).
2. Receive rule-based **IaaS / PaaS / SaaS** and **Public / Private / Hybrid / Community** recommendations with plain-English reasoning.
3. Calculate and compare monthly costs across **On-demand IaaS**, **Reserved IaaS**, **PaaS**, **SaaS**, and **On-premise** (with compute, storage, and transfer breakdowns).
4. Simulate **24-hour auto-scaling** comparing **Fixed (peak)** vs **Elastic** provisioning with a **1-hour scale-up delay**, over-provisioning waste %, savings, and **SLA breach hours**.
5. Save, view, edit, delete, and share scenarios with unique URLs (`/scenario/:id`) backed by **MongoDB Atlas**.
6. Compare any two saved scenarios side by side.
7. Explore all decision rules, formulas, parameters, and rates on the **How We Decide** page.
8. *(Bonus)* View the **Optimal Mixed Reserved + On-Demand IaaS plan**, a **48-month On-Premise Break-Even chart**, and **Export PDF** reports via native print styles.

---

## 2. Project Metadata

| Field | Value |
| :--- | :--- |
| Project Name | CloudWise — Cloud Service Model & Cost Advisor |
| Course | Fundamental Cloud Computing (`25VA302`) |
| Institution | ABES Engineering College |
| Problem Statement | Problem 2 |
| Student Name | Rajnish Kumar |
| Roll Number | `2500320100893` (read from `ROLL_NO` env var) |

---

## 3. System Parameters (`backend/config/cloudConfig.js`)

All parameters live in **one central configuration file** (`Object.freeze`) so nothing is hardcoded across modules:

| Parameter | Value |
| :--- | :--- |
| Target Utilisation | `70%` (`0.7`) |
| Minimum Instances | `1` |
| Scale-Up Delay | `1 hour` |
| Billing Period | `30 days` |
| Total Billing Hours | `720 hours` |

Instance calculation formula:

```text
instances = max(minInstances, ceil(requestsPerSecond / (instanceCapacity × targetUtilisation)))
```

---

## 4. Technology Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React 19, Vite, JavaScript, Tailwind CSS v4, React Router v7, Recharts, Lucide React, Axios |
| Backend | Node.js (>= 20), Express.js, Helmet, CORS, Express Rate Limit, Dotenv |
| Database | MongoDB Atlas (M0 Free Cluster), Mongoose ODM |
| Testing | Node built-in test runner (`node:test`, `node:assert/strict`) |
| Hosting | Frontend: Vercel (Free) · Backend: Render (Free) · Database: MongoDB Atlas M0 (Free) |
| Version Control | Git & GitHub |

---

## 5. Cloud Architecture

CloudWise uses a decoupled, stateless three-tier architecture:

1. **Presentation Layer (Vercel Free Plan):** Serves the compiled React SPA globally via CDN edge caching with SPA fallback routing (`frontend/vercel.json`).
2. **Application Layer (Render Free Plan):** Stateless Express REST API (`backend/server.js`) handling validation, rule-based recommendations, monthly cost calculation, and 24-hour auto-scaling simulation. Protected by `helmet`, strict CORS whitelist, `express-rate-limit` (`100` req / `15` min per IP on `/api`), and `trust proxy`.
3. **Data Layer (MongoDB Atlas M0):** Persists evaluated `Scenario` documents (`workloadInputs`, `recommendation`, `deploymentModel`, `costBreakdown`, `simulationResults`, timestamps) so data survives backend restarts.

---

## 6. Architecture Diagram

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTPS"| Vercel["Vercel Free Plan\n(React + Vite + Recharts SPA)"]
    Vercel -->|"REST API JSON — Axios + CORS"| Render["Render Free Plan\n(Node.js + Express API)"]
    subgraph Backend["CloudWise Backend Services"]
        direction TB
        Config["cloudConfig.js\n(Single Source of Truth)"]
        Rec["recommendationService.js"]
        Cost["costService.js"]
        Sim["scalingService.js"]
    end
    Render --> Config
    Render --> Rec
    Render --> Cost
    Render --> Sim
    Render -->|"Mongoose ODM — TLS"| Atlas[("MongoDB Atlas M0\n(Scenario Persistence)")]
```

> **Architecture Exports:** View or download the high-resolution diagram as [PNG (`docs/architecture.png`)](docs/architecture.png) or [PDF (`docs/architecture.pdf`)](docs/architecture.pdf). See also [docs/architecture.md](docs/architecture.md) for sequence diagrams and viva notes.

![CloudWise System & Cloud Architecture](docs/architecture.png)

---

## 7. Service Model Explanation & Decision Rules

Evaluated in strict priority order inside `backend/services/recommendationService.js`:

| Rule | Recommended Model | Condition | Explanation |
| :--- | :--- | :--- | :--- |
| `S1` | **IaaS** | `requiresOsControl = true` | Full OS access, custom kernel/drivers, direct VM control. |
| `S2` | **SaaS** | `prefersReadyMadeSoftware = true` **OR** (`users ≤ 25` AND `peakRps ≤ 30`) | Ready-made subscription removes server & runtime overhead. |
| `S3` | **PaaS** *(default)* | All other custom apps without OS-level control needs | Automatic scaling, managed patching, faster deployments. |

---

## 8. Deployment Model Explanation & Decision Rules

| Rule | Recommended Model | Condition | Explanation |
| :--- | :--- | :--- | :--- |
| `D1` | **Hybrid Cloud** | `mustRemainOnCampus = true` AND (`hybridWorkloadSplit = true` **OR** (`peakToAvgRatio ≥ 3.0` AND `dataTransferGB ≥ 200`)) | Keeps confidential data on campus while bursting elastic web load onto public cloud. |
| `D2` | **Private Cloud** | `mustRemainOnCampus = true` | Strict campus data residency and dedicated isolation. |
| `D3` | **Community Cloud** | `sharesWithInstitutions = true` | Shared cost and governance across partner institutions. |
| `D4` | **Public Cloud** *(default)* | All other workloads | Zero upfront hardware cost, rapid elasticity, pay-as-you-go pricing. |

---

## 9. Fictional ABES Cloud Rate Card

| Resource | Specification | Capacity | Price |
| :--- | :--- | :--- | :--- |
| **IaaS VM Small** | 2 vCPU, 4 GB RAM | 100 req/s | ₹4 / hour |
| **IaaS VM Medium** | 4 vCPU, 8 GB RAM | 200 req/s | ₹8 / hour |
| **IaaS VM Large** | 8 vCPU, 16 GB RAM | 400 req/s | ₹16 / hour |
| **Reserved IaaS** | Same as selected VM, billed all 720 hrs | Matches VM | **40% discount** |
| **PaaS Instance** | Scales 1 instance at a time | 150 req/s | ₹6 / hour |
| **SaaS Subscription** | Fully managed per user | Unlimited | ₹150 / user / month |
| **On-Premise Server** | ₹2,40,000 one-time ÷ 36 months | Dedicated | ₹6,666.67/mo + ₹3,000/mo maintenance |
| **Storage** | Persistent storage | Per GB | ₹2 / GB / month |
| **Outgoing Data Transfer** | Egress bandwidth | Per GB | ₹5 / GB |

---

## 10. Cost Calculation Formulas

All calculations run strictly on the backend (`backend/services/costService.js`):

- **Shared costs (added consistently across all 5 options):**
  - `storageCost = storageGB × 2`
  - `dataTransferCost = dataTransferGB × 5`
- **On-Demand IaaS:**
  - VM selected as the smallest tier covering `peakRps` in 1 instance at 70% utilisation (fallback: Large), or user override.
  - `computeCost = (Σ requiredInstances[0..23]) × vm.hourlyRate × 30`
- **Reserved IaaS:**
  - `reservedHourlyRate = vm.hourlyRate × (1 − 0.40)`
  - `computeCost = peakInstances × reservedHourlyRate × 720`
- **PaaS:**
  - `computeCost = (Σ requiredInstances[0..23]) × 6 × 30`
- **SaaS:**
  - `computeCost = users × 150`
- **On-Premise:**
  - `computeCost = (240000 / 36) + 3000 = ₹9,666.67/month`
- **Total Monthly Cost:** `computeCost + storageCost + dataTransferCost`
- **Bonus — Optimal Mixed IaaS:** Evaluates `reservedCount` from `0` to `peakInstances`, billing reserved capacity for all `720` hours and peak bursts on-demand for `30` days.
- **Bonus — Break-Even Analysis:** Compares cumulative spend over `48` months: `240000 + (3000 + storageCost + dataTransferCost) × month` vs `cheapestCloudTotal × month`.

---

## 11. Auto-Scaling Algorithm (`backend/services/scalingService.js`)

1. Compute required instances for each hour `h ∈ [0..23]`:
   `required[h] = max(1, ceil(rps[h] / (capacity × 0.7)))`
2. **Fixed Provisioning:** Keep `peakInstances = max(required)` running for all 24 hours.
3. **Elastic Provisioning (with 1-hour scale-up delay):**
   - Hour `0` starts warmed to `required[0]`.
   - When `required[h] > available[h]`:
     - Mark **SLA breach** (`deficit = required[h] − available[h]`).
     - Queue scale-up target to come online at hour `h + scaleUpDelayHours` (`h + 1`).
   - When `required[h] < available[h]`: scale down immediately to `required[h]`.
   - Billing counts running (`available`) instances per hour.
4. **Metrics reported:**
   - `fixedMonthlyCost`, `elasticMonthlyCost`
   - `moneySavedDaily`, `moneySavedMonthly`, `savingsPercentage`
   - `overProvisioningWastePct = ((fixedInstHrs − requiredInstHrs) / fixedInstHrs) × 100`
   - `slaBreachHours` and exact breached timestamps (`breachedHours`)

---

## 12. REST API Documentation

Base URL (local): `http://localhost:5000`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Returns `{ status, project, roll_no, problem, commit }` |
| `GET` | `/api/config` | Returns system parameters, rate card, 5 traffic templates, and decision rules |
| `POST` | `/api/estimate` | Evaluates workload JSON; returns `recommendation`, `costBreakdown`, `simulationResults` |
| `POST` | `/api/simulate` | Runs standalone 24-hour auto-scaling simulation (`paas` or `iaas`) |
| `POST` | `/api/scenarios` | Recomputes server-side and saves scenario to MongoDB (`201`) |
| `GET` | `/api/scenarios` | Lists all saved scenarios (newest first) |
| `GET` | `/api/scenarios/:id` | Retrieves a single saved scenario by ID |
| `PUT` | `/api/scenarios/:id` | Updates scenario inputs and recalculates all outputs server-side |
| `DELETE` | `/api/scenarios/:id` | Deletes a scenario permanently |
| `GET` | `/api/scenarios/compare/:id1/:id2` | Compares two saved scenarios side by side |

### Sample `GET /health` Response

```json
{
  "status": "ok",
  "project": "CloudWise",
  "roll_no": "YOUR_ROLL_NUMBER",
  "problem": 2,
  "commit": "7999db1"
}
```

### Sample `POST /api/estimate` Request

```json
{
  "name": "ABES College ERP",
  "templateId": "college_erp",
  "users": 800,
  "hourlyRps": [10,8,6,5,6,12,25,55,110,165,180,170,120,150,160,140,105,70,50,45,55,40,25,15],
  "storageGB": 250,
  "dataTransferGB": 120,
  "requiresOsControl": false,
  "mustRemainOnCampus": true
}
```

---

## 13. Local Installation Instructions

```powershell
# 1. Clone the repository
git clone <your-repo-url>
cd CloudWise

# 2. Backend setup (Windows PowerShell users may use npm.cmd if npm.ps1 is restricted)
cd backend
npm install
copy .env.example .env   # Fill in MONGODB_URI and ROLL_NO
npm test                 # Runs 18 automated unit & API integration tests
npm run dev              # Starts API on http://localhost:5000

# 3. Frontend setup (in a second terminal)
cd ..\frontend
npm install
copy .env.example .env   # Set VITE_API_BASE_URL=http://localhost:5000
npm run dev              # Starts Vite on http://localhost:5173
```

---

## 14. Environment Variables

**`backend/.env` (never commit):**
- `PORT` — server port (default `5000`)
- `NODE_ENV` — `development` or `production`
- `MONGODB_URI` — MongoDB Atlas M0 connection string
- `ROLL_NO` — your actual ABES roll number (returned by `GET /health`)
- `GIT_COMMIT` — optional override (Render provides `RENDER_GIT_COMMIT` automatically)
- `CLIENT_URL` — allowed CORS origin(s), comma-separated (e.g. `https://your-app.vercel.app`)

**`frontend/.env` (never commit):**
- `VITE_API_BASE_URL` — backend base URL (e.g. `http://localhost:5000` or your Render URL)

---

## 15. Deployment Instructions (Free Tier)

1. **MongoDB Atlas M0:** Create a free M0 cluster, add a DB user, allow `0.0.0.0/0` in Network Access, and copy the connection string.
2. **Render (Backend):** Connect your GitHub repo and use `render.yaml` (Root Directory: `backend`, `npm install`, `npm start`, health path `/health`). Add `MONGODB_URI`, `ROLL_NO`, and `CLIENT_URL`.
3. **Vercel (Frontend):** Import the same GitHub repo with Root Directory `frontend` (Vite preset; SPA rewrites handled by `frontend/vercel.json`). Set `VITE_API_BASE_URL` to your Render URL, deploy, then paste the live Vercel URL into Render's `CLIENT_URL`.

---

## 16. Zero-Cost Declaration

CloudWise uses **only free, credit-card-free tiers and open-source libraries**:
- React, Vite, Tailwind CSS, React Router, Recharts, Lucide React, Axios (MIT/open-source)
- Node.js, Express, Mongoose, Helmet, CORS, Express Rate Limit, Dotenv (open-source)
- GitHub Free, Vercel Hobby (Free), Render Free Web Service, MongoDB Atlas M0 Free Cluster
- No paid APIs, no payment gateways, and no real cloud provider billing accounts are used.

---

## 17. Scaling Explanation: Supporting 800 Simultaneous Users

How CloudWise handles **800 simultaneous users** cleanly:

1. **Edge-Cached Static Frontend (Vercel CDN):** Compiled HTML/JS/CSS bundles (split into `react`, `charts`, and `index` chunks) are served from global CDN edges, so the backend handles zero static asset load.
2. **Stateless REST API (Horizontal Scaling):** The Express backend stores **no user sessions or scenario state in RAM**. Multiple instances can run behind a load balancer without sticky sessions.
3. **Efficient Payloads & Rate Limiting:** Request bodies are capped at `100kb`, CORS blocks unauthorized origins, and `express-rate-limit` (`trust proxy` enabled) prevents single-IP abuse while keeping `/health` unthrottled.
4. **Compute & Database Sizing:**
   - Assuming 800 concurrent users generate ~10–25% active RPS (`80–200 req/s` peak):
     - **PaaS (`150` RPS, `105` effective RPS at 70%):** scales smoothly from `1` to `2` instances (`ceil(200 / 105) = 2`).
     - **IaaS VM Medium (`200` RPS, `140` effective RPS):** scales `1` to `2` instances; **VM Large (`400` RPS, `280` effective):** handles peak on `1` instance.
   - **MongoDB Atlas** uses Mongoose connection pooling by default, handling concurrent reads/writes efficiently. For sustained production loads above Atlas M0 limits, upgrading to a higher cluster tier and adding Redis read caching requires zero schema changes.
   - *Free-tier note:* Render free web services sleep after inactivity and have limited single-instance CPU/RAM; production 800-user SLA targets would use always-on horizontal replicas with auto-scaling enabled.

---

## 18. Repository & Live Demo Links

- **GitHub Repository:** https://github.com/ConnectRajnishKumar/CloudWise
- **Frontend Live URL (Vercel):** https://cloud-wise-gamma.vercel.app
- **Backend Live URL (Render):** https://cloudwise-backend-fq2b.onrender.com
- **Health Check URL:** https://cloudwise-backend-fq2b.onrender.com/health
- **Demo Video (Google Drive):** https://drive.google.com/file/d/1IcgHirDET720qybNmGn6Qlow8TjJ-jBh/view?usp=drivesdk

---

## 19. AI Tools Declaration

This project was developed with assistance from an AI coding assistant for architecture scaffolding, code generation, test design, and documentation drafting. Every module, formula, decision rule, API endpoint, and UI page was structured for clarity so the author can review, test, and explain all components independently during the technical viva.
