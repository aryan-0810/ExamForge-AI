# ExamForge AI — Agentic AI Online Examination System

A complete, ready-to-run **AI-Powered Online Examination System** built with clean **HTML, Vanilla CSS, JavaScript**, an interactive **4-Agent AI Exam Generation Pipeline**, a **Friendly AI Study Coach Chatbot**, and an optional **zero-dependency Python backend** for persistence, PDF uploads, and LLM proxying.

---

## Key Features

### 1. Authentication Portal (`index.html`)
- **Sign In & Sign Up** for both **Faculty** and **Students**
- Role selector cards with instant validation & session routing
- One-click Demo Login buttons to explore immediately:
  - **Faculty Demo:** `faculty@examforge.ai` / `faculty123`
  - **Student Demo:** `student@examforge.ai` / `student123`

### 2. Faculty Dashboard (`faculty.html`)
- **AI Exam Generator (Agentic AI):**
  - Type a natural-language prompt such as *"Generate 10 MCQs for the topic Machine Learning"*
  - Live **4-Agent Pipeline** trace:
    1. **Planner Agent** — parses topic, question count, difficulty & Bloom's taxonomy mix
    2. **RAG Retriever Agent** — scans uploaded PDF/TXT/MD study materials for relevant context
    3. **LLM Writer Agent** — synthesizes MCQs using **Google Gemini**, **OpenAI**, or the **built-in offline academic engine**
    4. **Critic & Validator Agent** — verifies 4 distinct options, answer keys, uniqueness, and outputs a quality score (e.g., `96/100`)
  - Inline edit/add/delete questions, adjust exam title, and **Publish directly to Students**
- **Students Performance:** KPI metrics, Average Score by Exam bar chart, Score Distribution chart, searchable/filterable submission log, missed-question drilldown modal, and **CSV Export**
- **Schedule Exams:** Manage Live / Scheduled / Draft exams, configure start & end date windows, duration, passing score, publish/unpublish toggle, and delete
- **Upload Study Materials:** Drag-and-drop PDF, TXT, Markdown, CSV, or DOC uploads with topic tags, live preview, download, and automatic RAG indexing
- **LLM Model Settings:** Switch between the Built-in Agentic Engine (zero setup), Google Gemini API (`gemini-2.0-flash`), or OpenAI API (`gpt-4o-mini`)

### 3. Student Dashboard (`student.html`)
- **Give Exam:** Automatically displays every exam published or scheduled by faculty
- **Focused Live Exam Runner:** Countdown timer with urgent alert, question navigator palette, Flag for Review, auto-submit on timeout, instant auto-grading, and full **Answer Review with Explanations**
- **Friendly AI Study Coach Chatbot (Sage):** Reads the student's actual exam scores, weak subtopics, missed questions, and faculty-uploaded materials to give warm, tailored advice, concept explanations, and 5-day study plans
- **My Results:** Personal KPIs, attempt history table, and detailed review screen
- **Study Materials:** Read and download faculty-uploaded lecture notes and cheat sheets

---

## How to Run

### Option A — Zero Setup (Fastest)
Just double-click **`index.html`** in your browser!  
All data persists automatically in `localStorage`, and the built-in Agentic AI engine + Study Coach work completely offline.

### Option B — Full-Stack Mode (Python Backend + File Uploads + LLM Proxy)
No `pip install` required (uses Python 3 standard library):

- **macOS / Linux:**
  ```bash
  chmod +x start.sh && ./start.sh
  ```
- **Windows:** Double-click **`start.bat`**
- Or run directly:
  ```bash
  python3 backend/server.py
  ```
Then visit **`http://localhost:8000`**.

*(Optional: Run `pip install pypdf` if you want automatic text extraction from binary `.pdf` files on the backend.)*

### Connecting a Real LLM API Key (Gemini or OpenAI)
1. Sign in as **Faculty**.
2. Click **LLM Model Settings** in the sidebar.
3. Choose **Google Gemini API** or **OpenAI API**, paste your key, and save.
4. Both the **Agentic AI Exam Generator** and the student **AI Study Coach** will use that LLM automatically (with graceful fallback to the built-in engine if offline).

*(Or set `GEMINI_API_KEY` / `OPENAI_API_KEY` environment variables before starting `backend/server.py`.)*

---

## Project Structure

```text
ai-online-exam-system/
├── index.html              # Sign In / Sign Up portal (Student & Faculty)
├── faculty.html            # Faculty Dashboard
├── student.html            # Student Dashboard + AI Study Coach
├── assets/
│   └── auth-hero.jpg       # Editorial artwork for the authentication portal
├── css/
│   ├── tokens.css          # Design system colors, fonts & spacing tokens
│   ├── base.css            # Buttons, forms, tables, cards, modals & toasts
│   ├── auth.css            # Split editorial login/signup layout
│   └── dashboard.css       # App shell, sidebar, generator, runner & chatbot UI
├── js/
│   ├── icons.js            # Crisp inline SVG icon library & helpers
│   ├── store.js            # localStorage + optional backend sync + seed data
│   ├── agentic-ai.js       # 4-Agent exam pipeline & friendly AI Study Coach
│   ├── auth.js             # Auth portal controller
│   ├── faculty.js          # Faculty dashboard logic
│   └── student.js          # Student dashboard & exam runner logic
├── backend/
│   ├── server.py           # Optional zero-dependency Python HTTP server
│   ├── agents.py           # LLM REST proxy & PDF/TXT text extractor
│   └── requirements.txt    # Optional pypdf dependency
├── start.sh                # One-click macOS/Linux launcher
├── start.bat               # One-click Windows launcher
└── README.md               # Documentation
```

---

## License
Created for educational and academic project use. Free to customize and extend!
