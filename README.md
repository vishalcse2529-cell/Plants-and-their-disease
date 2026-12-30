# Greenary AI

**Greenary AI** is a responsive full-stack web application for **Plant Disease Detection, Treatment, and Future Prevention**, powered by a Python (Flask) backend and the **Google Gemini Vision API** (`google-genai` SDK).

---

## Features

- **Flexible Image Input**: Drag-and-drop, browse from device, paste from clipboard, or capture directly using the built-in camera modal (with mobile `capture="environment"` fallback).
- **Instant Preview & Scanning Animation**: High-clarity preview with dimensions, file size, animated emerald scan beam, and skeleton loading states.
- **Structured AI Diagnosis**: Strict JSON schema validation via Pydantic + Gemini Vision (`gemini-3.5-flash-lite` by default) returning:
  - `is_plant` check (gracefully handles non-plant photos)
  - Plant name & disease name (or `Healthy`)
  - Confidence level (`High`, `Medium`, `Low`)
  - Severity level (`None`, `Mild`, `Moderate`, `Severe`)
  - Detailed overview & symptoms + primary causes
  - Tabbed **Immediate Solution** (`Organic Remedies` and `Chemical Treatments` with safety guidance)
  - Interactive **Future Protection & Prevention Checklist** with live progress bar
- **English / Tamil Language Toggle**: Switches the entire UI **and** instructs Gemini to return diagnoses, remedies, and prevention tips in English or Tamil (`தமிழ்`).
- **Scan History Drawer**: Automatically saves the latest 20 scans (compressed thumbnail, plant name, disease, severity, date, language, and ticked checklist items) in browser `localStorage`.
- **Download / Print Report**: Download a UTF-8 `.txt` summary or print / save a clean light-theme PDF via `window.print()`.

---

## Project Structure

```text
.
├── app.py                  # Flask backend + Gemini Vision API integration
├── requirements.txt        # Python dependencies
├── .env.example            # Environment variable template
├── .gitignore              # Git ignore rules
├── README.md               # Setup and usage instructions
├── templates/
│   └── index.html          # Semantic HTML layout
└── static/
    ├── style.css           # Dark botanical glassmorphic theme + print stylesheet
    └── script.js           # Upload, camera, API, i18n, history & checklist logic
```

---

## Quick Setup & Run

### 1. Create and activate a virtual environment (recommended)

**Windows (PowerShell):**
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure your Gemini API key

Copy `.env.example` to `.env`:

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Open `.env` and add your real API key from [Google AI Studio](https://aistudio.google.com/apikey):

```env
GEMINI_API_KEY=your_actual_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5000
FLASK_DEBUG=false
```

### 4. Start the server

```bash
python app.py
```

Open **http://localhost:5000** in your browser.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Renders the Greenary AI web application |
| `GET` | `/api/health` | Returns server status and whether `GEMINI_API_KEY` is configured |
| `POST` | `/api/analyze` | Accepts `multipart/form-data` (`image`, `language`: `en` or `ta`) and returns structured JSON |

---

## Notes

- Keep your `.env` file private and never commit `GEMINI_API_KEY` to source control.
- For severe crop diseases or commercial farming decisions, verify AI suggestions with a local agricultural extension officer.
