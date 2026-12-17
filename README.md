
# RecallOps AI

### Every incident becomes intelligence.

An AI-powered incident response assistant that learns from previous outages, remembers verified resolutions and uses historical evidence to investigate recurring failures.

Built for **Hack With Hyderabad 4.0** | Engineering & DevOps

## The Problem

Engineering teams repeatedly investigate similar production incidents. Valuable knowledge about previous failures, unsuccessful recovery attempts and verified fixes is often scattered across logs and documentation.

RecallOps preserves that operational knowledge using persistent AI memory.

## Key Features

- **Persistent memory:** Hindsight stores verified incident outcomes and retrieves relevant historical evidence.
- **AI investigation:** Groq-powered reasoning analyzes logs, symptoms and retrieved memories.
- **Human-supervised recovery:** Disruptive sandbox actions require approval.
- **Recovery verification:** Health checks must pass before successful outcomes can be retained.
- **Memory evaluation:** Live comparison between stateless and memory-assisted investigation.
- **Evidence traceability:** Retrieved memory records, evidence references and an exportable audit trail.
- **Incident simulation:** Interactive scenarios demonstrate the complete incident lifecycle.

## Architecture

```mermaid
flowchart TD
    A[Incident logs and telemetry] --> B[Incident investigation]
    H[(Hindsight persistent memory)] --> B
    B --> C[Groq AI analysis]
    C --> D[Recommended recovery]
    D --> E[Human approval]
    E --> F[Sandbox recovery]
    F --> G[Health check]
    G -->|Verified outcome| H
```

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Backend and orchestration |
| Hindsight Cloud | Persistent AI memory |
| Groq | AI inference |
| GPT-OSS 120B | Incident reasoning |
| HTML, CSS, JavaScript | Incident command dashboard |
| Band and Codex | Collaborative engineering review |
| Python unittest | Automated testing |

## Experimental Results

A live evaluation on a recurring checkout incident produced:

| Metric | Stateless | Hindsight-assisted |
|---|---:|---:|
| Retrieved memory records | 0 | 8 |
| Processing latency | 2.55 s | 3.74 s |
| Expected cause mentioned | Yes | Yes |
| Historical resolution evidence | No | Yes |

The memory-assisted investigation connected the recurring failure to a previously verified connection release patch. Retrieved records also documented unsuccessful service restarts.

These results illustrate evidence reuse. They represent one simulated scenario and do not establish production recovery-time improvements.

## Getting Started

```bash
git clone https://github.com/sowmyaperike/RecallOps-AI.git
cd RecallOps-AI
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Configure Hindsight and Groq credentials locally using the instructions in [README-Pro](RecallOps-Pro/README-Pro.md).

Launch the application:

```bash
python -m recallops_pro
```

Open `http://127.0.0.1:8502`.

## Testing

```bash
python -m unittest discover -s RecallOps-Pro -p "test_*.py" -v
```

All three automated tests passed during initial verification.

## Safety and Limitations

RecallOps currently operates in a simulated incident environment. It does not modify production infrastructure. AI-generated hypotheses require verification, and API credentials must remain private.

## Vision

Transform incident response from a repetitive troubleshooting process into a continuously learning engineering workflow.
