<div align="center">
<img src="https://raw.githubusercontent.com/Arize-ai/phoenix-assets/main/logos/Phoenix/phoenix.svg" width="120" alt="Phoenix Logo" />
  <h1>ArthaVest: Trust-First Observable Agent</h1>
  <p><strong>A multi-agent financial analyst that knows when to WAIT. Prepared for the Finance theme of Gemini 4 Sprints - Hyderabad Edition.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Google-Vertex%20AI-4285F4?style=for-the-badge&logo=googlecloud" alt="Vertex AI" />
    <img src="https://img.shields.io/badge/Arize-Phoenix-F8F9FA?style=for-the-badge&logo=arize" alt="Arize" />
    <img src="https://img.shields.io/badge/LLM-Google%20Gemini-1A73E8?style=for-the-badge" alt="Gemini" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react" alt="React" />
    <img src="https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi" alt="FastAPI" />
  </p>
</div>

- **Live demo:** https://arthvest.vercel.app/
- **Demo video:** https://youtu.be/dRwCAKsRT8E

> **Not financial advice.** ArthaVest is an educational prototype. Its output can be wrong or out of date. Do your own research or consult a registered adviser before investing.

---

## 💡 Inspiration & The Problem
In the fast-paced world of financial markets, existing AI trading agents have a dangerous flaw: **they always want to trade.** They are programmed to find patterns even when there is only noise. 

In real-world finance, *no action is often the best action.* Existing autonomous agents lack the necessary "WAIT discipline" and frequently hallucinate trades when the market is uncertain. Worse, they lack transparency—when they lose money, you don't know why.

## 🎯 Our Solution
**ArthaVest** is a trust-first autonomous financial agent built around the **WAIT discipline**. It doesn't just blindly suggest trades; it combines economic, news and market context with four specialist agents, then has a debate agent challenge their consensus. Trades that cannot meet the validator's price-level and risk-reward rules become **WAIT**.

It uses **Google Gemini** for reasoning, **LangGraph** for orchestration and **Arize Phoenix** for tracing and evaluation, so decisions can be inspected.

---

## 📂 Project Repository Structure
The repository is organized into a clean monorepo containing both the React frontend and Python FastAPI backend at the root level:

```bash
arthvest-gemini-sprint\
├── backend\                # Python FastAPI Backend & LangGraph Agent logic
│   ├── app\                # FastAPI application & Multi-Agent systems
│   │   ├── agents\         # Specialist agents (Technical, Fundamental, Sentiment, etc.)
│   │   ├── api\            # API Routes
│   │   ├── core\           # Configs, Model router, and Phoenix MCP client
│   │   └── db\             # SQLAlchemy models
│   ├── deploy\             # Google Cloud Vertex AI deployment scripts
│   ├── eval\               # Evaluation dataset and experiment runs
│   ├── frontend\           # Static compiled fallback frontend files
│   └── requirements.txt    # Python dependencies
├── frontend\               # React 19 + TypeScript + Vite 8 + Tailwind CSS Client
│   ├── src\                # Source files
│   │   ├── components\     # Reusable layout and panel components
│   │   ├── context\        # Auth & WebSocket contexts
│   │   ├── pages\          # Dashboard, Discovery, Analysis, Logs, Evals
│   │   └── services\       # Axios API client configurations
│   ├── package.json        # Frontend NPM package configuration
│   └── vite.config.ts      # Vite configuration & proxy settings
└── README.md               # Shared project README
```

---

## 🏗️ Technical Architecture & Key Integration Flows

ArthaVest is built on a modern, enterprise-grade agentic stack:
- **LLM Engine:** Google Gemini, routed by task in `backend/app/core/model_router.py`:
  - *Vertex AI (`USE_VERTEX=true`):* `gemini-2.5-flash` for faster tasks; `gemini-2.5-pro` for planning, debate, decisions and the prompt improver.
  - *Gemini API key (`USE_VERTEX=false`):* `gemini-3.1-flash-lite` for every task.
