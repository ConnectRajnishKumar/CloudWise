# CloudWise — Cloud Service Model & Cost Advisor

Fundamental Cloud Computing (`25VA302`) — ABES Cloud Hackathon 2026 (Problem Statement 2).

> **Note:** This repository is being built step-by-step in phases. Currently at **Phase 1: Project Setup & Folder Structure**. Complete documentation, architecture diagram, API reference, formulas, and deployment instructions will be finalized in Phase 14.

## Project Structure

```text
CloudWise/
|-- frontend/          # React + Vite + Tailwind CSS client (independent)
|   |-- src/
|   |   |-- components/
|   |   |-- pages/
|   |   |-- layouts/
|   |   |-- services/
|   |   |-- hooks/
|   |   |-- utils/
|   |   |-- App.jsx
|   |   |-- main.jsx
|   |-- .env.example
|-- backend/           # Node.js + Express + Mongoose REST API (independent)
|   |-- config/
|   |-- controllers/
|   |-- models/
|   |-- routes/
|   |-- services/
|   |-- middleware/
|   |-- utils/
|   |-- server.js
|   |-- .env.example
|-- docs/              # Diagrams & viva notes
|-- .gitignore
|-- README.md
```
