# Claude Certified Architect – Foundations (CCAR-F) Mock Exam Academy

An interactive, client-side web application and study platform built to help candidates prepare for the **Claude Certified Architect – Foundations (CCAR-F)** certification exam. It combines a 13-chapter architectural learning guide, domain-specific blueprints, and 11 full-length timed mock exams with persistent progress analytics.

---

## Key Features

### 1. Full-Length Timed Mock Exam Engine (`exam.html`, `exams.html`)
* **11 Comprehensive Practice Exams (660 Total Questions):**
  * **Exam 11 — Official Sample Scenarios & Rationales:** Six production scenarios (10 questions per scenario) modeled on real-world enterprise architectures, complete with in-depth architectural rationales.
  * **Exams 01 – 10:** Ten full-length mock sets covering varied scenarios across all five exam domains.
* **Realistic Exam Simulation:**
  * 60 scenario-based questions per exam with a **120-minute countdown timer**.
  * Question flagging/bookmarking, interactive question navigator grid, keyboard shortcuts, and automatic session persistence via `localStorage`.
  * Scaled scoring model (100–1000 scale, **720 passing score**) matching certification standards.

### 2. Interactive Learning Guide & Chapter Reader (`tutorials.html`)
* **13-Chapter Study Companion (`data/study-tutorial.json`):**
  * Cleaned and structured study guide featuring responsive comparison tables, JSON/code blocks, **Exam Strategy Tips**, and **Mental Model & Analogy** callouts.
  * Full-screen modal chapter reader with keyboard arrow navigation (`←` / `→`), page markers, and chapter progress tracking.
* **Five Domain Blueprints:**
  * Sticky table of contents mapped to official exam weights, architectural workflow diagrams, key principles, production examples, and interactive self-check questions.

### 3. Performance Analytics & Question Review (`dashboard.html`, `results.html`, `review.html`)
* **Readiness Dashboard:** Tracks completed exams, average scaled scores, study streaks, and domain-by-domain mastery bars.
* **Targeted Domain Review:** Filter and practice questions by domain or review missed/flagged questions from past exam attempts with complete explanations.
* **Light & Dark Theme Support:** Accessible, responsive UI built with semantic HTML, modular CSS, and vanilla ES6+ JavaScript—zero build step required.

---

## Certification Exam Domains Covered

| Domain | Topic Area | Weight | Approx. Questions |
| :--- | :--- | :---: | :---: |
| **Domain 1** | Agentic Architecture & Orchestration | **27%** | 16 |
| **Domain 2** | Tool Design & MCP Integration | **18%** | 11 |
| **Domain 3** | Claude Code Configuration & Workflows | **20%** | 12 |
| **Domain 4** | Prompt Engineering & Structured Output | **20%** | 12 |
| **Domain 5** | Context Management & Reliability | **15%** | 9 |

---

## Project Structure

```text
ccarf-mock-exam-main/
├── index.html                  # Landing page, domain breakdown & featured mock exam
├── tutorials.html              # Interactive Learning Guide & 13-chapter reader
├── exams.html                  # Mock Exam catalog (Exams 01–11)
├── exam.html                   # Timed mock exam player & question navigator
├── results.html                # Post-exam scaled score & domain breakdown
├── review.html                 # Question-by-question review & domain practice
├── dashboard.html              # Candidate readiness analytics & attempt history
├── resources.html              # Reference documentation & study resources
├── assets/
│   ├── css/                    # Modular stylesheets (styles, exam, tutorials, dashboard, responsive)
│   ├── js/                     # ES6+ modules (exam-engine, scoring, timer, storage, tutorials, utilities)
│   ├── documents/              # Reference PDFs (Exam Preparation Tutorial & Sample Scenarios)
│   └── images/                 # Brand SVG assets
└── data/
    ├── exam-01.json ... 11.json # Structured question banks with rationales & domain tags
    └── study-tutorial.json     # Parsed and formatted 13-chapter study guide content
```

---

## Getting Started

Because the application uses native ES modules (`type="module"`) and `fetch()` to load JSON exam banks and tutorial chapters, serve the directory over a local HTTP server rather than opening HTML files directly via `file://`.

### Run Locally

Using Python:
```bash
cd ccarf-mock-exam-main
python3 -m http.server 8080
```

Or using Node.js (`npx`):
```bash
cd ccarf-mock-exam-main
npx serve .
```

Then open **`http://localhost:8080`** in your browser.

### Deployment
The repository includes a `netlify.toml` configuration and is ready for zero-config static hosting on **Netlify**, **Vercel**, **GitHub Pages**, or **Cloudflare Pages**.