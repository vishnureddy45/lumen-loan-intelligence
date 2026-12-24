# Lumen · Banking AI Document Intelligence & Loan Processing

An impressive, self-contained **React + TypeScript** demo of an end-to-end loan
document-intelligence pipeline. A customer submits identity documents, bank
statements, salary slips, employment proof and a loan form; Lumen reads,
understands, validates, scores and routes the application — with full
transparency and mandatory human oversight.

> ⚠️ **Portfolio / demo build.** All data is **synthetic**. Every decision the
> system produces is **advisory only** and is explicitly routed for human
> underwriter sign-off. Real credit decisions must stay subject to approved
> policies and human review.

## What it does (the 8-stage pipeline)

1. **OCR Extraction** – simulated optical character recognition with per-document confidence.
2. **Document Classification** – keyword-signature classifier with a softmax confidence distribution.
3. **Field Extraction** – structured fields consolidated into one applicant profile.
4. **Cross-Document Validation** – identity, income, employment and completeness reconciliation (fuzzy name matching, PAN format, DOB, salary-remitter, tenure, OCR quality).
5. **Fraud & Anomaly Detection** – tampering signals, income overstatement, remitter mismatch, malformed PAN → aggregated 0–100 risk score.
6. **Eligibility Scoring** – transparent business rules (age, income floor, FOIR, bureau cutoff, tenure, loan-to-income) **plus** an explainable logistic ML model with SHAP-style feature contributions.
7. **Summary Generation** – an underwriter-ready narrative with strengths and concerns.
8. **Exception Routing** – straight-through vs. human review, with priority and the right specialist queue.

## Screens

- **Dashboard** – portfolio KPIs, decision distribution, composite-vs-fraud chart, recent applications.
- **New Application** – pick one of five synthetic applicant profiles (each demonstrates a different outcome) and inspect its document batch.
- **Processing** – animated, staged pipeline run.
- **Application Detail** – tabbed deep-dive: Overview, Documents & OCR, Validation, Fraud & Risk, Eligibility (rules + model explainability), Summary. Includes underwriter approve / review / decline actions.
- **Review Queue** – exceptions prioritised by risk, with the routing rationale and quick decisions.

## Synthetic scenarios

| Profile | Demonstrates |
|---|---|
| Priya Sharma | Clean straight-through **approval** |
| Rohit Verma | Income inflation + name variance → **review** |
| Anil Kumar | Low bureau score + high FOIR → transparent **decline** |
| Meena Iyer | Document tampering + remitter mismatch → **fraud review** |
| Sandeep Rao | Missing documents → **completeness review** |

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production bundle
```

## Architecture

The simulated AI lives in `src/engine/` with one module per stage
(`ocr`, `classify`, `extract`, `validate`, `fraud`, `eligibility`, `summary`,
`pipeline`). Each stage is pure and typed, so it can be swapped for the real
backend from the suggested stack without touching the UI:

- **Python / FastAPI** service exposing the pipeline stages.
- **PaddleOCR / Tesseract** for stage 1.
- **Hugging Face Transformers** (e.g. LayoutLM) for classification/extraction.
- **Pydantic** for the typed contracts mirrored in `src/types.ts`.
- **Scikit-learn / XGBoost** for the eligibility model.
- **PostgreSQL** for persistence (the demo uses `localStorage`).
- **Docker** for packaging.

## Tech

React 18 · TypeScript · Vite · React Router · Recharts · Framer Motion · Lucide.
