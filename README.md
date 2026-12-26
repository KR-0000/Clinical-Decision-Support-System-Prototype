# [Clinical Decision Support](https://clinical-decision-support-system-1cqq.onrender.com/)

**[Open the live demo →](https://clinical-decision-support-system-1cqq.onrender.com/)** · Choose an example case or watch the 47-second walkthrough.

## Background and motivation

When a patient moves from a family doctor to a hospital, the details that matter are spread across visit notes, test results and medicine lists. I built this prototype to turn those records into a structured review of possible conditions, urgency, red flags, next steps, and missing information.

The project brings together a web interface, asynchronous processing, AI analysis, and terminology verification. It is an evaluation prototype for clinical reasoning and has not been clinically validated.

### Start with a patient case

Paste in clinical notes, upload a PDF of the patient's documents, or try a fictional example. Complete cases show a full review. Cases with missing or wrong information show how the application responds when it should not be relied on.

[![Case entry with example cases and clinical summary field](docs/images/home.jpg)](https://clinical-decision-support-system-1cqq.onrender.com/)

### Watch the walkthrough

A short built-in film follows one fictional patient's records from the doctor's office to the hospital, through the AI analysis, to a finished review. It plays like a video, with pause, seek and replay, and submits nothing.

![Walkthrough frame: key details in three documents are highlighted and sorted into findings, a possible cause and missing information](docs/images/walkthrough.jpg)

### Follow the analysis

Live submissions show startup activity, then each stage from the queue to analysis with elapsed time.

![Analysis in progress, with the submitted and queued stages complete](docs/images/analysis-demo.jpg)

### Review the result

Compare the differential and its reasoning alongside red flags, suggested next steps, and missing information. Urgency uses the five-level triage scale from US emergency departments. Verified codes link to National Library of Medicine health information.

![Live result for a synthetic example case, showing likelihood and review priorities](docs/images/results.jpg)

[View all screen captures](docs/screens.md) · [Try the application](https://clinical-decision-support-system-1cqq.onrender.com/)

## Tech stack

| Area | Technologies |
| --- | --- |
| Interface | HTML, CSS, JavaScript |
| API and background processing | Python, FastAPI, Celery, Upstash Redis |
| AI and terminology | Groq, NLM ICD-10-CM API |
| Database and files | Supabase Postgres, SQLAlchemy, Supabase Storage, pdfplumber |
| Delivery and testing | Docker, Render, Alembic, uv, pytest, Node.js test runner |

## Documentation

[Technical guide](docs/technical-guide.md) covers architecture, API endpoints, setup, deployment, troubleshooting, and tests. [Project background](docs/background.md), [product notes](docs/PRODUCT.md), and the [design system](docs/DESIGN.md) provide further context. Earlier design reviews are in [docs/design-review](docs/design-review).