- **Agent Orchestration:** LangGraph (StateGraph DAG).
- **Deployment:** A Dockerfile for the FastAPI backend, plus an optional Vertex AI Agent Engine script.
- **Observability:** Arize Phoenix Cloud (OTel Tracing + Spans).
- **Self-Improving Loop:** rejected or low-confidence decisions are used to draft a prompt patch, versioned in Phoenix over MCP and tagged after human approval.

### 🧠 The Decision Graph (LangGraph Workflow)

```mermaid
graph TD
    %% Styling
    classDef primary fill:#4285F4,stroke:#fff,stroke-width:2px,color:#fff
    classDef secondary fill:#34A853,stroke:#fff,stroke-width:2px,color:#fff
    classDef warning fill:#FBBC05,stroke:#fff,stroke-width:2px,color:#000
    classDef danger fill:#EA4335,stroke:#fff,stroke-width:2px,color:#fff
    classDef external fill:#F8F9FA,stroke:#DADCE0,stroke-width:2px,color:#202124
    
    A[Market Data Ingestion]:::primary --> B{Specialist Agents Vote}:::warning
    B -->|Technical| C[Consensus Builder]
    B -->|Fundamental| C
    B -->|Sentiment| C
    B -->|Chart Pattern| C
    
    C --> D[Adversarial Debate Node]:::warning
    D --> E{3-Layer Validator}:::secondary
    
    E -->|Passes Geometric| F[Risk:Reward Check]
    E -->|Fails| G((WAIT)):::danger
    
    F -->|Passes ATR| H[Sanity Check]
    F -->|Fails| G
    
    H -->|Passes| I((BUY / SELL)):::secondary
    H -->|Fails| G
    
    I -.->|Traced via| J[(Arize Phoenix Cloud)]:::external
    G -.->|Traced via| J
    
    L[(Decision Database)]:::external -.->|Weak decisions| K[Improver Agent]:::primary
    K -.->|Prompt version, human approval| J
```

### The Decision Funnel
A signal only becomes a real BUY or SELL after passing strict tests:
1. **4 Specialists Vote:** Technical, Fundamental, Sentiment, and Chart Pattern agents analyse market data independently.
2. **Debate Node:** An adversarial agent attempts to break the consensus using raw evidence. Strong dissent caps confidence at 70%.
3. **3-Layer Validator:** Geometric, Risk:Reward (ATR), and Sanity checks.
4. **Output:** BUY / SELL / HOLD / WAIT.

---

## ⚡ Superpowers: Arize AI via MCP

ArthaVest uses the `@arizeai/phoenix-mcp` server:
- **Prompt Improvement Loop:** The improver reads rejected or low-confidence decisions from the database, asks Gemini to draft a rule, and saves the new prompt to Phoenix Cloud (`upsert-prompt`) as a candidate. A person approves it before it is tagged `production`.
- **Current limit:** An approved Phoenix prompt is not loaded into the live decision agent automatically.
- **Evaluations Read-back:** Evaluation results are read from Phoenix over MCP for the frontend to show.

---

## 🚀 Quick Start & Installation

### 1. Backend Setup (FastAPI Server)

Navigate to the `backend/` directory, set up a virtual environment, and install dependencies:

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
# Windows (PowerShell)
.\venv\Scripts\Activate.ps1
# macOS/Linux
source venv/bin/activate

# Install requirements
pip install --upgrade pip
pip install -r requirements.txt
```

#### Environment Variables
Create a `.env` file inside the `backend/` directory with the following variables:
```ini
# ==========================================
# Quant-AI — Environment Variables
# ==========================================

# ── Database (Supabase / PostgreSQL) ─────
DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<dbname>

# ── Financial Data APIs ───────────────────
FRED_API_KEY=your_fred_api_key_here
FINNHUB_API_KEY=your_finnhub_api_key_here
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key_here

# ── App Settings ─────────────────────────
ENABLE_LOGS=True
SECRET_KEY=change_me_to_a_random_secret

# ── Vertex AI (Phase 2) ──────────────────
USE_VERTEX=true
GOOGLE_CLOUD_PROJECT=your-gcp-project-id
GOOGLE_CLOUD_LOCATION=us-central1

# ── Arize Phoenix Cloud Observability ────
ARIZE_ENABLED=true
PHOENIX_API_KEY=px_live_your_key_here
PHOENIX_COLLECTOR_ENDPOINT=https://app.phoenix.arize.com/s/your-space
PHOENIX_PROJECT_NAME=arthavest

