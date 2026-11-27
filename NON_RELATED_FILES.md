# Non-Related & Auxiliary Project Assets

This document inventories and details all external datasets, proposal drafts, presentation slides, and utility scripts that are kept separate from the core **PackGuard** application code (`core_guard/`, `gateway/`, `risk/`, `db/`).

---

## 1. Consolidated Proposal & Work Plan Text

All text content from the historical proposal versions, committee submissions, and internal team work plans has been combined into a **single consolidated file**:

📄 **[`non_related/consolidated_proposals_and_work_plans.txt`](file:///D:/FYP/non_related/consolidated_proposals_and_work_plans.txt)**

This file includes:
1. **FYP-I Work Plan (5th October 2026)**: Contract agreements, team deliverables (Arslan: DevOps/Gateway, Asad: Core Guard, Ammar: AI/ML), timeline, and held-out test constraints.
2. **Final FYP Proposal (18th September 2026)**: Abstract, problem statement, literature review, aims, architecture, WBS, and references.
3. **Initial FYP Proposal Draft (7th September 2026)**: Original problem formulation and SDG mappings.

---

## 2. Proposal Documents & Presentation Slides (`non_related/`)

The following binary files and extraction helpers are archived in [`non_related/`](file:///D:/FYP/non_related):

| File | Type | Description |
|---|---|---|
| `PackGuard-FYP-Proposal-Presentation.pptx` | Slides | Official proposal presentation deck submitted for FYP-I committee defense. |
| `PackGuard_FYP_Proposal_FINAL.docx` | Document | Approved final MS Word proposal document. |
| `PackGuard_FYP_Proposal.docx` | Document | Initial draft of the proposal document. |
| `PackGuard_FYP1_Work_Plan.docx` | Document | Formal MS Word work plan for team sprints. |
| `PackGuard_AI_Risk_Layer_Guide.docx` | Document | Word document export of the technical guide. |
| `PackGuard_System_Design_Diagrams.html` | Diagrams | Mermaid.js interactive diagrams (C4 Context, Container, Component, Architecture). |
| `extract_docx.py` | Script | Python script used to extract paragraphs from `.docx` files to `.txt`. |
| `generate_doc.py` | Script | Python script used to format and style the Word document guide. |

---

## 3. External Research Datasets (Git-Ignored)

These large external datasets are kept locally for reference and testing but are strictly excluded from git via `.gitignore` to prevent repository bloat:

### A. `Zenodo dataset/` (~11.2 GB)
- **Origin:** Official artifact release on Zenodo accompanying the USENIX Security '25 paper (*"We Have a Package for You! A Comprehensive Analysis of Package Hallucinations by Code-Generating LLMs"* by Spracklen et al.).
- **Contents:**
  - Fine-tuned 4-bit GPTQ model checkpoints (`CodeLlama_fine_tuned`, `DeepSeek_fine_tuned`).
  - Pre-trained weights for `DeepSeek_1B`.
  - Raw generation outputs and plot generation scripts (`generate_plots.py`).

### B. `PackageHallucination/` (~71 MB)
- **Origin:** Public replication repository: `https://github.com/Spracks/PackageHallucination`.
- **Contents:**
  - Raw prompt sets in `Data/Python/` (`LLM_AT.json`, `SO_AT.json`).
  - Empirical list of hallucinated package names (`false_positive_packages.csv`).
  - Mitigation experiment scripts (RAG, self-detection).

---

## 4. Primary Codebase Separation

The core, active PackGuard software components remain clean and focused:

- **[`gateway/`](file:///D:/FYP/gateway)**: FastAPI pip proxy service (`main.py`, `evaluate.py`, `contracts.py`, `db.py`).
- **[`core_guard/`](file:///D:/FYP/core_guard)**: Deterministic package heuristics (`checks.py`, `data/top_packages.txt`).
- **[`risk/`](file:///D:/FYP/risk)**: AI risk prediction engine (`collect_evidence.py`, `features/`, `models/`, `explainability/`, `dataset/`).
- **[`db/`](file:///D:/FYP/db)**: PostgreSQL 16 schema (`schema.sql`).
- **[`tests/`](file:///D:/FYP/tests)**: Pytest suite (`test_core_guard.py`, `test_gateway.py`, `test_risk.py`, `test_db.py`).
- **[`docs/`](file:///D:/FYP/docs)**: Technical documentation (`threat-model.md`, `PackGuard_AI_Risk_Layer_Guide.md`, `packguard_status.html`).
