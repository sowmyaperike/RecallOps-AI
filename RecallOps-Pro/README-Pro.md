# RecallOps Pro — Incident Command

A local incident-response sandbox for Engineering & DevOps. It uses Hindsight for tagged long-term memory and Groq for real incident analysis. Unlike a report-only chatbot, the operator can perform approved simulated actions, check recovery, and retain evidence-backed post-mortems.

## Launch on your existing Windows project

1. Stop Streamlit with Ctrl+C in its terminal.
2. Extract this archive. Copy the `recallops_pro` directory beside your existing `.env` and `.venv` in `RecallOps-AI`. Do not overwrite your original code.
3. In VS Code's project terminal, run:
   ```powershell
   .\.venv\Scripts\python.exe -m recallops_pro
   ```
4. Open http://127.0.0.1:8502 if it does not open automatically.

The existing Groq, Hindsight and python-dotenv packages are used. No new frontend installation is required. Keep .env private and excluded from Git. This local prototype listens on loopback only; it is not intended for a public server.

## Demo walkthrough (synthetic telemetry, real APIs)

- Open INC-001 Checkout outage, run investigation with memory enabled.
- Inspect connection pool. Deliberately approve Restart service to illustrate a failed sandbox action.
- Approve Patch connection release, then Run recovery health check. Telemetry changes only after the fix in the deterministic sandbox.
- Click Retain in Hindsight. The app writes a labeled synthetic post-mortem under a unique document ID, including action outcomes. Retention requires a passed health check.
- Open INC-004 Recurring checkout degradation using the scenario selector and Open incident. In Memory evaluation, click Run live A/B evaluation. Both calls use identical fresh inputs, one with tagged Hindsight memory and one without. Inspect the Evidence & learning page. If no memory appears, wait briefly and retry after the post-mortem is indexed.
- Export the current run from the Evidence & learning audit trail. Do not claim production recovery or faster recovery based on processing latency.

## Implementation

- `recallops_pro/engine.py`: sandbox state transitions, SDK retain/recall, structured Groq analysis, whitelist and evidence reference validation.
- `recallops_pro/server.py`: local HTTP API. In-memory run state resets on server restart; Hindsight memories persist remotely.
- `recallops_pro/static/`: browser UI. This version intentionally does not use Streamlit.
- `test_recallops.py`: test state transitions, approval/retention gates, memory labels and output whitelist with mocked model/API responses.

Run optional local tests from the folder containing `test_recallops.py`:
```powershell
.\.venv\Scripts\python.exe -m unittest -v test_recallops.py
```

## Scope and limitations

- The incident metrics, logs and action effects are explicitly simulated. The software does not reach or modify real services.
- Groq inference and Hindsight operations are genuine live API calls when valid keys and network access are present. They are not mocked in application execution. Tests use mocks.
- The one-case A/B experiment measures elapsed API-processing time, recalled record count and an exact-phrase root-cause mention proxy, not independently verified accuracy or real-world recovery time.
- This version is a model-powered investigation workflow plus deterministic verification; it does not claim autonomous multi-agent collaboration.
- Band Desktop is a separate organizer requirement and is not integrated by this archive. Use Band Desktop genuinely to review/test the project and document only actual activity. For example, ask a configured coding agent to review the code for incorrect memory claims or unsafe state transitions and apply useful fixes after inspection. Do not expose .env to coding agents or upload it.
- Browser rendering and live API calls using your credentials must be verified on your laptop. SDK lifecycle cleanup may differ by installed version.