# ── Self-Improving Loop (Phoenix MCP) ────
ARIZE_MCP_ENABLED=true
PHOENIX_SPACE_SUFFIX=your-space-suffix
```

#### Run the Backend Server

**Option A: Run Locally Without Docker**
```bash
uvicorn app.main:app --reload --port 8000
```

**Option B: Run Locally With Docker**
Ensure you have Docker installed. From the `backend/` directory, build and run the image:
```bash
docker build -t arthavest-backend .
docker run -p 8000:10000 --env-file .env arthavest-backend
```

- API Docs will be live at `http://127.0.0.1:8000/docs`.
- Standalone logs panel is served at `http://127.0.0.1:8000/logs`.

---

### 2. Frontend Setup (React App)

Navigate to the `frontend/` directory, install NPM packages, and spin up the development server:

```bash
cd ../frontend

# Install dependencies
npm install

# Start Vite local development server
npm run dev
```
- The Vite app will be live at `http://localhost:5173`.
- The frontend will automatically proxy API calls to the FastAPI backend running on port 8000.

---

## 🔬 Observability & Experiments

ArthaVest goes beyond basic execution by providing full transparency and continuous improvement:

### 1. Cloud Tracing
With `ARIZE_ENABLED=true`, every LangGraph node execution is streamed to Arize Phoenix Cloud. You can visually inspect the nested spans for every specialist agent, the debate logic, and the final validator decisions.

### 2. Dataset & Evaluators
To test the agent's WAIT discipline, you can run a programmatic dataset evaluation:
```bash
cd backend
$env:PYTHONIOENCODING="utf-8"
python eval/run_experiment.py
```
This runs targeted test cases (like cyclical bearish stocks) through the agent, uploading Pass/Fail deterministic scores directly to the Phoenix Cloud UI.

---

## ☁️ Deployment to Vertex AI

We have provided a deployment script to wrap the agent in an `AgentEngineApp` and deploy it to a hosted resource URL using Google Cloud Agent Builder.

1. Ensure `gcloud` is authenticated locally:
   ```bash
   gcloud auth application-default login
   ```
2. Run the deployment script:
   ```bash
   cd backend
   python deploy/deploy.py
   ```
3. The script prints the resource name of the deployed agent.

---

## 📸 Application Gallery

![Arize Phoenix Cloud Observability and Evaluation Dashboard](images/Arize%20Eval.png)
*Arize Phoenix Cloud Observability and Evaluation Dashboard. Track and evaluate every agent decision, token usage, and trace latency in real-time.*

![Agent Self-Improvement Loop via MCP](images/Improve.png)
*Agent Self-Improvement Loop via MCP. The agent drafts prompt patches from weak decisions for a person to review.*

![ArthaVest Main Agent Dashboard](images/Dashboard.png)
*ArthaVest Main Agent Dashboard. A centralized command center to oversee the agent's confidence levels and current market stance.*

![Market Discovery and Signal Feed](images/Discovery-2.png)
*Market Discovery and Signal Feed. Real-time ingestion of market signals, news, and technical indicators for rapid processing.*

![Deep Market Analysis & Debate Reasoning](images/Analysis.png)
*Deep Market Analysis & Debate Reasoning. See exactly how the adversarial sub-agents debate the data before reaching a consensus.*

![Historical Trade Decisions and Audit Logs](images/History.png)
*Historical Trade Decisions and Audit Logs. A record of past BUY, SELL, and WAIT decisions.*

![Real-time Agent Execution Logs](images/Logs.png)
*Real-time Agent Execution Logs. Dive deep into the raw operational logs of the FastAPI backend and LangGraph engine.*

---

## 🏆 Accomplishments We're Proud Of
- Building the **WAIT Discipline**: code-level checks that can overrule the model and refuse a trade.
- Building a complex, multi-agent adversarial debate system.
- Using **Arize Phoenix MCP** to version drafted prompt fixes, with a person approving each one.

---

## 📜 License
MIT License. See `LICENSE` for more information.

---
<div align="center">
  <b>Made with ⚡ by Antigravity</b>
</div>
