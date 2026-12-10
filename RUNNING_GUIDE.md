# AgriAssist-XAI — Running & Operation Guide

Complete, verified instructions for running the AgriAssist-XAI Explainable-AI Decision Support
System locally (development) or in production. Every step below was executed against a clean
checkout on Windows with Python 3.10+ and Node.js 18+.

---

## Prerequisites

| Tool | Minimum Version | Command Check |
|------|-----------------|---------------|
| Python | 3.10 | `python --version` |
| pip | 22+ | `pip --version` |
| Node.js | 18+ | `node --version` |
| npm | 9+ | `npm --version` |

---

## 1 · Clone & Install Dependencies

```bash
git clone <repo-url>
cd AgriAssist-XAI

# ── Python dependencies ──
pip install -r requirements.txt

# ── Frontend dependencies ──
cd frontend
npm install
cd ..
```

---

## 2 · Single-Command Start (Production or Development)

### Option A: Production Mode (Single Port 8000 for API + React UI)
```bash
python run_app.py
```
> Builds the frontend React production bundle (if not built) and launches the FastAPI backend serving both API endpoints (`/api/v1/...`) and the web application (`http://localhost:8000/`).

### Option B: PowerShell One-Click Launcher
```powershell
.\start_app.ps1
```

### Option C: Development Mode (Hot Reloading)
Open two PowerShell terminals side-by-side:

```powershell
# Terminal 1 — FastAPI Backend (port 8000)
python -m uvicorn api.app:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — Vite React Dev Server (port 5173)
cd frontend; npm run dev -- --port 5173
```

| Service | Access URL |
|---------|------------|
| Production Web Application | http://localhost:8000 |
| Dev Web Application | http://localhost:5173 |
| API Interactive Docs (Swagger) | http://localhost:8000/docs |
| API Health Status | http://localhost:8000/ |

---

## 3 · Environment & ThingSpeak Live Soil Setup (`.env`)

Create a `.env` file in the root directory:
```env
THINGSPEAK_CHANNEL_ID=1234567
THINGSPEAK_READ_API_KEY=YOUR_READ_API_KEY
STALE_AFTER_HOURS=24
SOIL_DEPTH_M=0.15
BULK_DENSITY_KG_M3=1300
THINGSPEAK_FIELD_MAP={"field1":{"name":"N","unit":"mg_per_kg"},"field2":{"name":"P","unit":"mg_per_kg"},"field3":{"name":"K","unit":"mg_per_kg"},"field4":{"name":"pH","unit":""},"field5":{"name":"soil_moisture","unit":"percent"},"field6":{"name":"air_humidity","unit":"percent"}}
```
> If `.env` is unconfigured, the system reports `"Sensor not configured"` and falls back cleanly to farmer input or district soil averages.

---

## 4 · Run Automated Regression Test Suite

```bash
python -m pytest tests/test_regressions.py -v
```

Expected result: **All 21 tests pass cleanly**.

---

## 5 · Generate Final As-Built Documentation (.docx)

```bash
python scratch/generate_asbuilt_docs.py
```
Outputs:
- `docs/AgriAssist_XAI_PRD_v2_AsBuilt.docx`
- `docs/AgriAssist_XAI_SRS_v2_AsBuilt.docx`

---

## 6 · Troubleshooting

| Symptom | Root Cause & Resolution |
|---------|-------------------------|
| `No module named 'compat_shims'` | Run python commands from the project root directory |
| `Encoder Guard Triggered` | Crop is not in XGBoost vocabulary — select a supported field crop |
| `Open_browser_url Playwright Error` | Playwright CDN issue — use system Chrome |
| `API Key Redacted` | Normal security behavior: read API keys are masked in logs and public responses |

---

## 7 · Production UI Feature Guide

### Risk Assessment Section
Every Full Report opens with a **4-tier Risk Assessment** card — the primary farmer decision aid:

| Tier | Colour | Meaning |
|------|--------|---------|
| **LOW** | Green | Strong profit probability — proceed with confidence |
| **MODERATE** | Amber | Acceptable risk with good management |
| **HIGH** | Red | Significant loss risk — compare alternatives first |
| **CRITICAL** | Dark Red | Severe loss likely — do NOT proceed without review |

The tier bar fills progressively (Low → Moderate → High → Critical) with an animated coloured bar and a plain-language advice note in English and Marathi.

### LOSS vs PROFIT Display
- If net profit is **negative**, a dark-red **"LOSS EXPECTED"** banner appears at the top of the Profitability section.
- All monetary values are shown as `LOSS ₹...` when negative, `₹...` when positive.

### SHAP XAI Explanation (Visual Bars)
The **"Why This Yield? (AI Explanation — SHAP)"** section renders each AI driver as an animated horizontal bar:
- **Green bars** → factor increases predicted yield
- **Red bars** → factor decreases predicted yield
- Bar length = relative magnitude. Values shown in log-yield space.

### PDF / Print Export
Click the blue **"Save as PDF"** button (download icon) at the top-right of any Full Report:
- The browser print dialog opens — choose **"Save as PDF"** as the destination.
- The PDF includes the **brand logo**, report header with date, district/season/area summary, and a disclaimer footer.
- Navigation elements and wizard are automatically hidden in print mode.

### What-If Scenario Simulator
Located at the bottom of every Full Report:
- **Market Price Override (₹/quintal)** — test above/below MSP price scenarios
- **Input Cost Override (₹/acre)** — test high/low input season scenarios
- **Area selector (1–5 acres)** — see scaled profit projections
- All values recalculated live by the Python AI engine (real backend call)

---

## 8 · Module Architecture

```
AgriAssist-XAI/
├── api/app.py                  # FastAPI (9 endpoints)
├── yield_engine.py             # XGBoost yield + SHAP XAI + Encoder Guard
├── agriassist_pipeline.py      # Full report orchestration
├── soil_sensor_service.py      # ThingSpeak live sensor integration
├── plant_vigor_service.py      # Plant Vigor Index (experimental, labeled)
├── run_app.py                  # Single-command production launcher
├── tests/test_regressions.py   # 23-test regression suite (21 + 2 plant vigor)
├── frontend/src/
│   ├── pages/FullReport.tsx    # Production report: Risk Meter + SHAP bars + LOSS banner
│   ├── pages/WizardForm.tsx    # 9-step input wizard
│   ├── index.css               # Design system + risk/loss styles + PDF print rules
│   └── assets/logo.png         # Brand logo (header + PDF)
└── docs/                       # As-built PRD, SRS, PlantVigorIndex spec
```

