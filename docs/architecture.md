# CloudWise Architecture & Technical Viva Notes

## 1. System Architecture Diagram

```mermaid
flowchart TB
    Client["Browser Client\n(Desktop / Mobile)"]

    subgraph Edge["Frontend Hosting — Vercel (Free)"]
        SPA["React 19 + Vite + Tailwind v4\nReact Router + Recharts + Axios"]
    end

    subgraph API["Backend Hosting — Render (Free)"]
        Express["Express.js REST API\n(Helmet, CORS, Rate Limit, Trust Proxy)"]
        Validate["validateWorkload.js\n(Input & ObjectId Validation)"]
        Cfg["cloudConfig.js\n(Frozen Parameters, Rate Card, Templates)"]
        Rec["recommendationService.js\n(Rules S1–S3, D1–D4)"]
        Cost["costService.js\n(5 Models + Mixed IaaS + Break-Even)"]
        Sim["scalingService.js\n(24h Fixed vs Elastic, 1h Delay)"]
        Err["errorHandler.js\n(Centralised 400/404/500 JSON)"]
    end

    subgraph DB["Database — MongoDB Atlas M0 (Free)"]
        Mongo[("scenarios Collection\n(Mongoose Schema + Timestamps)")]
    end

    Client -->|HTTPS| SPA
    SPA -->|JSON REST| Express
    Express --> Validate
    Validate --> Rec
    Validate --> Cost
    Validate --> Sim
    Rec --> Cfg
    Cost --> Cfg
    Sim --> Cfg
    Express -->|CRUD & Compare| Mongo
    Express --> Err
```

## 2. Estimate & Save Request Sequence

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React Frontend
    participant BE as Express Backend
    participant DB as MongoDB Atlas

    U->>FE: Enter workload + pick template + click Save
    FE->>BE: POST /api/scenarios (workload JSON)
    BE->>BE: validateWorkloadInput()
    BE->>BE: generateRecommendation()
    BE->>BE: calculateMonthlyCosts()
    BE->>BE: simulateAutoScaling()
    BE->>DB: Scenario.create(recomputed doc)
    DB-->>BE: Saved document (_id, timestamps)
    BE-->>FE: 201 Created (full scenario JSON)
    FE-->>U: Navigate to shareable /scenario/:id
```

## 3. Quick Viva Q&A Cheat Sheet

- **Why keep `cloudConfig.js` separate?**
  Single source of truth (`Object.freeze`). Changing `targetUtilisation` or any ABES Cloud price automatically updates recommendations, cost calculations, auto-scaling simulations, and the live **How We Decide** UI via `GET /api/config`.
- **Why recompute costs on the backend during `POST`/`PUT /api/scenarios`?**
  Security & data integrity — clients cannot spoof cheaper costs by modifying browser requests.
- **Why does `GET /api/scenarios/compare/:id1/:id2` come before `GET /api/scenarios/:id` in `scenarioRoutes.js`?**
  Express matches routes top-to-bottom. Placing `/:id` first would treat `"compare"` as a MongoDB ObjectId.
- **What causes SLA breach hours in the Auto-Scaling Simulator?**
  The `1-hour` scale-up delay: when traffic spikes above currently running capacity at hour `h`, new instances are requested immediately but only become available at hour `h + 1`, leaving a deficit during hour `h`.
- **Why did we add `app.set('trust proxy', 1)`?**
  Render routes incoming traffic through a reverse proxy. Without `trust proxy`, `express-rate-limit` would see the proxy's IP for all users instead of each user's real IP.
- **How is zero-cost compliance guaranteed?**
  Only open-source libraries and free tiers (Vercel Hobby, Render Free, MongoDB Atlas M0) are used — no credit card required anywhere.
